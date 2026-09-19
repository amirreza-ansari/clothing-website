import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultBlogSettings,
  blogProductIds,
  MAX_BLOG_PRODUCTS,
  fromTehran,
  legacyPost,
  normalizeSearch,
  plainText,
  publicPost,
  publicationMessage,
  tehranInput,
  validateBody,
  validatePost,
  validateSettings,
} from "../src/lib/blog/content";
import { defaultSiteContent } from "../src/lib/site-defaults";
const now = new Date("2026-09-19T10:00:00.000Z");
test("publication guidance distinguishes saved drafts, schedules and visible articles", () => {
  assert.match(
    publicationMessage({ status: "draft", publishAt: "" }, now),
    /پیش‌نویس/,
  );
  assert.match(
    publicationMessage({ status: "published", publishAt: "" }, now),
    /زمان انتشار ثبت نشده/,
  );
  assert.match(
    publicationMessage(
      { status: "scheduled", publishAt: new Date(+now + 60000).toISOString() },
      now,
    ),
    /به وقت تهران/,
  );
  assert.match(
    publicationMessage(
      { status: "scheduled", publishAt: now.toISOString() },
      now,
    ),
    /قابل مشاهده/,
  );
  assert.match(
    publicationMessage({ status: "trash", publishAt: now.toISOString() }, now),
    /زباله‌دان/,
  );
});
test("publishing validation identifies the field that needs attention", () => {
  const post = {
    ...legacyPost(defaultSiteContent.articles[0], 0, now.toISOString()),
    publishAt: "",
  };
  assert.throws(
    () => validatePost({ ...post, summary: " " }),
    /خلاصه مقاله را وارد کنید/,
  );
  assert.throws(
    () => validatePost({ ...post, title: "x".repeat(181) }),
    /عنوان مقاله باید حداکثر/,
  );
  assert.throws(
    () => validatePost({ ...post, author: "" }),
    /نام نویسنده را وارد کنید/,
  );
});
test("product cards store only valid catalog references and bound embedded cards", () => {
  const productId = "abcdef012345abcdef012345";
  const card = {
    type: "productCard",
    attrs: { productId, price: 1, href: "javascript:alert(1)", name: "forged" },
  };
  const body = validateBody({ type: "doc", content: [card, card] });
  assert.deepEqual(body.content?.[0].attrs, { productId });
  assert.deepEqual(blogProductIds(body), [productId]);
  for (const invalid of ["", "../products", { $ne: null }, "not-an-object-id"])
    assert.throws(() =>
      validateBody({
        type: "doc",
        content: [{ type: "productCard", attrs: { productId: invalid } }],
      }),
    );
  assert.throws(() =>
    validateBody({
      type: "doc",
      content: Array.from({ length: MAX_BLOG_PRODUCTS + 1 }, () => card),
    }),
  );
  assert.throws(() =>
    validateBody({
      type: "doc",
      content: [{ ...card, content: [{ type: "text", text: "injected" }] }],
    }),
  );
});
test("publication boundary excludes drafts, trash, and future posts", () => {
  for (const status of ["draft", "trash"] as const)
    assert.equal(
      publicPost({ status, publishAt: now.toISOString() }, now),
      false,
    );
  for (const status of ["published", "scheduled"] as const) {
    assert.equal(
      publicPost({ status, publishAt: now.toISOString() }, now),
      true,
    );
    assert.equal(
      publicPost({ status, publishAt: new Date(+now + 1).toISOString() }, now),
      false,
    );
    assert.equal(publicPost({ status, publishAt: "" }, now), false);
  }
});
test("Persian search normalizes Arabic letters and half spaces", () => {
  assert.equal(normalizeSearch("  كيبورد لپ‌تاپ "), "کیبورد لپ تاپ");
  assert.equal(normalizeSearch("لَپ تاپ"), "لپ تاپ");
});
test("Tehran scheduling round trips through UTC", () => {
  assert.equal(fromTehran("2026-09-19T13:30"), now.toISOString());
  assert.equal(tehranInput(now.toISOString()), "2026-09-19T13:30");
  assert.throws(() => fromTehran("tomorrow"));
  assert.throws(() => fromTehran("2026-02-30T13:30"));
});
test("legacy migration preserves original article structure and visibility", () => {
  const source = defaultSiteContent.articles[0];
  const result = legacyPost(source, 0, now.toISOString());
  assert.equal(result.slug, source.slug);
  assert.equal(result.summary, source.summary);
  assert.equal(result.body.content?.length, source.sections.length * 2);
  for (const section of source.sections)
    assert.ok(plainText(result.body).includes(section.text));
  assert.equal(
    legacyPost({ ...source, published: false }, 0, now.toISOString()).status,
    "draft",
  );
});
test("rich text allows structured content and rejects executable nodes and URLs", () => {
  const body = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "لپ‌تاپ" },
          { type: "text", text: " ", marks: [{ type: "bold" }] },
        ],
      },
    ],
  };
  assert.deepEqual(validateBody(body), body);
  for (const bad of [
    { type: "doc", content: [{ type: "script", text: "alert(1)" }] },
    {
      type: "doc",
      content: [{ type: "image", attrs: { src: "javascript:alert(1)" } }],
    },
    {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "bad",
              marks: [{ type: "link", attrs: { href: "//evil.example" } }],
            },
          ],
        },
      ],
    },
    { type: "doc", content: [{ type: "heading", attrs: { level: 1 } }] },
    { type: "doc", content: [{ type: "tableRow" }] },
  ])
    assert.throws(() => validateBody(bad));
});
test("publishing validation prevents empty bodies and missing future dates", () => {
  const source = legacyPost(
    defaultSiteContent.articles[0],
    0,
    now.toISOString(),
  );
  const input = { ...source, publishAt: "" };
  assert.equal(validatePost(input).status, "published");
  assert.throws(() => validatePost({ ...input, body: { type: "doc" } }));
  assert.throws(() => validatePost({ ...input, status: "scheduled" }));
  assert.throws(() => validatePost({ ...input, slug: "../admin" }));
});
test("settings enforce limits, safe links and editorial selection order", () => {
  assert.deepEqual(validateSettings(defaultBlogSettings), defaultBlogSettings);
  assert.deepEqual(
    validateSettings({
      ...defaultBlogSettings,
      featuredIds: ["", "a", "", "b"],
    }).featuredIds,
    ["a", "b"],
  );
  assert.throws(() =>
    validateSettings({ ...defaultBlogSettings, featuredLimit: 7 }),
  );
  assert.throws(() =>
    validateSettings({
      ...defaultBlogSettings,
      socials: [{ label: "bad", url: "javascript:alert(1)" }],
    }),
  );
  assert.throws(() =>
    validateSettings({
      ...defaultBlogSettings,
      sidebarOrder: ["social", "social"],
    }),
  );
});

test("editing an article preserves the publication timestamp's seconds and milliseconds", () => {
  const previous = legacyPost(
    defaultSiteContent.articles[0],
    0,
    "2026-09-17T10:00:37.123Z",
  );
  const result = validatePost(
    { ...previous, publishAt: tehranInput(previous.publishAt) },
    previous,
    now,
  );
  assert.equal(result.publishAt?.toISOString(), previous.publishAt);
});

test("an unchanged scheduled release can be saved after its publication time passes", () => {
  const previous = {
    ...legacyPost(
      defaultSiteContent.articles[0],
      0,
      "2026-09-17T10:00:37.123Z",
    ),
    status: "scheduled" as const,
  };
  const result = validatePost(
    { ...previous, publishAt: tehranInput(previous.publishAt) },
    previous,
    now,
  );
  assert.equal(result.status, "published");
  assert.equal(result.publishAt?.toISOString(), previous.publishAt);
  assert.throws(() =>
    validatePost({ ...previous, publishAt: "2026-09-17T14:00" }, previous, now),
  );
});

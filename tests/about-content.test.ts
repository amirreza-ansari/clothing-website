import assert from "node:assert/strict";
import test from "node:test";
import { aboutFooterLinks, defaultAboutPage, getAboutCopy, withAboutContent, withAboutSection } from "../src/lib/about-content";
import { defaultSiteContent } from "../src/lib/site-defaults";
import { validateSiteSection } from "../src/lib/site-validation";

test("legacy content gains About without mutating saved pages or section order", () => {
  const sections = defaultSiteContent.sections.filter(s => s.id !== "about").reverse();
  const pages = [{ slug: "terms", title: "شرایط", text: "متن", published: true }];
  const upgraded = withAboutContent({ ...defaultSiteContent, pages, sections });
  assert.deepEqual(upgraded.sections.filter(s => s.id !== "about"), sections);
  assert.equal(upgraded.sections.findIndex(s => s.id === "about"), upgraded.sections.findIndex(s => s.id === "trust") + 1);
  assert.deepEqual(upgraded.pages, [...pages, defaultAboutPage]);
  assert.equal(pages.length, 1);
  assert.equal(sections.some(s => s.id === "about"), false);
  assert.deepEqual(withAboutContent(upgraded), upgraded);
});

test("saved About copy, hidden preview and ordering survive normalization", () => {
  const sections = [{ id: "about", title: "عنوان سفارشی", visible: false, limit: 1 }, ...defaultSiteContent.sections.filter(s => s.id !== "about")];
  const pages = [{ ...defaultAboutPage, text: "متن مدیریت", published: false }];
  const upgraded = withAboutContent({ ...defaultSiteContent, sections, pages });
  assert.deepEqual(upgraded.sections, sections);
  assert.deepEqual(upgraded.pages, pages);
  assert.equal(getAboutCopy(upgraded), null);
  assert.equal(withAboutSection([]).length, 1);
});

test("paragraph splitting supports Persian copy, single paragraphs and CRLF", () => {
  const copy = (text: string) => getAboutCopy({ pages: [{ ...defaultAboutPage, text }] });
  assert.deepEqual(copy("  معرفی\r\n\r\nداستان\r\nادامه\n \nپایان  "), { title: defaultAboutPage.title, introduction: "معرفی", story: ["داستان\r\nادامه", "پایان"] });
  assert.deepEqual(copy("معرفی")?.story, []);
  assert.equal(getAboutCopy({ pages: [] }), null);
});

test("footer has one About destination only while published", () => {
  const navigation = [{ label: "خانه", href: "/" }, { label: "درباره", href: "/about/" }, { label: "تکراری", href: "/about#story" }];
  assert.equal(aboutFooterLinks({ navigation, pages: [defaultAboutPage] }).length, 2);
  assert.deepEqual(aboutFooterLinks({ navigation, pages: [{ ...defaultAboutPage, published: false }] }), [navigation[0]]);
  assert.equal(aboutFooterLinks({ navigation: [], pages: [defaultAboutPage] })[0].href, "/about");
});

test("admin accepts legacy and current layouts but rejects duplicates or missing required sections", () => {
  const legacy = defaultSiteContent.sections.filter(s => s.id !== "about");
  assert.equal(validateSiteSection("sections", legacy).sections?.length, legacy.length + 1);
  const reordered = [...defaultSiteContent.sections].reverse().map(s => ({ ...s, visible: s.id !== "about" }));
  assert.deepEqual(validateSiteSection("sections", reordered).sections, reordered);
  assert.throws(() => validateSiteSection("sections", [...legacy, legacy[0]]));
  assert.throws(() => validateSiteSection("sections", legacy.slice(1)));
  assert.throws(() => validateSiteSection("sections", [...legacy, { ...legacy[0], id: "unknown" }]));
});

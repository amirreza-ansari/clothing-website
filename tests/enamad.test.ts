import assert from "node:assert/strict";
import test from "node:test";
import { validateEnamadFilename, validateEnamadUrl } from "../src/lib/enamad";
import { defaultSiteContent } from "../src/lib/site-defaults";
import { validateSiteSection } from "../src/lib/site-validation";
import { saveSiteContent } from "../src/app/admin/content-actions";

test("Enamad filenames accept a single text filename and reject paths and reserved files", () => {
  for (const filename of ["232474.txt", "Enamad_test-123.txt", `${"a".repeat(124)}.txt`]) {
    assert.equal(validateEnamadFilename(filename), filename);
  }
  assert.equal(validateEnamadFilename(" 232474.txt "), "232474.txt");
  for (const filename of [
    "../232474.txt", "/232474.txt", "folder/232474.txt", "folder\\232474.txt",
    "232474", "232474.html", "232474.txt?x=1", "232474.txt#x", ".txt",
    "۲۳۲۴۷۴.txt", "232 474.txt", "robots.txt", "ROBOTS.txt", "security.txt",
    "ads.txt", "app-ads.txt", "humans.txt", "llms.txt", `${"a".repeat(125)}.txt`,
    "a.txt\0", 232474,
  ]) {
    assert.throws(() => validateEnamadFilename(filename));
  }
});

test("Enamad destinations preserve tokens while requiring an absolute HTTPS link", () => {
  const url = "https://trustseal.enamad.ir/?id=123&Code=Ab%2bc+De&extra=%2F";
  assert.equal(validateEnamadUrl(` ${url} `), url);
  for (const bad of [
    "javascript:alert(1)", "data:text/html,hi", "/local", "//example.com",
    "http://example.com", "https:example.com", "https://user:pass@example.com",
    "https://example.com\\path", "https://example.com/a b", "https://exam\nple.com",
    "https://", "https://example.com/" + "a".repeat(2000), 123,
  ]) {
    assert.throws(() => validateEnamadUrl(bad));
  }
});

test("Enamad starts disabled and settings support saving and clearing both fields", () => {
  assert.equal(defaultSiteContent.enamadVerificationFilename, "");
  assert.equal(defaultSiteContent.enamadUrl, "");
  const legacy = { ...defaultSiteContent } as Partial<typeof defaultSiteContent>;
  delete legacy.enamadVerificationFilename;
  delete legacy.enamadUrl;
  const defaults = validateSiteSection("settings", legacy);
  assert.equal(defaults.enamadVerificationFilename, "");
  assert.equal(defaults.enamadUrl, "");
  const saved = validateSiteSection("settings", {
    ...defaultSiteContent,
    enamadVerificationFilename: "232474.txt",
    enamadUrl: "https://trustseal.enamad.ir/?id=123&Code=secret",
  });
  assert.equal(saved.enamadVerificationFilename, "232474.txt");
  assert.equal(saved.enamadUrl, "https://trustseal.enamad.ir/?id=123&Code=secret");
  const cleared = validateSiteSection("settings", {
    ...saved, enamadVerificationFilename: "", enamadUrl: "",
  });
  assert.equal(cleared.enamadVerificationFilename, "");
  assert.equal(cleared.enamadUrl, "");
});

test("unauthenticated callers cannot save Enamad settings", async () => {
  const password = process.env.ADMIN_PASSWORD;
  const environment = process.env.NODE_ENV;
  delete process.env.ADMIN_PASSWORD;
  Object.assign(process.env, { NODE_ENV: "test" });
  try {
    const data = new FormData();
    data.set("scope", "settings");
    data.set("payload", JSON.stringify({ ...defaultSiteContent, enamadVerificationFilename: "232474.txt" }));
    assert.deepEqual(await saveSiteContent({}, data), { error: "برای ادامه وارد حساب مدیریت شوید." });
  } finally {
    if (password === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = password;
    if (environment === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Object.assign(process.env, { NODE_ENV: environment });
  }
});

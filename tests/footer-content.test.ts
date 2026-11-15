import assert from "node:assert/strict";
import test from "node:test";
import { defaultSiteContent } from "../src/lib/site-defaults";
import { defaultFooterTrustUrl, footerCopyright, withFooterContent } from "../src/lib/footer-content";
import { validateSiteSection } from "../src/lib/site-validation";

test("legacy footers keep the current phone and add the requested landline once", () => {
  const content = withFooterContent({ ...defaultSiteContent, phone: "۰۹۱۷۰۰۳۷۷۷۰" });
  assert.deepEqual(content.footer.phones.map(row => row.number), ["09170037770", "07152739175"]);
  assert.equal(content.enamadUrl, defaultFooterTrustUrl);
  assert.deepEqual(withFooterContent(content), content);
  assert.deepEqual(withFooterContent(defaultSiteContent, "09170037770").footer.phones.map(row => row.number), ["09170037770", "07152739175"]);
  assert.equal(withFooterContent({ ...defaultSiteContent, phone: "۰۷۱۵۲۷۳۹۱۷۵" }).footer.phones.length, 1);
  assert.equal(defaultSiteContent.footer, undefined);
});

test("saved removals and blank trust destinations never restore defaults", () => {
  const content = withFooterContent(defaultSiteContent);
  content.footer.phones = [];
  content.footer.links = [];
  content.enamadUrl = "";
  const saved = validateSiteSection("settings", content);
  const reloaded = withFooterContent({ ...content, ...saved }, "09170037770");
  assert.deepEqual(reloaded.footer.phones, []);
  assert.deepEqual(reloaded.footer.links, []);
  assert.equal(reloaded.enamadUrl, "");
  const legacySave = validateSiteSection("settings", defaultSiteContent);
  assert.equal(Object.hasOwn(legacySave, "footer"), false);
});

test("footer phone updates normalize Persian and Arabic digits and preserve ordering", () => {
  const content = withFooterContent(defaultSiteContent);
  content.footer.phones = [
    { number: "۰۷۱ ۵۲۷۳۹۱۷۵", label: "فروشگاه" },
    { number: "٠٩١٧٠٠٣٧٧٧٠", label: "پشتیبانی" },
    { number: "+98 (919) 477-9006", label: "" },
  ];
  assert.deepEqual(validateSiteSection("settings", content).footer?.phones.map(row => row.number), ["07152739175", "09170037770", "+989194779006"]);
  for (const number of ["", "123", "tel:09170037770", "1234567890123456", "0917hello000"]) {
    assert.throws(() => validateSiteSection("settings", { ...content, footer: { ...content.footer, phones: [{ number, label: "" }] } }));
  }
  assert.throws(() => validateSiteSection("settings", { ...content, footer: { ...content.footer, phones: [content.footer.phones[0], { number: "07152739175", label: "تکراری" }] } }));
});

test("footer settings validate destinations, collection sizes and text", () => {
  const content = withFooterContent(defaultSiteContent);
  for (const key of ["logoHref", "logoImage", "contactLinkHref", "trustImage"]) {
    assert.throws(() => validateSiteSection("settings", { ...content, footer: { ...content.footer, [key]: "javascript:alert(1)" } }));
  }
  for (const patch of [
    { links: [{ label: "ناامن", href: "//example.com" }] },
    { links: [{ label: "خالی", href: "" }] },
    { phones: Array(21).fill({ number: "07152739175", label: "" }) },
    { links: Array(31).fill({ label: "خانه", href: "/" }) },
    { copyright: "x".repeat(501) }, { showTrust: "false" },
  ]) assert.throws(() => validateSiteSection("settings", { ...content, footer: { ...content.footer, ...patch } }));
  content.footer.links = [{ label: "راهنما", href: "/support" }];
  content.footer.showTrust = false;
  content.footer.copyright = "";
  assert.deepEqual(validateSiteSection("settings", content).footer, content.footer);
});

test("copyright substitutes the current Persian year and store name as plain text", () => {
  const date = new Date("2026-11-15T12:00:00Z");
  const year = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(date);
  assert.equal(footerCopyright("© {year} {storeName}", "فروشگاه", date), `© ${year} فروشگاه`);
  assert.equal(footerCopyright("متن دلخواه", "فروشگاه", date), "متن دلخواه");
});

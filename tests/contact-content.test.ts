import assert from "node:assert/strict";
import test from "node:test";
import { branchMapDestination, defaultBranches, withContactContent } from "../src/lib/contact-content";
import { defaultSiteContent } from "../src/lib/site-defaults";
import { validateSiteSection } from "../src/lib/site-validation";
import type { SiteContent } from "../src/types/site-content";

test("old content gets branch defaults and contact navigation without mutating saved choices", () => {
  const legacy = { ...defaultSiteContent, navigation: [{ label: "پشتیبانی", href: "/support" }, { label: "پیگیری", href: "/account/support" }] };
  delete (legacy as Partial<SiteContent>).branches;
  const upgraded = withContactContent(legacy);
  assert.deepEqual(upgraded.branches, defaultBranches);
  assert.equal(upgraded.navigation[0].label, "تماس با ما");
  assert.equal(upgraded.navigation[1].label, "پیگیری");
  assert.equal(legacy.navigation[0].label, "پشتیبانی");
  assert.deepEqual(withContactContent(upgraded), upgraded);
  assert.deepEqual(withContactContent({ ...upgraded, branches: [] }).branches, []);
  const edited = [{ ...defaultBranches[0], address: "نشانی جدید", phone: "09123456789" }];
  assert.deepEqual(withContactContent({ ...upgraded, branches: edited }).branches, edited);
});

test("branch saving accepts Persian and Arabic phone digits and preserves leading zeroes", () => {
  const rows = defaultBranches.map(branch => ({ ...branch }));
  rows[0].phone = "۰۷۱ ۵۲۷۳۹۱۷۵";
  rows[1].phone = "٠٩١٧٠٠٣٧٧٧٠";
  rows[2].phone = "+98 (919) 477-9006";
  assert.deepEqual(validateSiteSection("branches", rows).branches?.map(branch => branch.phone), ["07152739175", "09170037770", "+989194779006"]);
  assert.deepEqual(Object.keys(validateSiteSection("branches", rows)), ["branches"]);
  assert.deepEqual(validateSiteSection("branches", []), { branches: [] });
});

test("branch validation rejects invalid phones, unsafe IDs, missing fields, duplicates and oversized input", () => {
  for (const phone of ["", "123", "tel:09123456789", "javascript:alert(1)", "1234567890123456", "0917hello000"]) {
    assert.throws(() => validateSiteSection("branches", [{ ...defaultBranches[0], phone }]));
  }
  for (const patch of [{ id: "a#b" }, { address: " " }, { city: "" }, { province: "" }, { name: "" }, { address: "x".repeat(501) }]) {
    assert.throws(() => validateSiteSection("branches", [{ ...defaultBranches[0], ...patch }]));
  }
  assert.throws(() => validateSiteSection("branches", [defaultBranches[0], defaultBranches[0]]));
  assert.throws(() => validateSiteSection("branches", Array.from({ length: 21 }, (_, index) => ({ ...defaultBranches[0], id: `branch-${index}` }))));
  assert.throws(() => validateSiteSection("branches", {}));
});

test("branch locations preserve precise coordinates and override address searches until cleared", () => {
  const location = { latitude: 27.342156, longitude: 53.181234 };
  const saved = validateSiteSection("branches", [{ ...defaultBranches[0], location }]).branches![0];
  assert.deepEqual(saved.location, location);
  assert.equal(branchMapDestination(saved), "27.342156,53.181234");
  assert.equal(branchMapDestination({ ...saved, address: "نشانی ویرایش شده" }), "27.342156,53.181234");
  const cleared = validateSiteSection("branches", [{ ...saved, location: null }]).branches![0];
  assert.equal(cleared.location, null);
  assert.equal(branchMapDestination(cleared), `ایران ${saved.address}`);
  assert.equal(branchMapDestination(defaultBranches[0]), `ایران ${defaultBranches[0].address}`);
  assert.equal(branchMapDestination({ ...saved, location: { latitude: 0, longitude: 0 } }), "0,0");
  assert.deepEqual(withContactContent({ ...defaultSiteContent, branches: [saved] }).branches, [saved]);
});

test("branch locations reject incomplete, nonnumeric and out-of-range coordinates", () => {
  for (const location of [
    {}, [], "27,53", { latitude: 27 }, { longitude: 53 },
    { latitude: "27", longitude: 53 }, { latitude: null, longitude: 53 },
    { latitude: 91, longitude: 53 }, { latitude: -91, longitude: 53 },
    { latitude: 27, longitude: 181 }, { latitude: 27, longitude: -181 },
    { latitude: NaN, longitude: 53 }, { latitude: 27, longitude: Infinity },
  ]) {
    assert.throws(() => validateSiteSection("branches", [{ ...defaultBranches[0], location }]), /موقعیت شعبه/);
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { customerReturnPath, parseCustomerOrdersQuery, parsePasswordChange, parseProfile } from "../src/lib/account-validation";

function form(values: Record<string, string | undefined>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) if (value !== undefined) data.set(key, value);
  return data;
}

test("authentication return paths allow customer pages and reject redirect attacks", () => {
  for (const path of ["/account", "/account/orders", "/account/orders/507f1f77bcf86cd799439011", "/account/profile", "/account/addresses", "/checkout/payment"]) assert.equal(customerReturnPath(path), path);
  for (const path of ["https://evil.example", "//evil.example", "/\\evil.example", "/account/../../admin", "/account%2f..%2fadmin", "/account\n", "/admin", ["/account"], null]) assert.equal(customerReturnPath(path), "/");
});

test("profile updates normalize optional email and whitelist writable fields", () => {
  assert.deepEqual(parseProfile(form({ name: "  کاربر تست  ", email: " Person@Example.com ", mobileNumber: "09120000000", role: "admin", _id: "other-user" })), { profile: { name: "کاربر تست", email: "person@example.com" } });
  assert.deepEqual(parseProfile(form({ name: "کاربر تست", email: " " })), { profile: { name: "کاربر تست", email: null } });
  for (const values of [{ name: "x" }, { name: "x".repeat(51) }, { name: "کاربر", email: "bad@email" }, { name: "کاربر", email: "a b@example.com" }]) assert.ok(parseProfile(form(values)).error);
});

test("password changes require the current password, length bounds and matching confirmation", () => {
  const valid = { currentPassword: "old-password", newPassword: "new-password", confirmPassword: "new-password" };
  assert.deepEqual(parsePasswordChange(form(valid)), { credentials: { currentPassword: valid.currentPassword, password: valid.newPassword } });
  for (const overrides of [{ currentPassword: "" }, { newPassword: "short" }, { confirmPassword: "mismatch" }, { newPassword: "x".repeat(129) }, { newPassword: valid.currentPassword, confirmPassword: valid.currentPassword }]) assert.ok(parsePasswordChange(form({ ...valid, ...overrides })).error);
});

test("order pagination and status input cannot inject database operators", () => {
  assert.deepEqual(parseCustomerOrdersQuery({ status: "active", page: "2" }), { status: "active", page: 2 });
  for (const query of [{ status: "$ne", page: "-2" }, { status: ["paid"], page: ["2"] }, { page: "Infinity" }, { page: "1e6" }, { page: "0" }, { page: "9999999999" }]) assert.deepEqual(parseCustomerOrdersQuery(query), { status: "all", page: 1 });
});

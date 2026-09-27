import { expect, test } from "@playwright/test";

// Run only against an isolated admin server: this test changes storefront settings.
test("admin can manage the public Enamad file while the official seal stays linked", async ({ page, request }) => {
  test.skip(!process.env.ADMIN_E2E_PASSWORD, "Requires an isolated admin server");
  test.setTimeout(90_000);
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  await page.goto("/admin/settings");
  const filename = page.getByLabel("نام فایل تأیید اینماد", { exact: true });
  const link = page.getByLabel("پیوند صفحه اینماد", { exact: true });
  const originalFilename = await filename.inputValue();
  const originalLink = await link.inputValue();
  const first = `enamad-test-${Date.now()}.txt`;
  const second = first.replace("test-", "renamed-");
  const destination = "https://trustseal.enamad.ir/?id=123&Code=Ab%2bc+De";
  const officialDestination = "https://trustseal.enamad.ir/?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R";
  async function save() {
    const response = page.waitForResponse((res) =>
      res.request().method() === "POST" && new URL(res.url()).pathname === "/admin/settings",
    );
    const button = page.getByRole("button", { name: "ذخیره تغییرات", exact: true });
    await button.click();
    await (await response).finished();
    await expect(button).toBeEnabled();
    await expect(page.getByRole("status")).toContainText("تغییرات ذخیره");
  }
  try {
    // Invalid input is rejected by the server and leaves the settings unchanged.
    await filename.fill("robots.txt");
    await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("نام فایل");
    await page.reload();
    await expect(filename).toHaveValue(originalFilename);

    expect((await request.get(`/${first}`, { maxRedirects: 0 })).status()).toBe(404);
    await filename.fill(first);
    await link.fill(destination);
    await save();
    await expect(page.getByRole("link", { name: `/${first}`, exact: true })).toHaveAttribute("href", `/${first}`);
    await page.reload();
    await expect(filename).toHaveValue(first);
    await expect(link).toHaveValue(destination);

    // The request fixture has no admin cookies: verification is public.
    const response = await request.get(`/${first}`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect((await response.body()).length).toBe(0);
    const head = await request.head(`/${first}`, { maxRedirects: 0 });
    expect(head.status()).toBe(200);
    expect((await head.body()).length).toBe(0);
    expect((await request.get(`/${first}?filename=wrong.txt`)).status()).toBe(200);
    expect((await request.get(`/missing-enamad.txt?filename=${first}`)).status()).toBe(404);

    await page.goto("/support");
    const icon = page.locator("footer").getByRole("link", { name: "نماد اعتماد الکترونیکی (اینماد)" });
    await expect(icon).toHaveAttribute("href", officialDestination);
    await expect(icon).toHaveAttribute("target", "_blank");
    await expect(icon).toHaveAttribute("rel", "noopener");
    await expect(icon).toHaveAttribute("referrerpolicy", "origin");
    await expect(icon.locator("img")).toHaveAttribute("src", "https://trustseal.enamad.ir/logo.aspx?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R");
    await expect(icon.locator("img")).toHaveAttribute("referrerpolicy", "origin");
    await expect(icon.locator("img")).toHaveAttribute("code", "JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R");
    await page.route("https://trustseal.enamad.ir/**", (route) => route.fulfill({ body: "صفحه آزمایشی اینماد" }));
    const popupPromise = page.waitForEvent("popup");
    await icon.click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toBe(officialDestination);
    await popup.close();

    await page.goto("/admin/settings");
    await filename.fill(second);
    await save();
    expect((await request.get(`/${first}`)).status()).toBe(404);
    expect((await request.get(`/${second}`)).status()).toBe(200);
    await filename.fill("");
    await link.fill("");
    await save();
    expect((await request.get(`/${second}`)).status()).toBe(404);
    await expect(page.getByRole("link", { name: `/${second}`, exact: true })).toHaveCount(0);
    await page.goto("/support");
    await expect(page.locator("footer").getByAltText("نماد اعتماد الکترونیکی (اینماد)")).toBeVisible();
    await expect(icon).toHaveAttribute("href", officialDestination);
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("User-Agent:");
    expect((await request.get("/fonts/OFL.txt")).status()).toBe(200);
  } finally {
    await page.goto("/admin/settings");
    await filename.fill(originalFilename);
    await link.fill(originalLink);
    await save();
  }
});

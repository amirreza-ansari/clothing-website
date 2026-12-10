import { test, expect } from "@playwright/test";

// Run against the isolated db:seed:landing catalog; never a live storefront.
test.skip(process.env.HOME_SHOPPING_UI !== "1", "Requires the isolated homepage catalog");
test("homepage discovery, cart, history, finder and comparison", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  const hero = page.getByRole("region", { name: "بنرهای فروشگاه" });
  const firstTitle = await hero.getByRole("heading", {level:1}).textContent();
  await hero.getByRole("button", {name:"اسلاید بعدی"}).click();
  await expect(hero.getByRole("heading",{level:1})).not.toHaveText(firstTitle!);
  await hero.getByRole("button", {name:"اسلاید قبلی"}).click();
  const card = page.locator(".shop-product").first();
  const productName = await card.getByRole("heading").innerText();
  await card.getByRole("button",{name:"افزودن به سبد خرید"}).click();
  await expect(page.getByRole("link",{name:"سبد خرید (۱ کالا)"})).toBeVisible();
  await page.getByRole("link",{name:"سبد خرید (۱ کالا)"}).click();
  await expect(page.getByText(productName,{exact:true}).first()).toBeVisible();
  await page.goto("/");
  const search = page.getByRole("combobox",{name:"جستجوی محصولات"});
  await search.fill("ایسوس");
  await expect(page.getByRole("option").first()).toBeVisible();
  await search.press("ArrowDown"); await search.press("Enter");
  await expect(page).toHaveURL(/\/product\//);
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"آخرین محصولات مشاهده‌شده"})).toBeVisible();
  await page.getByRole("button",{name:"پاک کردن فهرست"}).click();
  await expect(page.getByRole("heading",{name:"آخرین محصولات مشاهده‌شده"})).toHaveCount(0);
  await page.locator(".shop-faq summary").first().click();
  await expect(page.locator(".shop-faq details").first()).toHaveAttribute("open","");
  await page.getByRole("link",{name:"شروع انتخاب"}).click();
  await page.getByRole("button",{name:"گیمینگ",exact:true}).click();
  await page.getByRole("button",{name:"مرحله بعد"}).click();
  await page.getByRole("button",{name:"مرحله بعد"}).click();
  await page.getByRole("button",{name:"نمایش پیشنهادها"}).click();
  await expect(page.getByRole("link",{name:"مشاهده مشخصات و خرید"}).first()).toBeVisible();
  await page.getByRole("button",{name:"مقایسه لپ‌تاپ‌ها"}).click();
  await page.getByLabel("مدل ۱",{exact:true}).selectOption({index:1});
  await page.getByLabel("مدل ۲",{exact:true}).selectOption({index:1});
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByLabel("فقط تفاوت‌ها").check();
  await expect(page.locator("tbody tr[data-different=false]")).toHaveCount(0);
  for (const width of [768,360,320]) {
    await page.setViewportSize({width,height:850});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto("/");
  await page.getByRole("button",{name:"باز کردن منوی فروشگاه"}).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: foundation.spec.ts >> renders the Persian RTL foundation
- Location: tests/ui/foundation.spec.ts:3:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'یک شروع روشن.' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'یک شروع روشن.' }) with timeout 5000ms
  - waiting for getByRole('heading', { name: 'یک شروع روشن.' })

```

```yaml
- banner:
  - paragraph: تخفیف‌های ویژه تا ۵۰٪ برای محصولات منتخب | ارسال رایگان برای خرید بالای ۵ میلیون تومان
  - link "لامرد لپ‌تاپ انتخاب هوشمند، خرید آسان":
    - /url: /
    - img
    - text: لامرد لپ‌تاپ انتخاب هوشمند، خرید آسان
  - searchbox "جستجوی لپ‌تاپ، موبایل، قطعات و ..."
  - link "علاقه‌مندی‌ها (۰ کالا)":
    - /url: /favorites
  - link "سبد خرید (۰ کالا)":
    - /url: /cart
    - text: ۰
  - button "تغییر به حالت تاریک"
  - link "ورود / ثبت نام":
    - /url: /login
  - navigation:
    - list:
      - listitem:
        - link "صفحه اصلی":
          - /url: /
      - listitem:
        - link "دسته‌بندی‌ها":
          - /url: "#"
      - listitem:
        - link "پیشنهاد شگفت‌انگیز":
          - /url: /deals
      - listitem:
        - link "برندها":
          - /url: /brands
      - listitem:
        - link "مجله لامرد":
          - /url: /blog
      - listitem:
        - link "پشتیبانی":
          - /url: /support
- main:
  - heading "جدیدترین لپ‌تاپ‌های 2025" [level=2]
  - paragraph: عملکرد لاکچری، طراحی حرفه‌ای با بهترین انتخاب حرفه‌ای
  - button "مشاهده محصولات"
  - heading "لپ‌تاپ‌های گیمینگ" [level=2]
  - paragraph: قدرت واقعی را تجربه کنید. بهترین تجهیزات گیمینگ
  - button "مشاهده محصولات"
  - heading "لوازم جانبی لپ‌تاپ" [level=2]
  - paragraph: راحتی، کارایی و زیبایی با محصولات باکیفیت
  - button "مشاهده محصولات"
  - button "اسلاید قبلی"
  - button "اسلاید بعدی"
  - button "برو به اسلاید 1"
  - button "برو به اسلاید 2"
  - button "برو به اسلاید 3"
  - link "لپ‌تاپ":
    - /url: /category/laptop
  - link "مانیتور":
    - /url: /category/monitor
  - link "گیمینگ":
    - /url: /category/gaming
  - link "لوازم جانبی":
    - /url: /category/accessories
  - link "هدفون":
    - /url: /category/headphones
  - link "تبلت":
    - /url: /category/tablet
  - link "کابل":
    - /url: /category/cables
  - link "تعمیرات":
    - /url: /category/repairs
  - heading "محبوب‌ترین لپ‌تاپ‌ها" [level=2]
  - link "لپ‌تاپ‌های گیمینگ قدرت واقعی را تجربه کنید مشاهده محصولات":
    - /url: /category/gaming
    - heading "لپ‌تاپ‌های گیمینگ" [level=3]
    - paragraph: قدرت واقعی را تجربه کنید
    - text: مشاهده محصولات
  - link "لوازم جانبی لپ‌تاپ راحتی، کارایی و زیبایی مشاهده محصولات":
    - /url: /category/accessories
    - heading "لوازم جانبی لپ‌تاپ" [level=3]
    - paragraph: راحتی، کارایی و زیبایی
    - text: مشاهده محصولات
  - heading "تخفیف‌های شگفت‌انگیز" [level=2]
  - paragraph: فقط برای مدت محدود
  - text: ۲ روز ۱۴ ساعت ۳۵ دقیقه ۴۲ ثانیه
  - link "مشاهده همه":
    - /url: /deals
  - heading "پرفروش‌ترین محصولات" [level=2]
  - heading "برندهای محبوب" [level=2]
  - link "ASUS":
    - /url: /brand/asus
  - link "Lenovo":
    - /url: /brand/lenovo
  - link "Apple":
    - /url: /brand/apple
  - link "MSI":
    - /url: /brand/msi
  - link "HP":
    - /url: /brand/hp
  - link "Dell":
    - /url: /brand/dell
  - link "Acer":
    - /url: /brand/acer
  - link "Razer":
    - /url: /brand/razer
  - heading "پرداخت امن" [level=3]
  - paragraph: با درگاه‌های معتبر بانکی
  - heading "پشتیبانی ۲۴ ساعته" [level=3]
  - paragraph: از ۹ صبح تا ۹ شب پاسخگوی شما
  - heading "ارسال سریع" [level=3]
  - paragraph: به سراسر کشور تحویل سریع
  - heading "تضمین اصالت کالا" [level=3]
  - paragraph: با ضمانت بازگشت تا ۷ روز
- contentinfo:
  - img
  - text: لامرد لپ‌تاپ
  - paragraph: فروشگاه تخصصی لپ‌تاپ و تجهیزات کامپیوتری با ضمانت اصالت کالا و پشتیبانی ۲۴ ساعته
  - text: ۰۲۱-۱۲۳۴۵۶۷۸ info@lamerdlaptop.ir تهران، خیابان ولیعصر، پلاک ۱۲۳۴
  - heading "درباره ما" [level=3]
  - list:
    - listitem:
      - link "تماس با ما":
        - /url: /contact
    - listitem:
      - link "درباره لامرد لپ‌تاپ":
        - /url: /about
    - listitem:
      - link "همکاری با ما":
        - /url: /careers
    - listitem:
      - link "فرصت‌های شغلی":
        - /url: /jobs
  - heading "خدمات مشتریان" [level=3]
  - list:
    - listitem:
      - link "پیگیری سفارش":
        - /url: /track
    - listitem:
      - link "رویه‌های ارسال و پرداخت":
        - /url: /shipping
    - listitem:
      - link "شرایط و قوانین":
        - /url: /terms
    - listitem:
      - link "حریم خصوصی":
        - /url: /privacy
  - heading "راهنمای سریع" [level=3]
  - list:
    - listitem:
      - link "صفحه اصلی":
        - /url: /
    - listitem:
      - link "محصولات":
        - /url: /products
    - listitem:
      - link "پشتیبانی":
        - /url: /support
    - listitem:
      - link "تماس با ما":
        - /url: /contact
  - heading "عضویت در خبرنامه" [level=3]
  - paragraph: از جدیدترین محصولات و تخفیف‌ها با خبر شوید
  - textbox "ایمیل خود را وارد کنید"
  - button
  - heading "ما را دنبال کنید" [level=4]
  - link:
    - /url: "#"
  - link:
    - /url: "#"
  - link:
    - /url: "#"
  - link:
    - /url: "#"
  - paragraph: © ۱۴۰۳ تمامی حقوق این وب‌سایت برای فروشگاه لامرد لپ‌تاپ محفوظ است
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test("renders the Persian RTL foundation", async ({ page }) => {
  4  |   await page.goto("/");
  5  |   await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
  6  |   await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
> 7  |   await expect(page.getByRole("heading", { name: "یک شروع روشن." })).toBeVisible();
     |                                                                      ^ Error: expect(locator).toBeVisible() failed
  8  |   await expect(page.getByText("۱۲٬۵۰۰٬۰۰۰ تومان")).toBeVisible();
  9  | });
  10 | 
```
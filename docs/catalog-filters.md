# Category products and filters

The navbar opens the selected category. A category lists products assigned directly to it and to any descendant category. Assigning a product to a parent does **not** put it in every child category. For example, a printer assigned to `لوازم جانبی` must be edited and assigned to `پرینتر` to appear on `/category/printer`; it will still appear under `لوازم جانبی`.

During this change, the configured development database had a `printer` category with no assigned products or children, and no printer-named products. No existing product assignments were changed. Printer navigation is covered with isolated database fixtures; check the assignments in the database used by your website if it still appears empty.

## Automatic filters

- Brands, colors, final-price bounds and specifications come from all products in the selected category subtree (and the current search/collection).
- Both standard CPU/GPU/RAM/storage/display fields and custom `specs.attributes` are supported. Empty fields and zero RAM/screen-size defaults do not create options.
- Custom attribute names are matched after trimming. Use consistent names across products; `نوع چاپ` and `فناوری چاپ` are separate properties. Renaming a filter's display title does not rename product data.
- Values containing commas are kept intact. Multiple values within one property are ORed; different properties are ANDed.
- Colors include custom hex values. Hex letter case is ignored. Removing the last product with an automatic value removes that value on the next request.
- Option counts describe the category/search scope before sidebar selections; options and price bounds stay stable as filters narrow the results. This lets shoppers select alternatives even after getting zero results.
- Filter selections are stored in the URL. Changing filters resets pagination. Selected chips can remove stale or hidden filters.
- Old CPU/GPU/RAM/screen-size query URLs are still accepted.

## Admin controls

Open `/admin/categories`, expand a category, then use `فیلترهای این دسته‌بندی`:

1. Click `دریافت ویژگی‌های محصولات` to discover properties from that category and its descendants.
2. Choose an existing property or enter the exact name of a custom product attribute, then click `افزودن`.
3. Set its display title, visibility, position and optional prioritized values (one per line).
4. Leave `نمایش خودکار ویژگی‌های جدید محصولات` enabled to append newly discovered properties. Turn it off to show only explicitly configured properties. New values of enabled properties are still discovered automatically.
5. Save the category using its existing save button.

These settings apply to the selected category's page only, not automatically to child-category pages or the all-products listing. Brands, colors and price bounds always come from products. Configuring a property does not create or modify product attributes. Manual values with no matching products show a count of zero. Removing a rule restores automatic behavior; disable its visibility to hide it.

Use `مدیریت محصولات این دسته و زیرمجموعه‌ها` or the category filter on `/admin/products` to inspect assignments. The product editor includes a printer attribute template and guidance to select the most specific category.

## Manual verification

1. Edit/create a printer in `/admin/products`. Assign it to `پرینتر` (or a child), add `نوع چاپ = لیزری`, `نوع اتصال = USB, Wi-Fi`, and a custom color such as `#123ABC`, then save.
2. Open `دسته‌بندی‌ها` → `پرینتر`. Verify the product appears, along with its custom properties, brand and color. Verify it also appears in the parent category.
3. Select its property and color, then reload. The same filters and product should remain selected. Use the selected chips or `پاک کردن فیلترها` to clear them. Repeat in the mobile filter drawer.
4. Add/edit a second printer with a different property value and color. Refresh the listing and verify the new options appear without changing code or category settings.
5. In category settings rename `نوع چاپ` to `روش چاپ`, move it, hide another property, save, and refresh the listing. Test automatic discovery on and off. Restore your preferred configuration afterward.
6. Test a price range, including a product above 100 million tomans if available. Bounds and results use the discounted payable price. An empty combination should retain removable selections.

Automated checks: `npm test`, `npm run lint`, `npm run typecheck`.

Browser tests are in `tests/ui/catalog-filters.spec.ts`. They require a separate server connected to an **empty disposable localhost database ending in `_test`**, with `ADMIN_PASSWORD` configured. Set `PLAYWRIGHT_BASE_URL`, `CATALOG_FILTERS_UI_TEST_MONGODB_URI` and `ADMIN_E2E_PASSWORD` to that server/database. The tests seed and drop only that disposable database.

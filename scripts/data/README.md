# Demo catalog

`demo-products.json` contains the original 50 laptop presentation fixtures.
`demo-accessories.json` adds 30 products to the previously empty categories:
six mice, six keyboards (including one mouse/keyboard bundle), eight headphones,
five general-purpose monitors and five gaming monitors. All existing category
pages now have products, either directly or through their descendants.
Persian names and hardware specifications were assembled from the linked product
listings for this demo batch. Each record preserves its product source and two
original image URLs. Configurations of the same chassis can share photos.

Prices (Tomans), discounts, stock, ratings, badges and warranty text are synthetic
demo values, not live offers, customer reviews or verified warranty commitments.
These fixtures are for test/client presentations. Image ownership remains with
the respective rights holders; source URLs record provenance, not a license.

Run from the project root:

```sh
npm run db:seed:demo -- --dry-run
npm run db:seed:demo
```

The script uses the same environment loading as the application (development by
default; production when `NODE_ENV=production`). It requires the existing catalog
categories, MongoDB, and the configured Liara image storage. It validates all 80
records first, then downloads, decodes, optimizes and uploads photos as WebP into
`products/demo-catalog-v1/`. Public image access is checked before database writes.
Original links stay in this fixture; the website uses its own hosted image URLs.

Imports only insert missing `demo-` slugs. Existing products and categories are
never deleted or updated, including earlier demo imports and later admin edits.
Reruns skip existing products and reuse deterministic image keys after failures.
The dry run validates fixtures and category references without uploading or writing.

Peripheral and monitor details use `specs.attributes` for meaningful feature labels
instead of laptop CPU/RAM placeholders. These features can be edited in the admin
product form. Laptop specifications retain their existing fields.

To identify these exact batches later, use the slugs in both JSON files. No destructive
cleanup runs automatically. Do not use `db:seed:landing` to extend this catalog:
that older script clears the existing product and category collections.

import "server-only";

// URLs published by the previous sitemap. Resolve them against the catalog,
// including saved aliases, instead of redirecting over an existing product.
export const legacyProductSlugs = new Map([
  ["hp-omen-16-gaming-laptop-hyper-x", "hp-omen-16-gaming-laptop hyper x"],
  ["surface-pro-9-core-i7-16gb-512gb-keyboard-pen", "surface-pro-9-core-i7-16gb-512gb-keyboard+pen"],
  ["آل-این-وان-استوک-dell-optiplex-مدل-7460-با-پردازنده-i5-نسل-8", "آل این وان استوک dell optiplex مدل 7460 با پردازنده i5 نسل 8"],
]);

// Used only when the product is absent and the related guide is published.
export const legacyProductGuides = new Map([
  ["apple-macbook-neo-mhf-d4", "apple-macbook-neo-mhf-d4-buying-guide-6ab25fc39bf7ba581dbfc598"],
]);

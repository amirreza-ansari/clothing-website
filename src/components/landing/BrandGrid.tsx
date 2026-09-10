"use client";

const brands = [
  { name: "ASUS", logo: "asus", href: "/brand/asus" },
  { name: "Lenovo", logo: "lenovo", href: "/brand/lenovo" },
  { name: "Apple", logo: "apple", href: "/brand/apple" },
  { name: "MSI", logo: "msi", href: "/brand/msi" },
  { name: "HP", logo: "hp", href: "/brand/hp" },
  { name: "Dell", logo: "dell", href: "/brand/dell" },
  { name: "Acer", logo: "acer", href: "/brand/acer" },
  { name: "Razer", logo: "razer", href: "/brand/razer" },
];

export default function BrandGrid() {
  return (
    <section className="my-12">
      <h2 className="mb-6 text-center text-2xl font-extrabold">برندهای محبوب</h2>
      <div className="grid grid-cols-4 gap-4 lg:grid-cols-8">
        {brands.map((brand) => (
          <a
            key={brand.name}
            href={brand.href}
            className="group flex aspect-square items-center justify-center rounded-xl border border-border bg-card p-4 transition-all hover:border-primary hover:shadow-card"
          >
            <div className="text-center">
              <div className="text-2xl font-extrabold text-muted-foreground transition-colors group-hover:text-foreground">
                {brand.name}
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

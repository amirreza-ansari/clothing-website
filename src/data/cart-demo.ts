import type { CartItem } from "@/types/cart";

function createLaptopImage(brand: string, label: string, accent: string): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#101827" />
          <stop offset="100%" stop-color="#05070c" />
        </linearGradient>
        <radialGradient id="glow" cx="0" cy="0" r="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.5" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="480" fill="url(#bg)" />
      <circle cx="480" cy="80" r="220" fill="url(#glow)" />
      <text x="34" y="54" fill="${accent}" font-family="Arial, sans-serif" font-size="26" font-weight="800" letter-spacing="4">${brand}</text>
      <rect x="60" y="96" width="520" height="318" rx="18" fill="#0b1220" stroke="#334155" stroke-width="3" />
      <rect x="78" y="118" width="484" height="238" rx="12" fill="#0e2a52" stroke="#475569" stroke-width="2" />
      <text x="320" y="228" text-anchor="middle" fill="#f8fafc" font-family="Arial, sans-serif" font-size="40" font-weight="800" letter-spacing="2">${label}</text>
      <text x="320" y="270" text-anchor="middle" fill="${accent}" font-family="Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="3">LAMERD LAPTOP</text>
      <rect x="60" y="360" width="520" height="22" rx="11" fill="#334155" />
      <rect x="230" y="398" width="180" height="14" rx="7" fill="#1f2937" />
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const demoCartItems: CartItem[] = [
  {
    productId: "demo-asus-fx506hf-f15",
    slug: "asus-fx506hf-f15",
    name: "لپ‌تاپ ایسوس مدل FX506HF F15 FXF Gaming F15",
    englishName: "FX506HF F15 (i5-11400H / 16GB / 512GB SSD / RTX 2050 / 15.6\" FHD)",
    brand: "ASUS",
    image: createLaptopImage("ASUS", "TUF GAMING", "#0066ff"),
    originalPrice: 44_950_000,
    finalPrice: 44_450_000,
    discountPercent: 5,
    stock: 6,
    warranty: "گارانتی اصلی ۲۴ ماهه",
    specs: {
      cpu: "Intel Core i5 11400H",
      ram: "16GB DDR4",
      storage: "512GB SSD",
      gpu: "RTX 2050 4GB",
      screenSize: "15.6\" FHD",
    },
    quantity: 1,
    giftWrap: false,
  },
  {
    productId: "demo-lenovo-ideapad-slim-3",
    slug: "lenovo-ideapad-slim-3",
    name: "لپ‌تاپ لنوو مدل IdeaPad Slim 3 15IAH8",
    englishName: "IdeaPad Slim 3 (i5-12450H / 8GB / 512GB SSD / Intel UHD / 15.6\" FHD)",
    brand: "Lenovo",
    image: createLaptopImage("LENOVO", "IDEAPAD", "#7c3aed"),
    originalPrice: 32_048_000,
    finalPrice: 28_548_000,
    discountPercent: 11,
    stock: 9,
    warranty: "گارانتی اصلی ۲۴ ماهه",
    specs: {
      cpu: "Intel Core i5 12450H",
      ram: "8GB DDR4",
      storage: "512GB SSD",
      gpu: "Intel UHD Graphics",
      screenSize: "15.6\" FHD",
    },
    quantity: 1,
    giftWrap: true,
  },
];

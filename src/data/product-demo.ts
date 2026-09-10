import type { FAQ, ProductDetail, Review } from "@/types/product-detail";

export const demoProduct: ProductDetail = {
  _id: "demo-asus-tuf-gaming-f15-fx507zc4",
  slug: "asus-tuf-gaming-f15-fx507zc4",
  name: "لپ تاپ ایسوس TUF Gaming F15 FX507ZC4",
  englishName: "ASUS TUF Gaming F15 FX507ZC4",
  brand: "ASUS",
  price: 89_800_000,
  finalPrice: 83_602_000,
  discountPercent: 7,
  stock: 8,
  images: [],
  colors: [
    { name: "Graphite Black", value: "#1f2937" },
    { name: "Mecha Gray", value: "#cbd5e1" },
  ],
  warranty: "گارانتی اصلی ۲۴ ماهه شرکت ایسوس",
  seller: "لامرد لپ‌تاپ",
  rating: 4.5,
  highlights: [
    { label: "پردازنده", value: "Intel Core i7 12700H" },
    { label: "کارت گرافیک", value: "NVIDIA RTX 4060" },
    { label: "حافظه رم", value: "16GB DDR5" },
    { label: "حافظه داخلی", value: "1TB NVMe SSD" },
  ],
  specs: [
    {
      label: "پردازنده (CPU)",
      value: "Intel Core i7-12700H (2.3 GHz up to 4.7 GHz, 14 Cores, 20 Threads)",
    },
    {
      label: "کارت گرافیک",
      value: "NVIDIA GeForce RTX 4060 8GB GDDR6",
    },
    {
      label: "صفحه نمایش",
      value: '15.6" FHD (1920×1080) 144Hz IPS',
    },
    {
      label: "حافظه رم",
      value: "16GB DDR5 (2×8GB)",
    },
    {
      label: "حافظه داخلی",
      value: "1TB NVMe SSD",
    },
    {
      label: "درگاه‌ها",
      value: "USB 3.2, USB-C, HDMI 2.1, LAN, 3.5mm Audio",
    },
    {
      label: "باتری",
      value: "90Wh, 4-Cell",
    },
    {
      label: "وزن",
      value: "2.2 kg",
    },
  ],
  breadcrumbs: [
    { label: "خانه", href: "/" },
    { label: "لپ تاپ", href: "/category/laptop" },
    { label: "ایسوس", href: "/category/asus" },
    { label: "TUF Gaming" },
  ],
};

export const demoFaqs: FAQ[] = [
  {
    id: "faq-1",
    question: "آیا این مدل قابلیت ارتقاء رم دارد؟",
    answer:
      "بله، این مدل دارای دو اسلات رم است و تا ۶۴ گیگابایت حافظه DDR5 را پشتیبانی می‌کند.",
  },
  {
    id: "faq-2",
    question: "آیا گارانتی شامل شکستگی هم می‌شود؟",
    answer:
      "خیر، گارانتی اصلی ۲۴ ماهه ایسوس نقص‌های سخت‌افزاری و تولید را پوشش می‌دهد و شامل آسیب فیزیکی، شکستگی و نفوذ مایعات نمی‌شود.",
  },
  {
    id: "faq-3",
    question: "زمان ارسال به تهران چقدر است؟",
    answer:
      "سفارش‌های تهران معمولا بین ۲ تا ۴ روز کاری با پیک یا پست پیشتاز تحویل داده می‌شوند.",
  },
  {
    id: "faq-4",
    question: "آیا امکان پرداخت در محل وجود دارد؟",
    answer:
      "بله، برای تهران و برخی از شهرهای بزرگ امکان پرداخت در محل فراهم است.",
  },
];

export const demoReviews: Review[] = [
  {
    id: "review-1",
    author: "علی رضایی",
    rating: 5,
    timeAgo: "۳ روز پیش",
    comment:
      "کیفیت ساخت عالی و سیستم خنک‌کننده بسیار خوبی داره. بعد از چند ساعت گیمینگ، دما کاملا کنترل شده بود و عملکرد پردازنده و کارت گرافیک واقعا رضایت‌بخشه.",
    isVerified: true,
  },
  {
    id: "review-2",
    author: "مهدی کریمی",
    rating: 4,
    timeAgo: "۱ هفته پیش",
    comment:
      "نمایشگر ۱۴۴ هرتزی برای بازی‌های رقابتی فوق‌العاده است. شارژدهی باتری هم در استفاده معمولی خوبه؛ فقط وزن دستگاه برای جابه‌جایی روزانه کمی زیاده.",
    isVerified: true,
  },
  {
    id: "review-3",
    author: "سارا احمدی",
    rating: 5,
    timeAgo: "۲ هفته پیش",
    comment:
      "ارسال سریع و بسته‌بندی حرفه‌ای بود. برای کارهای گرافیکی و تدوین سبک کاملا جواب داده و گارانتی معتبر خیالم رو راحت کرده.",
    isVerified: true,
  },
];

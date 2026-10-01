/** Regenerate the local About sharing image: node scripts/generate-about-social.mjs */
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";

const asset = async (path, mime) => `data:${mime};base64,${(await readFile(new URL(path, import.meta.url))).toString("base64")}`;
const [font, laptop] = await Promise.all([
  asset("../public/fonts/Vazirmatn.woff2", "font/woff2"),
  asset("../public/images/about/laptop.svg", "image/svg+xml"),
]);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html lang="fa" dir="rtl"><style>
    @font-face{font-family:Vazirmatn;src:url('${font}');font-weight:100 900}
    *{box-sizing:border-box}html{overflow:hidden}body{position:relative;margin:0;width:1200px;height:630px;background:#0a1427;color:#f3f7ff;font-family:Vazirmatn;overflow:hidden}
    .grid{position:absolute;inset:0;background-image:linear-gradient(#a0c6ff09 1px,transparent 1px),linear-gradient(90deg,#a0c6ff09 1px,transparent 1px);background-size:44px 44px}
    .copy{position:absolute;right:70px;top:86px;width:535px}.brand{font-size:22px;color:#9cbbe7;display:flex;align-items:center;gap:15px}.brand:before{content:'';width:32px;height:3px;background:#ff6b00}
    h1{font-size:63px;font-weight:900;line-height:1.65;margin:28px 0 10px;letter-spacing:-2px}em{color:#78b0ff;font-style:normal}p{font-size:23px;line-height:2;color:#adc0dc;margin:0}
    img{position:absolute;width:590px;height:auto;left:-15px;top:65px}.bottom{position:absolute;bottom:51px;right:70px;font-size:17px;color:#a3b9d8}.bottom:before{content:'';position:absolute;top:-20px;width:1050px;height:1px;background:#31425a}
  </style><div class="grid"></div><img src="${laptop}" alt=""><div class="copy"><div class="brand">درباره لپ ایران</div><h1>فناوری، نزدیک‌تر<br>به <em>انتخاب شما.</em></h1><p>دنیای لپ‌تاپ، سخت‌افزار و لوازم جانبی</p></div><div class="bottom">برای کار، یادگیری، خلاقیت و لحظه‌های بازی</div></html>`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
  await page.screenshot({ path: new URL("../public/images/about/social.png", import.meta.url).pathname });
} finally { await browser.close(); }

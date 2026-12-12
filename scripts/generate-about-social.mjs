/** Regenerate the laptop artwork, poster and sharing image: node scripts/generate-about-social.mjs */
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const asset = async (path, mime) => `data:${mime};base64,${(await readFile(new URL(path, import.meta.url))).toString("base64")}`;
const [font, mark, bundle] = await Promise.all([
  asset("../public/fonts/Vazirmatn.woff2", "font/woff2"),
  asset("../public/images/website-icon.png", "image/png"),
  build({ entryPoints: ["src/components/about/studio.ts"], bundle: true, write: false, globalName: "studio" }),
]);
const output = name => new URL(`../public/images/about/${name}`, import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const artwork = await page.evaluate(async logo => {
    const mark = new Image();
    mark.src = logo;
    await mark.decode();
    const wallpaper = document.createElement("canvas");
    wallpaper.width = 1920;
    wallpaper.height = 1200;
    const paint = wallpaper.getContext("2d");
    const gradient = paint.createLinearGradient(80, 0, 1770, 1200);
    ["#0077ff", "#071b54", "#02081b", "#06256e", "#071131"].forEach((color, index) => gradient.addColorStop(index / 4, color));
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 1920, 1200);
    function ribbon(start, end, colors) {
      const colorscale = paint.createLinearGradient(0, 0, 1000, 0);
      colors.forEach((color, index) => colorscale.addColorStop(index / (colors.length - 1), color));
      paint.fillStyle = colorscale;
      paint.fillRect(0, 0, 1000, 1);
      const pixels = paint.getImageData(0, 0, 1000, 1).data;
      for (let line = 0; line < 1000; line++) {
        const curve = start.map((value, index) => value + (end[index] - value) * line / 999);
        paint.beginPath();
        paint.moveTo(-10, curve[0]);
        paint.bezierCurveTo(...curve.slice(1));
        paint.lineWidth = 3;
        paint.strokeStyle = `rgb(${pixels.slice(line * 4, line * 4 + 3).join(",")})`;
        paint.stroke();
      }
    }
    ribbon([850, 760, 100, 1250, 1610, 1940, -420], [1500, 360, -160, 1340, 1570, 1940, 60],
      ["#092475", "#005dff", "#4cceff", "#2155df", "#0b1f69", "#020b22"]);
    ribbon([1140, 530, 90, 1120, 1670, 1940, 5], [1540, 1090, 250, 1480, 1090, 1940, 510],
      ["#b6efff", "#1273ff", "#0b36bc", "#071345", "#040b25", "#124ab3"]);
    ribbon([1410, 780, 530, 1330, 1430, 1940, 410], [1520, 670, 390, 1510, 1680, 1940, 450],
      ["#ff6412", "#ffc367", "#ff652b", "#8b2419", "#09102e"]);
    paint.save();
    paint.translate(1920, 1200);
    paint.rotate(Math.PI);
    ribbon([1610, 800, 410, 1500, 1660, 1940, 230], [1700, 780, 1080, 1490, 1560, 1940, 690],
      ["#052291", "#358bff", "#88ecff", "#076aff", "#0b30b4", "#030622"]);
    paint.restore();
    const badge = document.createElement("canvas");
    badge.width = 600;
    badge.height = 300;
    const icon = badge.getContext("2d");
    icon.drawImage(mark, 0, 0, 600, 300);
    icon.globalCompositeOperation = "source-in";
    icon.fillStyle = "#f8fbff";
    icon.fillRect(0, 0, 600, 300);
    paint.drawImage(badge, 660, 400);
    return wallpaper.toDataURL("image/webp", 0.96);
  }, mark);
  await writeFile(output("screen.webp"), Buffer.from(artwork.split(",")[1], "base64"));
  const render = await page.evaluate(async src => {
    const display = new Image();
    display.src = src;
    await display.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, preserveDrawingBuffer: true });
    const model = window.studio.createStudio(context, display);
    model.resize(1440, 1200, 2);
    model.render();
    const still = canvas.toDataURL();
    model.dispose();
    return still;
  }, artwork);
  const poster = await sharp(Buffer.from(render.split(",")[1], "base64")).resize(1440).webp({ quality: 93 }).toBuffer();
  await writeFile(output("laptop.webp"), poster);
  const laptop = `data:image/webp;base64,${poster.toString("base64")}`;
  await page.setContent(`<!doctype html><html lang="fa" dir="rtl"><style>
    @font-face{font-family:Vazirmatn;src:url('${font}');font-weight:100 900}
    *{box-sizing:border-box}html{overflow:hidden}body{position:relative;margin:0;width:1200px;height:630px;background:#0a1427;color:#f3f7ff;font-family:Vazirmatn;overflow:hidden}
    .grid{position:absolute;inset:0;background:radial-gradient(ellipse at 24% 53%,#1049a7,#071227 47%,#060b16 86%)}
    .copy{position:absolute;right:70px;top:86px;width:535px}.brand{font-size:22px;color:#9cbbe7;display:flex;align-items:center;gap:15px}.brand:before{content:'';width:32px;height:3px;background:#ff6b00}
    h1{font-size:63px;font-weight:900;line-height:1.65;margin:28px 0 10px;letter-spacing:-2px}em{color:#78b0ff;font-style:normal}p{font-size:23px;line-height:2;color:#adc0dc;margin:0}
    img{position:absolute;width:590px;height:auto;left:-15px;top:65px}.bottom{position:absolute;bottom:51px;right:70px;font-size:17px;color:#a3b9d8}.bottom:before{content:'';position:absolute;top:-20px;width:1050px;height:1px;background:#31425a}
  </style><div class="grid"></div><img src="${laptop}" alt=""><div class="copy"><div class="brand">درباره لپ ایران</div><h1>فناوری، نزدیک‌تر<br>به <em>انتخاب شما.</em></h1><p>دنیای لپ‌تاپ، سخت‌افزار و لوازم جانبی</p></div><div class="bottom">برای کار، یادگیری، خلاقیت و لحظه‌های بازی</div></html>`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
  await page.screenshot({ path: new URL("../public/images/about/social.png", import.meta.url).pathname });
} finally { await browser.close(); }

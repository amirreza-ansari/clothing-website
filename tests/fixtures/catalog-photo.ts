import sharp from "sharp";

/** Deterministic raster fixtures: a dark product and colored screen against various backgrounds. */
export async function catalogPhoto({ width = 800, height = 600, background = "white", framing = "normal" }: {
  width?: number;
  height?: number;
  background?: "white" | "transparent" | "gray" | "busy" | "desk";
  framing?: "normal" | "cropped" | "tiny" | "empty";
} = {}) {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let rgba = [255, 255, 255, 255];
    if (background === "transparent") rgba = [0, 0, 0, 0];
    if (background === "gray") rgba = [210, 210, 210, 255];
    if (background === "busy") rgba = [100 + x % 110, 80 + y % 130, 50, 255];
    if (background === "desk" && y > height * 0.65) rgba = [135, 94, 55, 255];
    const left = framing === "cropped" ? 0 : framing === "tiny" ? 0.48 : 0.2;
    const right = framing === "tiny" ? 0.52 : 0.8;
    if (framing !== "empty" && x >= width * left && x <= width * right && y >= height * 0.2 && y <= height * 0.8) {
      rgba = [25, 25, 25, 255];
      if (x > width * 0.3 && x < width * 0.7 && y > height * 0.3 && y < height * 0.65) rgba = [30, 80, 200, 255];
    }
    pixels.set(rgba, (y * width + x) * 4);
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

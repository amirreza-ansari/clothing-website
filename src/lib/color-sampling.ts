/** Clamp a pointer to actual bitmap pixels, including clicks on the far edge. */
export function imagePixel(position: number, displayedSize: number, bitmapSize: number) {
  return Math.max(0, Math.min(bitmapSize - 1, Math.floor(position / displayedSize * bitmapSize)));
}
export function pixelHex(pixel: ArrayLike<number>) {
  return `#${[pixel[0], pixel[1], pixel[2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

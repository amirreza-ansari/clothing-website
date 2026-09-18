/** Match the uploaded bytes to a supported raster format before publishing them. */
export function matchesImageSignature(
  bytes: Uint8Array,
  mime: string,
): boolean {
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  if (mime === "image/jpeg" || mime === "image/jpg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png")
    return [137, 80, 78, 71, 13, 10, 26, 10].every(
      (value, i) => bytes[i] === value,
    );
  if (mime === "image/gif") return ["GIF87a", "GIF89a"].includes(ascii(0, 6));
  if (mime === "image/webp")
    return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  if (mime === "image/avif")
    return ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 32));
  return false;
}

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
  if (mime === "image/avif") {
    if (bytes.length < 16 || ascii(4, 8) !== "ftyp") return false;
    const boxSize = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
    if (boxSize < 16 || boxSize > bytes.length || boxSize % 4 !== 0) return false;
    const isAvifBrand = (offset: number) => ["avif", "avis"].includes(ascii(offset, offset + 4));
    if (isAvifBrand(8)) return true;
    for (let offset = 16; offset < boxSize; offset += 4) {
      if (isAvifBrand(offset)) return true;
    }
  }
  return false;
}

/** Detect supported raster content independently of the filename or MIME label. */
export function detectImageType(bytes: Uint8Array): string | null {
  return ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]
    .find((mime) => matchesImageSignature(bytes, mime)) ?? null;
}

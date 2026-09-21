import { writeFile } from "node:fs/promises";
import sharp from "sharp";

// Run from the project root after replacing the supplied logo artwork.
// Match BrandLogo's square, centered CSS viewport; preserve the source file.
const source = "public/images/website-icon.png";
const { width, height } = await sharp(source).metadata();
const side = Math.min(width, height);
const square = await sharp(source)
  .extract({
    left: Math.floor((width - side) / 2),
    top: Math.floor((height - side) / 2),
    width: side,
    height: side,
  })
  .png()
  .toBuffer();

await sharp(square).resize(96, 96).png().toFile("src/app/icon1.png");
await sharp(square)
  .resize(156, 156)
  .flatten({ background: "#ffffff" })
  .extend({ top: 12, bottom: 12, left: 12, right: 12, background: "#ffffff" })
  .png()
  .toFile("src/app/apple-icon.png");

const embedded = await sharp(square).resize(512, 512).png().toBuffer();
await writeFile(
  "src/app/icon0.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><image width="512" height="512" href="data:image/png;base64,${embedded.toString("base64")}"/></svg>\n`,
);

// ICO supports PNG entries, allowing multiple tab sizes without another dependency.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map((size) => sharp(square).resize(size, size).png().toBuffer()));
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
frames.forEach((frame, index) => {
  const entry = 6 + index * 16;
  directory[entry] = sizes[index];
  directory[entry + 1] = sizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
await writeFile("src/app/favicon.ico", Buffer.concat([directory, ...frames]));

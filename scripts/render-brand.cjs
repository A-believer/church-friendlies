// Render the canonical brand mark for browsers and Apple devices.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const root = process.cwd();
const source = path.join(root, "public", "brand", "mark.svg");
const app = path.join(root, "src", "app");

async function main() {
  fs.copyFileSync(source, path.join(app, "icon.svg"));
  await sharp(source).resize(180, 180).png().toFile(path.join(app, "apple-icon.png"));
  const brand = path.join(root, "public", "brand");
  for (const size of [192, 512]) {
    await sharp(source).resize(size, size).png().toFile(path.join(brand, `app-${size}.png`));
  }
  const mark = await sharp(source).resize(384, 384).png().toBuffer();
  await sharp({ create: { width: 512, height: 512, channels: 4, background: "#49305e" } })
    .composite([{ input: mark, left: 64, top: 64 }]).png().toFile(path.join(brand, "app-maskable.png"));
  const sizes = [16, 32, 48, 256];
  const images = await Promise.all(sizes.map((size) => sharp(source).resize(size, size).png().toBuffer()));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((png, i) => {
    const start = 6 + i * 16;
    header[start] = sizes[i] === 256 ? 0 : sizes[i];
    header[start + 1] = header[start];
    header.writeUInt16LE(1, start + 4);
    header.writeUInt16LE(32, start + 6);
    header.writeUInt32LE(png.length, start + 8);
    header.writeUInt32LE(offset, start + 12);
    offset += png.length;
  });
  fs.writeFileSync(path.join(app, "favicon.ico"), Buffer.concat([header, ...images]));
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });

// Draws the app icons (an open book on pastel butter) without any image library.
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

function png(size) {
  const rows = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let c = [255, 244, 194]; // butter
      const dx = Math.abs(u - 0.5);
      const top = 0.32 - 0.06 * Math.sin(Math.min(dx / 0.28, 1) * Math.PI);
      if (dx < 0.28 && v > top && v < top + 0.38) {
        c = u < 0.5 ? [155, 126, 189] : [224, 144, 90]; // lavender and peach pages
        const line = ((v - top) * 14) % 2;
        if (dx > 0.05 && dx < 0.23 && v - top > 0.07 && v - top < 0.31 && line < 0.5) c = [255, 255, 255];
      }
      if (dx < 0.008 && v > 0.3 && v < 0.72) c = [52, 52, 63];
      rows.set(c, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
  writeFileSync(`public/icons/${name}.png`, png(size));
}
console.log("Icons written to public/icons");

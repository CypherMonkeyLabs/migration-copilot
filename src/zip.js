/** Minimal stored (uncompressed) ZIP writer. No dependencies. */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function dosStamp(date) {
  const time = (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | (date.getUTCSeconds() >> 1);
  const day = ((date.getUTCFullYear() - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate();
  return { time, day };
}

function u16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function u32(view, offset, value) {
  view.setUint32(offset, value, true);
}

/**
 * @param {{ name: string, text: string }[]} files
 * @returns {Uint8Array}
 */
export function zipStore(files) {
  const stamp = dosStamp(new Date(Date.UTC(2026, 11, 9, 12, 0, 0)));
  const encoded = files.map((file) => {
    const name = new TextEncoder().encode(file.name);
    const data = new TextEncoder().encode(file.text);
    return { name, data, crc: crc32(data) };
  });

  let size = 22;
  for (const file of encoded) {
    size += 30 + file.name.length + file.data.length;
    size += 46 + file.name.length;
  }

  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let offset = 0;
  const locals = [];

  for (const file of encoded) {
    locals.push(offset);
    u32(view, offset, 0x04034b50);
    u16(view, offset + 4, 20);
    u16(view, offset + 6, 0x0800);
    u16(view, offset + 8, 0);
    u16(view, offset + 10, stamp.time);
    u16(view, offset + 12, stamp.day);
    u32(view, offset + 14, file.crc);
    u32(view, offset + 18, file.data.length);
    u32(view, offset + 22, file.data.length);
    u16(view, offset + 26, file.name.length);
    u16(view, offset + 28, 0);
    out.set(file.name, offset + 30);
    out.set(file.data, offset + 30 + file.name.length);
    offset += 30 + file.name.length + file.data.length;
  }

  const centralStart = offset;
  encoded.forEach((file, index) => {
    u32(view, offset, 0x02014b50);
    u16(view, offset + 4, 20);
    u16(view, offset + 6, 20);
    u16(view, offset + 8, 0x0800);
    u16(view, offset + 10, 0);
    u16(view, offset + 12, stamp.time);
    u16(view, offset + 14, stamp.day);
    u32(view, offset + 16, file.crc);
    u32(view, offset + 20, file.data.length);
    u32(view, offset + 24, file.data.length);
    u16(view, offset + 28, file.name.length);
    u16(view, offset + 30, 0);
    u16(view, offset + 32, 0);
    u16(view, offset + 34, 0);
    u16(view, offset + 36, 0);
    u32(view, offset + 38, 0);
    u32(view, offset + 42, locals[index]);
    out.set(file.name, offset + 46);
    offset += 46 + file.name.length;
  });

  const centralSize = offset - centralStart;
  u32(view, offset, 0x06054b50);
  u16(view, offset + 4, 0);
  u16(view, offset + 6, 0);
  u16(view, offset + 8, encoded.length);
  u16(view, offset + 10, encoded.length);
  u32(view, offset + 12, centralSize);
  u32(view, offset + 16, centralStart);
  u16(view, offset + 20, 0);
  return out;
}

import { crc32, deflateRawSync } from "node:zlib";
import { S } from "./texts/index.js";

/**
 * A ZIP archive written with what Node brings, so that no dependency is added. It holds what
 * ainalyxr stored about a project, a few hundred kilobytes; ZIP64 is not needed and is refused
 * instead of writing a broken archive. Names are UTF-8 (flag bit 11), every entry is deflated
 * unless that makes it larger.
 */
export interface ZipEntry { readonly name: string; readonly data: Buffer; readonly modified: Date }

const LIMIT = 0xffff_ffff;

function dosTime(date: Date): { time: number; day: number } {
  const year = Math.min(Math.max(date.getFullYear(), 1980), 2107);
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

export function zip(entries: readonly ZipEntry[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  const names = new Set<string>();
  for (const entry of entries) {
    if (entry.name === "" || entry.name.startsWith("/") || entry.name.split("/").includes("..") || names.has(entry.name)) {
      throw new Error(S().zip.badName(entry.name));
    }
    names.add(entry.name);
    const name = Buffer.from(entry.name, "utf8");
    const packed = deflateRawSync(entry.data);
    const deflate = packed.length < entry.data.length;
    const body = deflate ? packed : entry.data;
    if (entry.data.length >= LIMIT || offset + body.length >= LIMIT) throw new Error(S().zip.tooLarge);
    const crc = crc32(entry.data);
    const { time, day } = dosTime(entry.modified);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(deflate ? 8 : 0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);

    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4); // made by
    head.writeUInt16LE(20, 6); // needed
    head.writeUInt16LE(0x0800, 8);
    head.writeUInt16LE(deflate ? 8 : 0, 10);
    head.writeUInt16LE(time, 12);
    head.writeUInt16LE(day, 14);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(body.length, 20);
    head.writeUInt32LE(entry.data.length, 24);
    head.writeUInt16LE(name.length, 28);
    head.writeUInt32LE(offset, 42);

    parts.push(local, name, body);
    central.push(head, name);
    offset += local.length + name.length + body.length;
  }
  const directory = Buffer.concat(central);
  if (entries.length >= 0xffff || offset + directory.length >= LIMIT) throw new Error(S().zip.tooLarge);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

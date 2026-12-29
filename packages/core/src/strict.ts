/**
 * Reading a file of ainalyxr's own in a fixed form: whole or not at all. Anything unknown
 * throws `Unreadable` with the place, and the caller turns that into the reason the file is
 * refused. Nothing is repaired or skipped here.
 */
import { T } from "./i18n.js";

export class Unreadable extends Error {}
export type Raw = Record<string, unknown>;

export const short = (value: string, max = 60) => (value.length > max ? value.slice(0, max - 1) + "…" : value);

export function object(value: unknown, where: string, allowed: readonly string[]): Raw {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Unreadable(T().misc.strict.object(where));
  for (const key of Object.keys(value)) if (!allowed.includes(key)) throw new Unreadable(T().misc.strict.unknownKey(where, short(key), allowed.join(", ")));
  return value as Raw;
}

export function text(value: unknown, where: string, max: number): string {
  if (typeof value !== "string" || value.trim() === "") throw new Unreadable(T().misc.strict.text(where));
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Unreadable(T().misc.strict.tooLong(where, max));
  return clean;
}

export function array(value: unknown, where: string, max: number): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Unreadable(T().misc.strict.list(where));
  if (value.length > max) throw new Unreadable(T().misc.strict.tooMany(where, max));
  return value;
}

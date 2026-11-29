/**
 * Durable VIP Persistence & Identity Normalization Helpers
 *
 * Bridges volatile in-memory VIP stores (`vip-store.ts` and `vip-member-store.ts`)
 * with PostgreSQL (`site_settings` JSONB key/value storage) so multi-instance
 * Vercel serverless lambdas and cold starts preserve all VIP Vault items,
 * member grants, cryptographic locks, bonus extensions, and phone updates.
 *
 * Gracefully degrades to in-memory only when DATABASE_URL is absent or unreachable
 * (e.g., offline Vitest suites or static build steps).
 */
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

export const VIP_VAULT_SETTINGS_KEY = "vip_vault_roster_v1";
export const VIP_MEMBERS_SETTINGS_KEY = "vip_members_registry_v1";

/**
 * Normalizes Nepali and international phone numbers to comparable digits.
 * Strips whitespace, formatting, leading `+`, leading `977` country code,
 * and leading trunk `0` when longer than 10 digits.
 */
export function normalizePhoneDigits(phone: string | null | undefined): string {
  if (!phone) return "";
  let digits = String(phone).replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("00977") && digits.length >= 12) {
    digits = digits.slice(5);
  } else if (digits.startsWith("977") && digits.length >= 12) {
    digits = digits.slice(3);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

/**
 * Strict phone equality check safe against empty strings and partial substrings.
 * Requires at least 7 digits on both inputs before comparing normalized numbers.
 */
export function phonesMatchStrict(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  const normA = normalizePhoneDigits(a);
  const normB = normalizePhoneDigits(b);
  if (normA.length < 7 || normB.length < 7) {
    return false;
  }
  if (normA === normB) return true;
  if (normA.length >= 10 && normB.length >= 10) {
    return normA.slice(-10) === normB.slice(-10);
  }
  return false;
}

export async function readSiteSettingJson<T>(key: string): Promise<T | null> {
  try {
    const db = getDb();
    if (!db) return null;

    const rows = await db
      .select({ value: schema.siteSettings.value })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, key))
      .limit(1);

    if (!rows.length || rows[0]?.value === undefined || rows[0]?.value === null) {
      return null;
    }
    return rows[0].value as T;
  } catch (err) {
    console.warn(`[vip-persistence] Failed to read ${key} from Postgres:`, err);
    return null;
  }
}

export async function writeSiteSettingJson<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = getDb();
    if (!db) return false;

    await db
      .insert(schema.siteSettings)
      .values({
        key,
        value: value as unknown,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.siteSettings.key,
        set: {
          value: value as unknown,
          updatedAt: new Date(),
        },
      });
    return true;
  } catch (err) {
    console.warn(`[vip-persistence] Failed to write ${key} to Postgres:`, err);
    return false;
  }
}

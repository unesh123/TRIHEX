import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getVipMemberByPhone,
  grantVipAccess,
  updateMemberPhoneByEmail,
  toggleVipLock,
  deleteVipMember,
} from "@/lib/vip/vip-member-store";
import { phonesMatchStrict, normalizePhoneDigits } from "@/lib/vip/vip-persistence";
import { filterVaultEntries } from "@/lib/vault/vault-filters";
import { getAllVaultEntries } from "@/lib/vault/vault-aggregator";
import { GET as vipAdminGet, POST as vipAdminPost } from "@/app/api/admin/vip/route";

vi.mock("@/lib/auth/admin-gate", () => ({
  checkAdminSession: vi.fn().mockResolvedValue({
    ok: false,
    reason: "unauthorized",
    session: {
      authenticated: false,
      userId: null,
      email: null,
      role: "CUSTOMER",
      bypass: false,
    },
  }),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

describe("VIP Hardening, Security & Vault Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects empty or short phone substrings instead of matching founder", async () => {
    expect(await getVipMemberByPhone("")).toBeNull();
    expect(await getVipMemberByPhone("97")).toBeNull();
    expect(await getVipMemberByPhone("   ")).toBeNull();

    expect(normalizePhoneDigits("+977-9702910130")).toBe("9702910130");
    expect(phonesMatchStrict("+977-9702910130", "9702910130")).toBe(true);
    expect(phonesMatchStrict("9702910130", "97")).toBe(false);

    const exactFounder = await getVipMemberByPhone("+977 9702910130");
    expect(exactFounder?.id).toBe("vip-founder-trix");
  });

  it("never promotes standard customers to pending VIP on phone updates", async () => {
    const email = "normal.shopper.hardening@example.com";
    const updated = await updateMemberPhoneByEmail({
      email,
      phone: "9811112233",
      name: "Normal Shopper",
      addSpentNpr: 699,
    });

    expect(updated.email).toBe(email);
    expect(updated.phone).toBe("9811112233");
    expect(updated.status).toBe("NONE");
    expect(updated.tier).toBe("NORMAL");
    expect(updated.vipTag).toBe("NORMAL");
    expect(updated.totalSpentNpr).toBeGreaterThanOrEqual(699);

    await deleteVipMember(updated.id);
  });

  it("preserves active VIP clearance when customer updates phone or buys store items", async () => {
    const email = "active.vip.preserve@example.com";
    const granted = await grantVipAccess({
      email,
      phone: "9822223344",
      name: "Active VIP",
      tier: "6_MONTHS",
      expiresDays: 180,
    });
    expect(granted.status).toBe("ACTIVE");

    const afterStoreUpdate = await updateMemberPhoneByEmail({
      email,
      phone: "9822229999",
      addSpentNpr: 1200,
    });
    expect(afterStoreUpdate.status).toBe("ACTIVE");
    expect(afterStoreUpdate.tier).toBe("6_MONTHS");
    expect(afterStoreUpdate.phone).toBe("9822229999");

    const locked = await toggleVipLock(granted.id, true, "Audit test");
    expect(locked?.isLocked).toBe(true);
    expect(locked?.status).toBe("SUSPENDED");

    await deleteVipMember(granted.id);
  });

  it("blocks unauthenticated GET and POST requests on /api/admin/vip", async () => {
    const getRes = await vipAdminGet();
    expect(getRes.status).toBe(401);

    const postRes = await vipAdminPost(
      new Request("http://localhost/api/admin/vip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD", item: { title: "Hack" } }),
      })
    );
    expect(postRes.status).toBe(401);
  });

  it("routes research records to research pages and supports interactive-tools filter", () => {
    const entries = getAllVaultEntries();
    const research = entries.filter((e) => e.entityType === "RESEARCH");
    expect(research.length).toBeGreaterThan(0);
    for (const item of research) {
      expect(item.destinationUrl.startsWith("/vault/research/")).toBe(true);
    }

    const paidBundles = entries.filter((e) => e.entityType === "PRODUCT");
    expect(paidBundles.length).toBeGreaterThan(0);
    for (const bundle of paidBundles) {
      expect(bundle.destinationUrl.startsWith("/products/")).toBe(true);
    }

    const interactiveFiltered = filterVaultEntries(entries, {
      tab: "interactive-tools",
      priceMode: "ALL",
      verifiedOnly: false,
      query: "",
    });
    expect(Array.isArray(interactiveFiltered)).toBe(true);
  });
});

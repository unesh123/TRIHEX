import type { Metadata } from "next";
import { StorefrontPageShell } from "@/components/storefront/page-shell";
import { UnifiedVaultHub } from "@/components/vault/unified-vault-hub";
import { getAllVaultEntries } from "@/lib/vault/vault-aggregator";
import type { VaultTabId } from "@/lib/vault/vault-types";
import { TrixVipVaultShowcase } from "@/components/vault/trix-vip-vault-showcase";

export const metadata: Metadata = {
  title: "TRIHEX VAULT — Premium Resources, Verified Deals, Developer Perks & Research",
  description:
    "Flagship intelligence & discovery hub for Nepal: Premium software bundles, verified vendor deals, free cloud credits, prompt engineering toolkits, and public records.",
  openGraph: {
    title: "TRIHEX VAULT — Premium Resources • Verified Deals • Developer Perks",
    description:
      "One destination for premium tools, verified software deals, free developer perks, and evidence-backed research.",
    url: "https://trihexdigital.shop/vault",
  },
  alternates: {
    canonical: "https://trihexdigital.shop/vault",
  },
};

export const revalidate = 60;

const ALLOWED_VAULT_TABS = new Set<VaultTabId>([
  "all",
  "featured",
  "premium",
  "deals",
  "free",
  "prompts",
  "developer",
  "guides",
  "research",
  "interactive-tools",
]);

interface VaultPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

export default async function VaultPage({ searchParams }: VaultPageProps) {
  const resolved = searchParams ? await searchParams : {};
  const requestedTab = resolved?.tab as VaultTabId | undefined;
  const initialTab: VaultTabId =
    requestedTab && ALLOWED_VAULT_TABS.has(requestedTab) ? requestedTab : "all";
  const entries = getAllVaultEntries();

  return (
    <StorefrontPageShell
      title="TRIHEX VAULT"
      description="Nepal's unified intelligence & discovery center: Verified vendor software deals, VIP toolkits, free developer credits, AI prompt packs, and public records."
    >
      <div className="space-y-12">
        <TrixVipVaultShowcase />
        <UnifiedVaultHub initialEntries={entries} defaultTab={initialTab} />
      </div>
    </StorefrontPageShell>
  );
}

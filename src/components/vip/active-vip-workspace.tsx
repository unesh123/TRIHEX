"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Layers,
  ShieldCheck,
  Sparkles,
  Calendar,
  KeyRound,
  ArrowUpRight,
  Gift,
  Settings,
} from "lucide-react";
import { FluxDirectoryVault } from "./flux-directory-vault";
import { TrixVipVaultClient } from "./trix-vip-vault-client";
import type { VipVaultItem } from "@/lib/vip/vip-store";

export interface ActiveVipMemberSummary {
  name: string;
  email: string;
  tier: string;
  vipTag: string;
  isLifetime: boolean;
  expiresAt: string | null;
  bonusDays?: number;
  bonusPerks?: string[];
  verificationToken?: string;
}

interface ActiveVipWorkspaceProps {
  member: ActiveVipMemberSummary | null;
  vaultItems: VipVaultItem[];
  isOwner: boolean;
  initialView?: "directory" | "blueprints";
}

export function ActiveVipWorkspace({
  member,
  vaultItems,
  isOwner,
  initialView = "directory",
}: ActiveVipWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"directory" | "blueprints">(initialView);

  const tierLabel = isOwner
    ? "FOUNDER & OWNER OVERRIDE"
    : member?.isLifetime
    ? "LIFETIME VIP CLEARANCE"
    : member?.tier === "6_MONTHS"
    ? "PRO OPERATOR (6 MONTHS)"
    : member?.tier === "1_MONTH"
    ? "VIP ELITE (1 MONTH)"
    : "VERIFIED VIP PASS";

  const expiryDisplay =
    isOwner || member?.isLifetime
      ? "Lifetime Access"
      : member?.expiresAt
      ? `Valid until ${new Date(member.expiresAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}`
      : "Active Clearance";

  return (
    <div className="min-h-screen bg-[#020604] text-white">
      {/* Executive VIP Clearance Control Bar */}
      <div className="border-b border-emerald-500/20 bg-gradient-to-r from-[#04140d] via-[#071f14] to-[#04140d] px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-bold uppercase tracking-wider text-emerald-300">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              {tierLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" />
              {expiryDisplay}
            </span>
            {member?.verificationToken && (
              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[11px] text-slate-400 md:inline-flex">
                <KeyRound className="h-3 w-3 text-amber-400" />
                {member.verificationToken}
              </span>
            )}
            {typeof member?.bonusDays === "number" && member.bonusDays > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-200">
                <Gift className="h-3 w-3" />+{member.bonusDays} Bonus Days
              </span>
            )}
            {member?.bonusPerks && member.bonusPerks.length > 0 && (
              <span className="hidden items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-emerald-200 xl:inline-flex">
                <ShieldCheck className="h-3 w-3" />
                {member.bonusPerks.slice(0, 2).join(" • ")}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switcher between Flux 564+ Directory and Admin Board 3 VIP Blueprints */}
            <div className="inline-flex rounded-xl border border-white/15 bg-black/50 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("directory")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === "directory"
                    ? "bg-emerald-500 text-black shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Flux Intel Directory
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("blueprints")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === "blueprints"
                    ? "bg-amber-400 text-black shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Launched by Trix ({vaultItems.length})
              </button>
            </div>

            {isOwner && (
              <Link
                href="/admin/vip?tab=vault"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
              >
                <Settings className="h-3.5 w-3.5" />
                Admin Control
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Active VIP Content */}
      {activeTab === "directory" ? (
        <FluxDirectoryVault />
      ) : (
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-amber-500/10 via-emerald-500/5 to-transparent p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                Admin-Curated VIP Vault Blueprints
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
                Launched by Trix — Private Operator Releases ({vaultItems.length})
              </h2>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Live releases pushed directly from the TRIHEX VIP Control Center, alongside 564+ directory tools in the adjacent tab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("directory")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              Browse Flux Directory
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <TrixVipVaultClient initialItems={vaultItems} />
        </div>
      )}
    </div>
  );
}

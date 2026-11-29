"use client";

import { useState } from "react";
import { CheckCircle2, Copy, ShieldCheck, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { CustomerOrderSummary } from "@/lib/account/account-orders";

interface AccountWarrantyClientProps {
  user: { email: string; fullName: string } | null;
  orders: CustomerOrderSummary[];
  isVipActive: boolean;
}

const ISSUE_TYPES = [
  "Access Recovery / Session Reset Needed",
  "Plan Downgraded / Slot Disconnected",
  "Redemption Link Expired or Invalid",
  "Billing Verification / Activation Delay",
] as const;

function buildSafeClaimWhatsAppHref(message: string): {
  href: string;
  sanitized: boolean;
} {
  try {
    return { href: buildWhatsAppUrl(message), sanitized: false };
  } catch {
    return {
      href: buildWhatsAppUrl(
        "Hello TRIHEX Support, I need assistance with a warranty replacement claim."
      ),
      sanitized: true,
    };
  }
}

export function AccountWarrantyClient({
  user,
  orders,
  isVipActive,
}: AccountWarrantyClientProps) {
  const [selectedOrder, setSelectedOrder] = useState<string>(
    orders[0]?.orderNumber || ""
  );
  const [manualOrderNumber, setManualOrderNumber] = useState("");
  const [issueType, setIssueType] = useState<string>(ISSUE_TYPES[0]);
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);

  const effectiveOrder = manualOrderNumber.trim() || selectedOrder || "UNSPECIFIED";
  const claimMessage = [
    "TRIHEX DIGITAL WARRANTY CLAIM",
    `Order #: ${effectiveOrder}`,
    `Customer: ${user?.fullName || "Guest Customer"}${
      user?.email ? ` (${user.email})` : ""
    }`,
    `VIP Status: ${isVipActive ? "ACTIVE PRIORITY VIP" : "Standard Coverage"}`,
    `Issue: ${issueType}`,
    notes.trim() ? `Details: ${notes.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const { href: whatsappHref, sanitized } = buildSafeClaimWhatsAppHref(claimMessage);

  function handleCopy() {
    navigator.clipboard.writeText(claimMessage);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      {/* Policy Pillars */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface-raised/60 p-4">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <h3 className="mt-2 text-sm font-semibold text-text">
            Full Plan Replacement Guarantee
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            All &ldquo;Full Warranty&rdquo; subscriptions cover free instant replacement if access drops within your valid subscription window.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-raised/60 p-4">
          <Clock3Icon className="h-5 w-5 text-primary" />
          <h3 className="mt-2 text-sm font-semibold text-text">
            Same-Day Nepal Triage
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Replacements are processed directly via WhatsApp by Trix Operations (9 AM – 10 PM NPT), prioritized for active VIP passes.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-raised/60 p-4">
          <Wrench className="h-5 w-5 text-amber-500" />
          <h3 className="mt-2 text-sm font-semibold text-text">
            Zero-Loss Upgrade Protection
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Keep your original workspace history whenever email-activation upgrades are applied, or get migrated cleanly to a fresh slot.
          </p>
        </div>
      </div>

      {/* Warranty Claim Builder */}
      <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text">
              Warranty Replacement &amp; Recovery Desk
            </h2>
            <p className="text-xs text-text-muted">
              Select a synced order or enter your order number to generate a verified claim payload.
            </p>
          </div>
          {isVipActive && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">
              Priority VIP Replacement SLA
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {orders.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Your Synced Orders
              </label>
              <select
                value={selectedOrder}
                onChange={(e) => {
                  setSelectedOrder(e.target.value);
                  setManualOrderNumber("");
                }}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
              >
                {orders.map((ord) => (
                  <option key={ord.orderNumber} value={ord.orderNumber}>
                    #{ord.orderNumber} — {ord.items[0]?.productName || ord.status}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">
              Or Enter Order # Manually
            </label>
            <input
              type="text"
              value={manualOrderNumber}
              onChange={(e) => setManualOrderNumber(e.target.value)}
              placeholder="e.g. THX-2026-8412"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-text-muted mb-1.5">
              Issue Category
            </label>
            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-text-muted mb-1.5">
              Additional Context (Optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share the activation email or screenshot description so we resolve it immediately..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button href={whatsappHref} external>
            Submit Claim via WhatsApp
          </Button>
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? (
              <>
                <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-500" />
                Copied Claim Summary
              </>
            ) : (
              <>
                <Copy className="mr-1.5 h-4 w-4" />
                Copy Claim Payload
              </>
            )}
          </Button>
          <Button href="/warranty-policy" variant="outline">
            Read Full Warranty Policy
          </Button>
        </div>
        {sanitized && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            For security, avoid typing passwords or raw credentials into the notes field; WhatsApp link uses a safe summary until edited.
          </p>
        )}
      </div>
    </div>
  );
}

function Clock3Icon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Crown, Headphones, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { CustomerOrderSummary } from "@/lib/account/account-orders";

interface AccountSupportClientProps {
  user: { email: string; fullName: string } | null;
  orders: CustomerOrderSummary[];
  isVipActive: boolean;
  vipTier?: string | null;
}

const TOPICS = [
  "Instant Activation / Plan Delivery",
  "Manual Payment Verification",
  "VIP Vault Access & Pass Support",
  "Subscription Replacement / Warranty",
  "Custom Team or Agency Quote",
] as const;

function buildSafeTicketWhatsAppHref(ticket: string): {
  href: string;
  sanitized: boolean;
} {
  try {
    return { href: buildWhatsAppUrl(ticket), sanitized: false };
  } catch {
    return {
      href: buildWhatsAppUrl(
        "Hello TRIHEX Support, I need assistance with my order or subscription."
      ),
      sanitized: true,
    };
  }
}

export function AccountSupportClient({
  user,
  orders,
  isVipActive,
  vipTier,
}: AccountSupportClientProps) {
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [selectedOrder, setSelectedOrder] = useState<string>(
    orders[0]?.orderNumber || ""
  );
  const [customOrder, setCustomOrder] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const effectiveOrder = customOrder.trim() || selectedOrder || "General Inquiry";

  const fullTicket = [
    `TRIHEX SUPPORT TICKET (${isVipActive ? "VIP PRIORITY" : "STANDARD"})`,
    `Topic: ${topic}`,
    `Order Reference: ${effectiveOrder}`,
    `Customer: ${user?.fullName || "Guest"}${user?.email ? ` (${user.email})` : ""}`,
    vipTier && isVipActive ? `VIP Clearance: ${vipTier}` : null,
    message.trim() ? `Message: ${message.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const { href: whatsappHref, sanitized } = buildSafeTicketWhatsAppHref(fullTicket);

  function handleCopy() {
    navigator.clipboard.writeText(fullTicket);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-raised/60 p-5">
        <div className="flex items-center gap-3">
          {isVipActive ? (
            <Crown className="h-6 w-6 text-amber-500" />
          ) : (
            <Headphones className="h-6 w-6 text-primary" />
          )}
          <div>
            <h2 className="text-base font-semibold text-text">
              {isVipActive
                ? "VIP Priority Concierge Desk"
                : "TRIHEX Direct Customer Support"}
            </h2>
            <p className="text-xs text-text-muted">
              Daily operations window: 9:00 AM – 10:00 PM NPT (Kathmandu).
            </p>
          </div>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-bold ${
            isVipActive
              ? "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {isVipActive ? "PRIORITY SLA" : "LIVE ONLINE"}
        </span>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-4">
        <h3 className="text-base font-semibold text-text">
          Create Structured Support Request
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">
              Support Topic
            </label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {orders.length > 0 ? (
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Link Recent Order
              </label>
              <select
                value={selectedOrder}
                onChange={(e) => {
                  setSelectedOrder(e.target.value);
                  setCustomOrder("");
                }}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
              >
                <option value="">General Inquiry (No Order)</option>
                {orders.map((ord) => (
                  <option key={ord.orderNumber} value={ord.orderNumber}>
                    #{ord.orderNumber} ({ord.status})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Order Number (Optional)
              </label>
              <input
                type="text"
                value={customOrder}
                onChange={(e) => setCustomOrder(e.target.value)}
                placeholder="THX-2026-XXXX"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-text-muted mb-1.5">
              How can we help?
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your activation request, eSewa/bank reference, or tool inquiry..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button href={whatsappHref} external>
            <MessageCircle className="mr-2 h-4 w-4" />
            Open in WhatsApp Concierge
          </Button>
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? (
              <>
                <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-500" />
                Copied Ticket
              </>
            ) : (
              <>
                <Copy className="mr-1.5 h-4 w-4" />
                Copy Ticket Details
              </>
            )}
          </Button>
          <Button href="/track-order" variant="outline">
            Track Order Status
          </Button>
        </div>
        {sanitized && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            For security, avoid typing passwords or raw credentials into your message; WhatsApp link falls back to a clean summary.
          </p>
        )}
      </div>
    </div>
  );
}

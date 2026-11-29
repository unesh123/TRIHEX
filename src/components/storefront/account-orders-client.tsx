"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, ExternalLink, Package, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNpr } from "@/lib/money";
import {
  readGuestOrders,
  type GuestOrderRecord,
} from "@/lib/storefront/guest-orders";
import type { CustomerOrderSummary } from "@/lib/account/account-orders";

interface AccountOrdersClientProps {
  serverOrders: CustomerOrderSummary[];
  userEmail?: string | null;
}

type UnifiedOrderCard = {
  orderNumber: string;
  source: "ACCOUNT" | "DEVICE";
  status: string;
  paymentStatus: string;
  totalNprMinor: number;
  paymentMethod: string;
  placedAt: string;
  customerEmail?: string;
  itemsSummary: string;
  items?: CustomerOrderSummary["items"];
  isVipOrder?: boolean;
};

function statusBadgeClasses(status: string, paymentStatus: string): string {
  const s = `${status} ${paymentStatus}`.toUpperCase();
  if (s.includes("CANCEL") || s.includes("REJECT") || s.includes("FAIL")) {
    return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  }
  if (s.includes("FULFILLED") || s.includes("COMPLETED") || s.includes("PAID") || s.includes("VERIFIED")) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
}

export function AccountOrdersClient({
  serverOrders,
  userEmail,
}: AccountOrdersClientProps) {
  const [guestOrders, setGuestOrders] = useState<GuestOrderRecord[]>([]);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "PENDING">("ALL");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setGuestOrders(readGuestOrders());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const orders = useMemo<UnifiedOrderCard[]>(() => {
    const byNumber = new Map<string, UnifiedOrderCard>();

    for (const s of serverOrders) {
      const summary =
        s.items.length > 0
          ? s.items.map((i) => `${i.productName} (${i.variantName}) × ${i.quantity}`).join(", ")
          : `Order #${s.orderNumber}`;
      byNumber.set(s.orderNumber.toUpperCase(), {
        orderNumber: s.orderNumber,
        source: "ACCOUNT",
        status: s.status,
        paymentStatus: s.paymentStatus,
        totalNprMinor: s.totalNprMinor,
        paymentMethod: s.paymentMethod,
        placedAt: s.placedAt,
        customerEmail: s.customerEmail,
        itemsSummary: summary,
        items: s.items,
        isVipOrder: s.isVipOrder,
      });
    }

    for (const g of guestOrders) {
      const key = g.orderNumber.toUpperCase();
      if (byNumber.has(key)) continue;
      byNumber.set(key, {
        orderNumber: g.orderNumber,
        source: "DEVICE",
        status: g.orderStatus,
        paymentStatus: g.paymentStatus,
        totalNprMinor: g.totalNprMinor,
        paymentMethod: g.paymentMethod,
        placedAt: g.placedAt,
        itemsSummary: g.itemsSummary || `Order #${g.orderNumber}`,
      });
    }

    return Array.from(byNumber.values()).sort(
      (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
    );
  }, [serverOrders, guestOrders]);

  const filteredOrders = useMemo(() => {
    if (filter === "ALL") return orders;
    return orders.filter((o) => {
      const combined = `${o.status} ${o.paymentStatus}`.toUpperCase();
      const isDone =
        combined.includes("PAID") ||
        combined.includes("VERIFIED") ||
        combined.includes("FULFILLED") ||
        combined.includes("COMPLETED");
      return filter === "ACTIVE" ? isDone : !isDone;
    });
  }, [orders, filter]);

  return (
    <div className="space-y-5">
      {/* Filter Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "ACTIVE", "PENDING"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-surface text-text-muted hover:text-text"
              }`}
            >
              {tab === "ALL"
                ? `All (${orders.length})`
                : tab === "ACTIVE"
                ? "Verified & Fulfilled"
                : "Pending Verification"}
            </button>
          ))}
        </div>
        <Button href="/track-order" size="sm" variant="outline">
          Live Status Tracker
        </Button>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised/60 p-8 text-center">
          <Package className="mx-auto h-8 w-8 text-text-muted" />
          <p className="mt-3 text-sm font-medium text-text">
            {orders.length === 0
              ? userEmail
                ? `No orders found yet for ${userEmail}.`
                : "No orders found on this browser yet."
              : "No orders match this status filter."}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Completed purchases and VIP passes appear automatically here, or you can track any order number by phone/email.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button href="/products">Browse Products</Button>
            <Button href="/track-order" variant="outline">
              Track by Order #
            </Button>
          </div>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredOrders.map((o) => {
            const trackQuery = new URLSearchParams({
              order: o.orderNumber,
              ...(o.customerEmail || userEmail
                ? { contact: o.customerEmail || userEmail || "" }
                : {}),
            }).toString();
            const isFailed =
              o.status.toUpperCase().includes("CANCEL") ||
              o.paymentStatus.toUpperCase().includes("REJECT");
            const isVerified =
              o.paymentStatus.toUpperCase().includes("PAID") ||
              o.paymentStatus.toUpperCase().includes("VERIFIED") ||
              o.status.toUpperCase().includes("FULFILLED");

            return (
              <li
                key={o.orderNumber}
                className="rounded-xl border border-border bg-surface-raised/60 p-5 shadow-xs transition hover:border-primary/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-text">
                        #{o.orderNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClasses(
                          o.status,
                          o.paymentStatus
                        )}`}
                      >
                        {isFailed ? (
                          <XCircle className="h-3 w-3" />
                        ) : isVerified ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock3 className="h-3 w-3" />
                        )}
                        {o.status} • {o.paymentStatus}
                      </span>
                      {o.isVipOrder && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                          VIP Membership
                        </span>
                      )}
                      <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-mono uppercase text-text-muted">
                        {o.source === "ACCOUNT" ? "Cloud Synced" : "Saved on Device"}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-text">{o.itemsSummary}</p>

                    {o.items && o.items.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {o.items.map((item, idx) =>
                          item.warrantyLabel ? (
                            <span
                              key={`${o.orderNumber}-w-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-700 dark:text-emerald-300"
                            >
                              <ShieldCheck className="h-3 w-3" />
                              {item.warrantyLabel}
                            </span>
                          ) : null
                        )}
                      </div>
                    )}

                    <p className="mt-2 text-xs text-text-muted">
                      Placed {new Date(o.placedAt).toLocaleString()} •{" "}
                      <span className="font-semibold text-text">
                        {formatNpr(o.totalNprMinor)}
                      </span>{" "}
                      • {o.paymentMethod.replace(/_/g, " ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.source === "ACCOUNT" && (
                      <Button
                        href={`/account/orders/${encodeURIComponent(o.orderNumber)}`}
                        size="sm"
                      >
                        Receipt &amp; Details
                      </Button>
                    )}
                    <Button href={`/track-order?${trackQuery}`} size="sm" variant="outline">
                      Live Track
                      <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

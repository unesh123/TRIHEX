"use client";

import { useState } from "react";
import { CheckCircle2, Download, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUEST_ORDERS_KEY, readGuestOrders } from "@/lib/storefront/guest-orders";
import type { CustomerOrderSummary } from "@/lib/account/account-orders";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface AccountPrivacyClientProps {
  user: {
    email: string;
    fullName: string;
    userId: string;
  } | null;
  vipSummary: {
    status: string;
    tier: string;
    phone: string;
  } | null;
  serverOrders: CustomerOrderSummary[];
}

export function AccountPrivacyClient({
  user,
  vipSummary,
  serverOrders,
}: AccountPrivacyClientProps) {
  const [notice, setNotice] = useState<string | null>(null);

  function handleExportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      service: "TRIHEX DIGITAL",
      googleAccount: user
        ? {
            userId: user.userId,
            fullName: user.fullName,
            email: user.email,
          }
        : null,
      vipRecord: vipSummary,
      serverOrders,
      localDeviceData: {
        guestOrders: readGuestOrders(),
        savedPreferences:
          typeof window !== "undefined"
            ? localStorage.getItem("trihex_user_preferences_v1")
            : null,
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trihex-data-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Your complete account and order export JSON has been downloaded.");
  }

  function handleClearLocalBrowserData() {
    try {
      localStorage.removeItem(GUEST_ORDERS_KEY);
      localStorage.removeItem("trihex_user_preferences_v1");
      setNotice(
        "Cleared local browser order cache and saved notification preferences from this device."
      );
    } catch {
      setNotice("Could not clear browser storage.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-text">
          Stored Profile &amp; Order Data
        </h2>
        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div className="rounded-lg border border-border bg-surface/60 p-4">
            <p className="text-xs uppercase text-text-muted">Identity</p>
            <p className="mt-1 font-medium text-text break-all">
              {user ? user.email : "Guest Session (Not signed in)"}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface/60 p-4">
            <p className="text-xs uppercase text-text-muted">Synced Orders</p>
            <p className="mt-1 font-medium text-text">
              {serverOrders.length} server order(s)
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface/60 p-4">
            <p className="text-xs uppercase text-text-muted">WhatsApp on File</p>
            <p className="mt-1 font-medium text-text">
              {vipSummary?.phone || "None stored"}
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          TRIHEX DIGITAL stores only your checkout contact info, Google OAuth name/email, signed session cookie (`trihex_user`), and payment verification receipts required for warranty fulfillment. We never store raw payment passwords or third-party bank credentials.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-3">
          <h3 className="text-base font-semibold text-text">
            Export Your Account Data
          </h3>
          <p className="text-xs text-text-muted">
            Download a portable JSON archive of your session profile, synced server orders, VIP status, and local device records.
          </p>
          <Button type="button" onClick={handleExportData}>
            <Download className="mr-2 h-4 w-4" />
            Download Data Export (.json)
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-3">
          <h3 className="text-base font-semibold text-text">
            Clear Local Device Cache
          </h3>
          <p className="text-xs text-text-muted">
            Remove locally cached guest orders and UI preferences saved inside this browser. Server receipts remain safe.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleClearLocalBrowserData}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Clear Browser Data
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
          <ShieldAlert className="h-5 w-5" />
          <h3 className="text-base font-semibold">
            Account Deletion or Record Purge
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          Because paid subscriptions carry active replacement warranties and statutory Nepal transaction logs, permanent server deletion is confirmed manually by the operations lead to avoid accidental loss of active plans.
        </p>
        <Button
          href={buildWhatsAppUrl(
            `Hello TRIHEX Privacy Desk, I am requesting verification to delete my customer account data (${user?.email || "Guest"}).`
          )}
          external
          variant="outline"
          size="sm"
        >
          Request Account Deletion via Support
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}

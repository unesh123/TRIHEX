import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { AccountShell } from "@/components/storefront/account-shell";
import { Button } from "@/components/ui/button";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { isOwnerEmail } from "@/lib/auth/owner";
import { getAuthorizedAccountOrderDetail } from "@/lib/account/account-orders";
import { formatNpr } from "@/lib/money";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

interface AccountOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AccountOrderDetailPage({
  params,
}: AccountOrderDetailPageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const user = await getCurrentStorefrontUser();
  const isOwner = user?.email ? isOwnerEmail(user.email) : false;

  const lookup = await getAuthorizedAccountOrderDetail(
    decodedId,
    user?.email,
    isOwner
  );

  if (!lookup.authorized || !lookup.order) {
    return (
      <AccountShell
        title={`Order ${decodedId}`}
        description="Verify order ownership to view receipt and fulfillment details."
        user={user}
        activeHref="/account/orders"
      >
        <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-4">
          <p className="text-sm text-text-muted">
            {user
              ? lookup.found
                ? `This order belongs to a different customer email than ${user.email}. Use the live order tracker with the checkout email or WhatsApp phone number to verify ownership.`
                : `No server record matching #${decodedId} was found under ${user.email}.`
              : "Sign in with Google or verify with your checkout email/WhatsApp number in Track Order to open this receipt."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href={`/track-order?order=${encodeURIComponent(decodedId)}`}>
              Verify in Track Order
            </Button>
            {!user && (
              <Button href="/account" variant="outline">
                Sign in with Google
              </Button>
            )}
            <Button href="/account/orders" variant="outline">
              Back to Orders
            </Button>
          </div>
        </div>
      </AccountShell>
    );
  }

  const order = lookup.order;
  const isPaid =
    order.paymentStatus.toUpperCase().includes("PAID") ||
    order.paymentStatus.toUpperCase().includes("VERIFIED") ||
    order.status.toUpperCase().includes("FULFILLED");

  const whatsappSupportUrl = buildWhatsAppUrl(
    `Hello TRIHEX Support, I need assistance with my order #${order.orderNumber} (${order.customerEmail}).`
  );

  return (
    <AccountShell
      title={`Order #${order.orderNumber}`}
      description="Official server-verified digital receipt and warranty summary."
      user={user}
      activeHref="/account/orders"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            All Orders
          </Link>

          <div className="flex flex-wrap gap-2">
            <Button
              href={`/track-order?order=${encodeURIComponent(order.orderNumber)}&contact=${encodeURIComponent(
                order.customerEmail
              )}`}
              size="sm"
              variant="outline"
            >
              Open Live Timeline
            </Button>
            <Button href={whatsappSupportUrl} external size="sm">
              WhatsApp Support
            </Button>
          </div>
        </div>

        {/* Receipt Card */}
        <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs uppercase text-text-muted">
                Order Reference
              </p>
              <h2 className="mt-1 font-mono text-xl font-bold text-text">
                #{order.orderNumber}
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                Placed {new Date(order.placedAt).toLocaleString()}
              </p>
            </div>

            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                  isPaid
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock3 className="h-3.5 w-3.5" />
                )}
                {order.status} • {order.paymentStatus}
              </span>
              <p className="mt-2 font-mono text-lg font-bold text-text">
                {formatNpr(order.totalNprMinor)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs font-medium uppercase text-text-muted">
                Customer
              </p>
              <p className="mt-1 font-medium text-text">{order.customerName}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-text-muted">
                Email
              </p>
              <p className="mt-1 text-text break-all">{order.customerEmail}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-text-muted">
                WhatsApp / Phone
              </p>
              <p className="mt-1 text-text">{order.customerPhone || "—"}</p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-text">Itemized Breakdown</h3>
            {order.items.length === 0 ? (
              <p className="mt-2 text-sm text-text-muted">
                Payment record synced — check Live Timeline for full status history.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-surface/50">
                {order.items.map((item, idx) => (
                  <li
                    key={`${item.sku}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-text">
                        {item.productName}
                      </p>
                      <p className="text-xs text-text-muted">
                        Plan: {item.variantName} • Qty {item.quantity} • SKU{" "}
                        <span className="font-mono">{item.sku}</span>
                      </p>
                      {item.warrantyLabel && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {item.warrantyLabel}
                        </p>
                      )}
                    </div>
                    <p className="font-mono font-semibold text-text">
                      {formatNpr(item.totalMinor)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {order.notes && (
            <div className="rounded-lg border border-border bg-surface/50 p-3 text-xs text-text-muted">
              <span className="font-semibold text-text">Notes: </span>
              {order.notes}
            </div>
          )}
        </div>
      </div>
    </AccountShell>
  );
}

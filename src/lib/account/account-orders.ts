import { eq, desc, inArray, ilike } from "drizzle-orm";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { getRepositories } from "@/lib/repositories";
import { getOrderByNumber } from "@/lib/checkout/order-store";
import { getAllVipOrders } from "@/lib/vip/vip-order-store";

export interface CustomerOrderLineSummary {
  productName: string;
  variantName: string;
  sku: string;
  quantity: number;
  totalMinor: number;
  warrantyLabel?: string | null;
  warrantyGuaranteeDays?: number | null;
}

export interface CustomerOrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  totalNprMinor: number;
  paymentMethod: string;
  placedAt: string;
  notes?: string | null;
  isVipOrder?: boolean;
  items: CustomerOrderLineSummary[];
}

export async function getCustomerServerOrders(
  email: string
): Promise<CustomerOrderSummary[]> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return [];

  const resultMap = new Map<string, CustomerOrderSummary>();

  // 1. Query PostgreSQL orders + itemized warranty snapshots when configured
  try {
    const db = getDb();
    if (db) {
      const dbOrders = await db
        .select()
        .from(schema.orders)
        .where(ilike(schema.orders.customerEmail, cleanEmail))
        .orderBy(desc(schema.orders.placedAt))
        .limit(50);

      if (dbOrders.length > 0) {
        const orderIds = dbOrders.map((o) => o.id);
        const itemRows = await db
          .select()
          .from(schema.orderItems)
          .where(inArray(schema.orderItems.orderId, orderIds));

        const itemsByOrderId = new Map<string, CustomerOrderLineSummary[]>();
        for (const row of itemRows) {
          const snap =
            row.warrantySnapshot && typeof row.warrantySnapshot === "object"
              ? (row.warrantySnapshot as {
                  label?: string;
                  guaranteeDays?: number;
                })
              : null;
          const list = itemsByOrderId.get(row.orderId) || [];
          list.push({
            productName: row.productName,
            variantName: row.variantName,
            sku: row.sku,
            quantity: row.quantity,
            totalMinor: row.totalMinor,
            warrantyLabel: snap?.label || null,
            warrantyGuaranteeDays:
              typeof snap?.guaranteeDays === "number" ? snap.guaranteeDays : null,
          });
          itemsByOrderId.set(row.orderId, list);
        }

        for (const ord of dbOrders) {
          resultMap.set(ord.humanReadableOrderNumber.toUpperCase(), {
            id: ord.id,
            orderNumber: ord.humanReadableOrderNumber,
            customerName: ord.customerName || "Customer",
            customerEmail: ord.customerEmail,
            customerPhone: ord.customerPhone || "",
            status: ord.orderStatus,
            paymentStatus: ord.paymentStatus,
            fulfillmentStatus: ord.fulfillmentStatus,
            totalNprMinor: ord.grandTotalMinor,
            paymentMethod: "MANUAL_PAYMENT",
            placedAt: ord.placedAt
              ? ord.placedAt.toISOString()
              : new Date().toISOString(),
            notes: ord.orderNotes,
            items: itemsByOrderId.get(ord.id) || [],
          });
        }
      }
    } else {
      // Fallback: repository recent orders (demo mode)
      const recent = await getRepositories().orders.listRecent(100);
      for (const ord of recent) {
        if (ord.customerEmail?.toLowerCase() !== cleanEmail) continue;
        resultMap.set(ord.orderNumber.toUpperCase(), {
          id: ord.id,
          orderNumber: ord.orderNumber,
          customerName: ord.customerName || "Customer",
          customerEmail: ord.customerEmail,
          customerPhone: ord.customerPhone || "",
          status: ord.status,
          paymentStatus: ord.paymentStatus,
          fulfillmentStatus: "PENDING",
          totalNprMinor: ord.totalNprMinor,
          paymentMethod: ord.paymentMethod,
          placedAt: ord.createdAt,
          notes: ord.notes || null,
          items: ord.lines.map((l) => ({
            productName: l.productName,
            variantName: l.variantName,
            sku: l.variantSku,
            quantity: l.quantity,
            totalMinor: l.lineTotalNprMinor,
            warrantyLabel: l.warrantyLabel || null,
            warrantyGuaranteeDays: l.warrantyGuaranteeDays ?? null,
          })),
        });
      }
    }
  } catch (err) {
    console.warn("[account-orders] DB query warning:", err);
  }

  // 2. Merge VIP orders for this email (covers VIP requests & memory fallbacks)
  try {
    const vipOrders = await getAllVipOrders();
    for (const v of vipOrders) {
      if (v.customerEmail?.toLowerCase() !== cleanEmail) continue;
      const key = v.orderNumber.toUpperCase();
      if (resultMap.has(key)) {
        const existing = resultMap.get(key)!;
        existing.isVipOrder = true;
        existing.paymentMethod = v.paymentMethod || existing.paymentMethod;
        continue;
      }
      resultMap.set(key, {
        id: v.id,
        orderNumber: v.orderNumber,
        customerName: v.customerName,
        customerEmail: v.customerEmail,
        customerPhone: v.customerPhone,
        status: v.orderStatus,
        paymentStatus: v.paymentStatus,
        fulfillmentStatus: v.orderStatus === "FULFILLED" ? "DELIVERED" : "PENDING",
        totalNprMinor: v.amountNpr * 100,
        paymentMethod: v.paymentMethod,
        placedAt: v.placedAt,
        notes: v.notes || null,
        isVipOrder: true,
        items: [
          {
            productName: `TRIHEX VIP Membership (${v.tierTitle})`,
            variantName: v.tier,
            sku: `THX-VIP-${v.tier}`,
            quantity: 1,
            totalMinor: v.amountNpr * 100,
            warrantyLabel:
              v.tier === "LIFETIME"
                ? "Lifetime Access"
                : v.tier === "6_MONTHS"
                ? "180 Days VIP Access"
                : "30 Days VIP Access",
            warrantyGuaranteeDays:
              v.tier === "LIFETIME" ? 3650 : v.tier === "6_MONTHS" ? 180 : 30,
          },
        ],
      });
    }
  } catch (err) {
    console.warn("[account-orders] VIP order merge warning:", err);
  }

  return Array.from(resultMap.values()).sort(
    (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
  );
}

export async function getAuthorizedAccountOrderDetail(
  orderNumber: string,
  viewerEmail?: string | null,
  isOwner = false
): Promise<{
  found: boolean;
  authorized: boolean;
  order: CustomerOrderSummary | null;
}> {
  const cleanNum = decodeURIComponent(orderNumber).trim().toUpperCase();
  if (!cleanNum) return { found: false, authorized: false, order: null };

  // Try direct repository order lookup + DB item enrichment
  const stored = await getOrderByNumber(cleanNum);
  const cleanViewer = viewerEmail?.trim().toLowerCase() || "";

  if (stored) {
    const matchesOwner =
      isOwner ||
      (Boolean(cleanViewer) &&
        stored.customerEmail.toLowerCase() === cleanViewer);

    if (!matchesOwner) {
      return { found: true, authorized: false, order: null };
    }

    let items: CustomerOrderLineSummary[] = stored.lines.map((l) => ({
      productName: l.productName,
      variantName: l.variantName,
      sku: l.variantSku,
      quantity: l.quantity,
      totalMinor: l.lineTotalNprMinor,
      warrantyLabel: l.warrantyLabel || null,
      warrantyGuaranteeDays: l.warrantyGuaranteeDays ?? null,
    }));

    // In postgres repo mode, enrich items from schema.orderItems if stored.lines was empty
    if (items.length === 0) {
      try {
        const db = getDb();
        if (db) {
          const rows = await db
            .select()
            .from(schema.orderItems)
            .where(eq(schema.orderItems.orderId, stored.id));
          items = rows.map((row) => {
            const snap =
              row.warrantySnapshot && typeof row.warrantySnapshot === "object"
                ? (row.warrantySnapshot as {
                    label?: string;
                    guaranteeDays?: number;
                  })
                : null;
            return {
              productName: row.productName,
              variantName: row.variantName,
              sku: row.sku,
              quantity: row.quantity,
              totalMinor: row.totalMinor,
              warrantyLabel: snap?.label || null,
              warrantyGuaranteeDays:
                typeof snap?.guaranteeDays === "number" ? snap.guaranteeDays : null,
            };
          });
        }
      } catch {
        // non-fatal
      }
    }

    return {
      found: true,
      authorized: true,
      order: {
        id: stored.id,
        orderNumber: stored.orderNumber,
        customerName: stored.customerName,
        customerEmail: stored.customerEmail,
        customerPhone: stored.customerPhone,
        status: stored.status,
        paymentStatus: stored.paymentStatus,
        fulfillmentStatus:
          stored.status === "FULFILLED" || stored.status === "COMPLETED"
            ? "DELIVERED"
            : "PENDING",
        totalNprMinor: stored.totalNprMinor,
        paymentMethod: stored.paymentMethod,
        placedAt: stored.createdAt,
        notes: stored.notes || null,
        items,
      },
    };
  }

  // Fallback: check VIP orders
  const vipOrders = await getAllVipOrders();
  const vipMatch = vipOrders.find(
    (v) => v.orderNumber.toUpperCase() === cleanNum
  );
  if (vipMatch) {
    const matchesOwner =
      isOwner ||
      (Boolean(cleanViewer) &&
        vipMatch.customerEmail?.toLowerCase() === cleanViewer);
    if (!matchesOwner) {
      return { found: true, authorized: false, order: null };
    }
    return {
      found: true,
      authorized: true,
      order: {
        id: vipMatch.id,
        orderNumber: vipMatch.orderNumber,
        customerName: vipMatch.customerName,
        customerEmail: vipMatch.customerEmail,
        customerPhone: vipMatch.customerPhone,
        status: vipMatch.orderStatus,
        paymentStatus: vipMatch.paymentStatus,
        fulfillmentStatus:
          vipMatch.orderStatus === "FULFILLED" ? "DELIVERED" : "PENDING",
        totalNprMinor: vipMatch.amountNpr * 100,
        paymentMethod: vipMatch.paymentMethod,
        placedAt: vipMatch.placedAt,
        notes: vipMatch.notes || null,
        isVipOrder: true,
        items: [
          {
            productName: `TRIHEX VIP Membership (${vipMatch.tierTitle})`,
            variantName: vipMatch.tier,
            sku: `THX-VIP-${vipMatch.tier}`,
            quantity: 1,
            totalMinor: vipMatch.amountNpr * 100,
            warrantyLabel: vipMatch.tierTitle,
            warrantyGuaranteeDays:
              vipMatch.tier === "LIFETIME"
                ? 3650
                : vipMatch.tier === "6_MONTHS"
                ? 180
                : 30,
          },
        ],
      },
    };
  }

  return { found: false, authorized: false, order: null };
}

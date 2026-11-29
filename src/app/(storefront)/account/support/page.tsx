import { AccountShell } from "@/components/storefront/account-shell";
import { AccountSupportClient } from "@/components/storefront/account-support-client";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { getCustomerServerOrders } from "@/lib/account/account-orders";
import { getVipMemberRecordByEmail } from "@/lib/vip/vip-member-store";

export const dynamic = "force-dynamic";

export default async function AccountSupportPage() {
  const user = await getCurrentStorefrontUser();
  const [orders, vipRecord] = await Promise.all([
    user?.email ? getCustomerServerOrders(user.email) : Promise.resolve([]),
    user?.email ? getVipMemberRecordByEmail(user.email) : Promise.resolve(null),
  ]);
  const isVipActive = Boolean(
    vipRecord && vipRecord.status === "ACTIVE" && !vipRecord.isLocked
  );

  return (
    <AccountShell
      title="Priority Support & Concierge"
      description="Create a structured activation, billing, or VIP concierge ticket pre-linked to your order."
      user={user}
      activeHref="/account/support"
    >
      <AccountSupportClient
        user={user ? { email: user.email, fullName: user.fullName } : null}
        orders={orders}
        isVipActive={isVipActive}
        vipTier={vipRecord?.tier || null}
      />
    </AccountShell>
  );
}

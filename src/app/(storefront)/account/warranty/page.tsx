import { AccountShell } from "@/components/storefront/account-shell";
import { AccountWarrantyClient } from "@/components/storefront/account-warranty-client";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { getCustomerServerOrders } from "@/lib/account/account-orders";
import { getVipMemberRecordByEmail } from "@/lib/vip/vip-member-store";

export const dynamic = "force-dynamic";

export default async function AccountWarrantyPage() {
  const user = await getCurrentStorefrontUser();
  const orders = user?.email ? await getCustomerServerOrders(user.email) : [];
  const vipRecord = user?.email
    ? await getVipMemberRecordByEmail(user.email)
    : null;
  const isVipActive = Boolean(
    vipRecord && vipRecord.status === "ACTIVE" && !vipRecord.isLocked
  );

  return (
    <AccountShell
      title="Warranty & Replacements"
      description="View plan warranty guarantees and submit verified replacement claims in one click."
      user={user}
      activeHref="/account/warranty"
    >
      <AccountWarrantyClient
        user={user ? { email: user.email, fullName: user.fullName } : null}
        orders={orders}
        isVipActive={isVipActive}
      />
    </AccountShell>
  );
}

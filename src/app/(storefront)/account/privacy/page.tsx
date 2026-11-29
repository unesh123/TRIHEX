import { AccountShell } from "@/components/storefront/account-shell";
import { AccountPrivacyClient } from "@/components/storefront/account-privacy-client";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { getVipMemberRecordByEmail } from "@/lib/vip/vip-member-store";
import { getCustomerServerOrders } from "@/lib/account/account-orders";

export const dynamic = "force-dynamic";

export default async function AccountPrivacyPage() {
  const user = await getCurrentStorefrontUser();
  const [vipRecord, serverOrders] = await Promise.all([
    user?.email ? getVipMemberRecordByEmail(user.email) : Promise.resolve(null),
    user?.email ? getCustomerServerOrders(user.email) : Promise.resolve([]),
  ]);

  return (
    <AccountShell
      title="Data & Privacy Controls"
      description="Inspect stored data, export your digital receipts as JSON, or clear local browser records."
      user={user}
      activeHref="/account/privacy"
    >
      <AccountPrivacyClient
        user={
          user
            ? {
                email: user.email,
                fullName: user.fullName,
                userId: user.id,
              }
            : null
        }
        vipSummary={
          vipRecord
            ? {
                status: vipRecord.status,
                tier: vipRecord.tier,
                phone: vipRecord.phone,
              }
            : null
        }
        serverOrders={serverOrders}
      />
    </AccountShell>
  );
}

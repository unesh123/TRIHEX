import { AccountShell } from "@/components/storefront/account-shell";
import { AccountOrdersClient } from "@/components/storefront/account-orders-client";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { getCustomerServerOrders } from "@/lib/account/account-orders";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await getCurrentStorefrontUser();
  const serverOrders = user?.email
    ? await getCustomerServerOrders(user.email)
    : [];

  return (
    <AccountShell
      title="Order history"
      description={
        user
          ? "Cloud-synced purchases and VIP passes linked to your Google account, merged with any local browser orders."
          : "Orders placed on this device are listed below. Sign in with Google on Account Overview to view cloud-synced order receipts across devices."
      }
      user={user}
      activeHref="/account/orders"
    >
      <AccountOrdersClient
        serverOrders={serverOrders}
        userEmail={user?.email ?? null}
      />
    </AccountShell>
  );
}

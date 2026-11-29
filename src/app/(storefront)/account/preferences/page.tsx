import { AccountShell } from "@/components/storefront/account-shell";
import { AccountPreferencesClient } from "@/components/storefront/account-preferences-client";
import { getCurrentStorefrontUser } from "@/lib/auth/user-session";
import { getVipMemberRecordByEmail } from "@/lib/vip/vip-member-store";

export const dynamic = "force-dynamic";

export default async function AccountPreferencesPage() {
  const user = await getCurrentStorefrontUser();
  const vipRecord = user?.email
    ? await getVipMemberRecordByEmail(user.email)
    : null;

  return (
    <AccountShell
      title="Communication preferences"
      description="Control WhatsApp activation notifications, tracked AI tool categories, and VIP radar updates."
      user={user}
      activeHref="/account/preferences"
    >
      <AccountPreferencesClient
        user={user ? { email: user.email, fullName: user.fullName } : null}
        initialPhone={vipRecord?.phone || ""}
      />
    </AccountShell>
  );
}

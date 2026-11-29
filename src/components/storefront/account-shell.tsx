import Link from "next/link";
import { StorefrontPageShell } from "@/components/storefront/page-shell";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/saved", label: "Saved" },
  { href: "/account/warranty", label: "Warranty" },
  { href: "/account/support", label: "Support" },
  { href: "/account/preferences", label: "Preferences" },
  { href: "/account/privacy", label: "Privacy" },
] as const;

interface AccountShellProps {
  title: string;
  description?: string;
  user?: {
    email: string;
    fullName: string;
  } | null;
  activeHref?: string;
  children?: React.ReactNode;
}

export function AccountShell({
  title,
  description,
  user,
  activeHref,
  children,
}: AccountShellProps) {
  return (
    <StorefrontPageShell title={title} description={description}>
      <div className="rounded-lg border border-border bg-surface-raised/60 p-5">
        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-text">
              Signed in as{" "}
              <span className="font-semibold text-primary">
                {user.fullName}
              </span>{" "}
              <span className="text-text-muted">({user.email})</span>
            </p>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Account Synced
            </span>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-text-muted">
            Sign in with Google on{" "}
            <Link href="/account" className="font-medium text-primary underline">
              Account Overview
            </Link>{" "}
            to sync server orders &amp; VIP access across devices. Guest orders
            from this browser are also saved locally for quick tracking.
          </p>
        )}
      </div>

      <nav
        className="mt-6 flex flex-wrap gap-2"
        aria-label="Account sections"
      >
        {ACCOUNT_LINKS.map((item) => {
          const isActive = activeHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border text-text-muted hover:border-primary hover:text-text"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      {children ? <div className="mt-8">{children}</div> : null}
    </StorefrontPageShell>
  );
}

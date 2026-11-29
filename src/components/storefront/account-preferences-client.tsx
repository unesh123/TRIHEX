"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Phone, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const PREFS_KEY = "trihex_user_preferences_v1";

interface AccountPreferencesState {
  whatsappAlerts: boolean;
  emailDrops: boolean;
  vipRadarAlerts: boolean;
  interests: string[];
}

const DEFAULT_PREFS: AccountPreferencesState = {
  whatsappAlerts: true,
  emailDrops: true,
  vipRadarAlerts: true,
  interests: ["AI Tools", "Developer Tools"],
};

const INTEREST_OPTIONS = [
  "AI Tools",
  "Developer Tools",
  "Video Editing",
  "Design & Creative",
  "Learning & Credits",
  "Business Automation",
];

interface AccountPreferencesClientProps {
  user: { email: string; fullName: string } | null;
  initialPhone?: string;
}

export function AccountPreferencesClient({
  user,
  initialPhone = "",
}: AccountPreferencesClientProps) {
  const [prefs, setPrefs] = useState<AccountPreferencesState>(DEFAULT_PREFS);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AccountPreferencesState>;
        setPrefs({
          whatsappAlerts:
            typeof parsed.whatsappAlerts === "boolean"
              ? parsed.whatsappAlerts
              : true,
          emailDrops:
            typeof parsed.emailDrops === "boolean" ? parsed.emailDrops : true,
          vipRadarAlerts:
            typeof parsed.vipRadarAlerts === "boolean"
              ? parsed.vipRadarAlerts
              : true,
          interests: Array.isArray(parsed.interests)
            ? parsed.interests
            : DEFAULT_PREFS.interests,
        });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleInterest(tag: string) {
    setPrefs((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((x) => x !== tag)
        : [...prev.interests, tag],
    }));
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));

      if (user && phone.trim().length >= 7 && phone.trim() !== initialPhone) {
        const res = await fetch("/api/auth/update-phone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phone.trim() }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setFeedback({
            type: "err",
            text: data.error || "Preferences saved locally, but phone sync failed.",
          });
          setSaving(false);
          return;
        }
      }

      setFeedback({
        type: "ok",
        text: user
          ? "Notification preferences and WhatsApp contact updated cleanly."
          : "Preferences saved on this browser.",
      });
    } catch {
      setFeedback({
        type: "err",
        text: "Failed to save preferences. Please retry.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSavePreferences} className="space-y-6">
      <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-text">
            Delivery &amp; Deal Notifications
          </h2>
        </div>

        <div className="space-y-3">
          <label className="flex items-start justify-between gap-4 rounded-lg border border-border bg-surface/60 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-text">
                WhatsApp Order &amp; Activation Alerts
              </p>
              <p className="text-xs text-text-muted">
                Receive direct payment verification confirmations and credential updates on WhatsApp.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.whatsappAlerts}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, whatsappAlerts: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-emerald-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 rounded-lg border border-border bg-surface/60 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-text">
                Weekly Vault Drops &amp; Price Adjustments
              </p>
              <p className="text-xs text-text-muted">
                Get notified when verified vendor prices drop across Claude, Cursor, CapCut, and Veo tiers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.emailDrops}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, emailDrops: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-emerald-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 rounded-lg border border-border bg-surface/60 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-text">
                VIP Deal Radar Early Access
              </p>
              <p className="text-xs text-text-muted">
                Highlight newly verified developer credits and VIP vault releases first in your feed.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.vipRadarAlerts}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, vipRadarAlerts: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>
      </div>

      {user && (
        <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-emerald-500" />
            <h2 className="text-lg font-semibold text-text">
              Primary WhatsApp Contact
            </h2>
          </div>
          <p className="text-xs text-text-muted">
            Used for instant order tracking, receipt lookup, and activation delivery (does not alter your VIP plan).
          </p>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="98XXXXXXXX"
            className="w-full max-w-sm rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
          />
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface-raised/60 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <h2 className="text-lg font-semibold text-text">
            Tracked Tool Categories
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((tag) => {
            const active = prefs.interests.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-text-muted hover:text-text"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <Button type="submit" disabled={saving}>
        <Save className="mr-2 h-4 w-4" />
        {saving ? "Saving..." : "Save Preferences"}
      </Button>
    </form>
  );
}

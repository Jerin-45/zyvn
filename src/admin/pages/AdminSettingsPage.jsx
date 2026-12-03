import { useEffect, useState } from "react";
import { Save, Loader2, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_PUBLIC_SETTINGS,
  saveAdminSettings,
  savePublicSettings,
  subscribeAdminSettings,
  subscribePublicSettings,
} from "../../services/settingsService";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminSettingsPage() {
  useDocumentTitle("Settings", "ZYVN Brand, Currency, and Admin Settings.");

  const { user, adminMethod } = useAuth();
  const [publicSettings, setPublicSettings] = useState(DEFAULT_PUBLIC_SETTINGS);
  const [adminSettings, setAdminSettings] = useState(DEFAULT_ADMIN_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubPublic = subscribePublicSettings(
      (data) => {
        setPublicSettings(data);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load public settings.");
        setLoading(false);
      }
    );

    const unsubAdmin = subscribeAdminSettings(
      (data) => setAdminSettings(data),
      () => {}
    );

    return () => {
      unsubPublic();
      unsubAdmin();
    };
  }, []);

  async function handleSaveAll(e) {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSaved(false);

    try {
      setSaving(true);
      await Promise.all([
        savePublicSettings(publicSettings),
        saveAdminSettings(adminSettings),
      ]);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-zyvn-fade-up">
      <div className="border-b border-[#E2E2E2] pb-6">
        <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
          Configuration
        </p>
        <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
          Business & Admin Settings
        </h1>
      </div>

      {/* Verified Admin Session Info */}
      <div className="border border-[#111111] bg-[#080808] p-5 text-white">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#C5C5C5]" />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="font-medium tracking-[0.14em] uppercase">
              Verified Administrator Session
            </p>
            <p className="mt-1 break-words text-[#A1A1A1]">
              Email: <span className="text-white">{user?.email}</span> · UID:{" "}
              <code className="break-all text-[#C5C5C5]">{user?.uid}</code> · Method:{" "}
              <span className="text-white">{adminMethod}</span>
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="border border-[#111111] bg-white p-4 text-xs text-[#111111]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center border border-[#E2E2E2] bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#111111]" />
        </div>
      ) : (
        <form onSubmit={handleSaveAll} className="space-y-6">
          {/* Public Currency & Contact */}
          <section className="border border-[#E2E2E2] bg-white p-6 space-y-5">
            <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
              Currency & Public Contact
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  value={publicSettings.currencySymbol}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      currencySymbol: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Currency Code
                </label>
                <input
                  type="text"
                  value={publicSettings.currencyCode}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      currencyCode: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="INR"
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Locale
                </label>
                <input
                  type="text"
                  value={publicSettings.currencyLocale}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      currencyLocale: e.target.value,
                    })
                  }
                  placeholder="en-IN"
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Public Contact Email
                </label>
                <input
                  type="email"
                  value={publicSettings.contactEmail}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      contactEmail: e.target.value,
                    })
                  }
                  placeholder="concierge@zyvn.com"
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Public Contact Phone
                </label>
                <input
                  type="text"
                  value={publicSettings.contactPhone}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      contactPhone: e.target.value,
                    })
                  }
                  placeholder="+91 ..."
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Instagram Handle
                </label>
                <input
                  type="text"
                  value={publicSettings.instagramHandle}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      instagramHandle: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                  Instagram URL
                </label>
                <input
                  type="url"
                  value={publicSettings.instagramUrl}
                  onChange={(e) =>
                    setPublicSettings({
                      ...publicSettings,
                      instagramUrl: e.target.value,
                    })
                  }
                  placeholder="https://instagram.com/zyvn"
                  className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
                />
              </div>
            </div>
          </section>

          {/* Private Admin Settings */}
          <section className="border border-[#E2E2E2] bg-white p-6 space-y-5">
            <h2 className="border-b border-[#ECECEC] pb-3 font-serif text-2xl text-[#111111]">
              Private Admin Preferences
            </h2>
            <p className="text-xs text-[#666666]">
              Stored in <code>settings/admin</code> — protected by Firestore rules so public visitors cannot read these fields.
            </p>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Low-Stock Alert Threshold (Total Pairs)
              </label>
              <input
                type="number"
                min="0"
                value={adminSettings.lowStockThreshold}
                onChange={(e) =>
                  setAdminSettings({
                    ...adminSettings,
                    lowStockThreshold: Number(e.target.value) || 0,
                  })
                }
                className="mt-1.5 w-36 border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
                Internal Business Notes
              </label>
              <textarea
                rows={3}
                value={adminSettings.businessNotes}
                onChange={(e) =>
                  setAdminSettings({
                    ...adminSettings,
                    businessNotes: e.target.value,
                  })
                }
                placeholder="Private supplier or restocking reminders..."
                className="mt-1.5 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111]"
              />
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#111111]">
                <CheckCircle2 className="h-4 w-4" />
                Settings saved to Firestore
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50 sm:w-auto"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{saving ? "Saving..." : "Save Settings"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Save, Loader2, CheckCircle2, MessageCircle, ExternalLink } from "lucide-react";
import {
  DEFAULT_PUBLIC_SETTINGS,
  savePublicSettings,
  subscribePublicSettings,
} from "../../services/settingsService";
import { buildWhatsAppUrl, sanitizeWhatsAppNumber } from "../../utils/whatsapp";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

export function AdminWhatsAppPage() {
  useDocumentTitle("WhatsApp Settings", "Configure ZYVN WhatsApp Ordering.");

  const [settings, setSettings] = useState(DEFAULT_PUBLIC_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = subscribePublicSettings(
      (data) => {
        setSettings(data);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Failed to load WhatsApp settings.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSaved(false);

    const digits = sanitizeWhatsAppNumber(settings.whatsappNumber);
    if (settings.whatsappNumber.trim() && digits.length < 7) {
      setError("Please enter a valid international WhatsApp number (including country code, e.g. 919876543210).");
      return;
    }

    try {
      setSaving(true);
      await savePublicSettings({
        ...settings,
        whatsappNumber: digits,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err?.message || "Failed to save WhatsApp settings.");
    } finally {
      setSaving(false);
    }
  }

  const previewSampleMessage = (settings.orderEnquiryMessage || "")
    .replace(/\{product\}/gi, "Black Chelsea Boots")
    .replace(/\{size\}/gi, "9")
    .replace(/\{price\}/gi, `${settings.currencySymbol || "₹"}4,999`);

  const testLink = buildWhatsAppUrl(
    previewSampleMessage,
    settings.whatsappNumber,
    settings
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-zyvn-fade-up">
      <div className="border-b border-[#E2E2E2] pb-6">
        <p className="text-[11px] tracking-[0.24em] text-[#666666] uppercase">
          Customer Ordering
        </p>
        <h1 className="mt-1 font-serif text-3xl text-[#111111] sm:text-4xl">
          WhatsApp Settings
        </h1>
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
        <form onSubmit={handleSave} className="space-y-6 border border-[#E2E2E2] bg-white p-6">
          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Business WhatsApp Number (Country code + digits, no +)
            </label>
            <input
              type="text"
              value={settings.whatsappNumber}
              onChange={(e) =>
                setSettings({ ...settings, whatsappNumber: e.target.value })
              }
              placeholder="e.g., 919876543210"
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-[#666666]">
              Leave empty to disable WhatsApp ordering until your number is ready. No fake numbers are ever shown.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Default General Enquiry Message
            </label>
            <textarea
              rows={2}
              value={settings.defaultEnquiryMessage}
              onChange={(e) =>
                setSettings({ ...settings, defaultEnquiryMessage: e.target.value })
              }
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium tracking-[0.18em] text-[#4A4A4A] uppercase">
              Product Order Enquiry Message Template
            </label>
            <textarea
              rows={6}
              value={settings.orderEnquiryMessage}
              onChange={(e) =>
                setSettings({ ...settings, orderEnquiryMessage: e.target.value })
              }
              className="mt-2 w-full border border-[#D4D4D4] bg-[#FAFAFA] px-4 py-2.5 font-mono text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-[#666666]">
              Available placeholders: <code>{"{product}"}</code>,{" "}
              <code>{"{size}"}</code>, <code>{"{price}"}</code>
            </p>
          </div>

          {/* Live Preview */}
          <div className="border border-[#E2E2E2] bg-[#F5F5F5] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-[#111111] uppercase">
                <MessageCircle className="h-3.5 w-3.5" />
                Live Message Preview
              </span>
              {testLink.configured && (
                <a
                  href={testLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#111111] underline"
                >
                  <span>Test Link</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#333333]">
              {previewSampleMessage}
            </pre>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[#ECECEC] pt-4 sm:flex-row sm:items-center sm:justify-between">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#111111]">
                <CheckCircle2 className="h-4 w-4" />
                WhatsApp settings saved
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="zyvn-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-6 py-3 text-xs font-medium tracking-[0.18em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50 sm:w-auto"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? "Saving..." : "Save WhatsApp Settings"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

import { useState } from "react";
import { AlertTriangle, CheckCircle2, MapPin, Phone, Clock, Copy, Check } from "lucide-react";
import { siteConfig } from "../config/siteConfig";
import { useStoreData } from "../context/StoreDataContext";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  message: "",
};

export function ContactPage() {
  useDocumentTitle(
    "Contact",
    "Contact ZYVN via WhatsApp, visit our two retail stores, or prepare an enquiry."
  );

  const { stores } = useStoreData();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitState, setSubmitState] = useState("idle"); // idle | needs_config | submitting | sent | error
  const [copiedFormMsg, setCopiedFormMsg] = useState(false);

  function validate() {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = "Please enter your name.";
    }
    if (!form.email.trim()) {
      nextErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!form.phone.trim()) {
      nextErrors.phone = "Please enter your phone or WhatsApp number.";
    } else if (form.phone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Please enter a valid phone number.";
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = "Please enter a message (at least 10 characters).";
    }
    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    // Do NOT fake a successful email submission if no backend/email service is configured
    if (!siteConfig.contactForm.configured || !siteConfig.contactForm.endpoint) {
      setSubmitState("needs_config");
      return;
    }

    try {
      setSubmitState("submitting");
      const res = await fetch(siteConfig.contactForm.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Request failed");
      setSubmitState("sent");
      setForm(INITIAL_FORM);
    } catch {
      setSubmitState("error");
    }
  }

  const compiledEnquiryMessage = `Hello ZYVN,\nName: ${form.name || "-"}\nEmail: ${
    form.email || "-"
  }\nPhone: ${form.phone || "-"}\nMessage: ${
    form.message || "I would like to get in touch with ZYVN."
  }`;

  async function handleCopyEnquiry() {
    try {
      await navigator.clipboard.writeText(compiledEnquiryMessage);
      setCopiedFormMsg(true);
      setTimeout(() => setCopiedFormMsg(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <div className="bg-[#080808] py-10 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Page Header */}
        <header className="border-b border-[#1e1e1e] pb-6 sm:pb-8">
          <p className="text-[11px] tracking-[0.28em] text-[#c8bfb0] uppercase">
            Concierge & Enquiries
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-white sm:text-4xl md:text-5xl">
            Contact Us
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#a1a1a1]">
            Reach out for sizing advice, store visits, or product enquiries via WhatsApp or our enquiry form below.
          </p>
        </header>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Contact Form */}
          <section className="lg:col-span-7 border border-[#222222] bg-[#141414] p-6 sm:p-8">
            <div className="border-b border-[#222222] pb-5">
              <h2 className="font-serif text-2xl text-white">Send a Message</h2>
              {!siteConfig.contactForm.configured && (
                <p className="mt-2 text-xs leading-relaxed text-[#a1a1a1]">
                  Note: Automated email delivery is not configured yet ({" "}
                  <code className="text-[#c8bfb0]">siteConfig.contactForm.configured</code>{" "}
                  is <code className="text-[#c8bfb0]">false</code>). Form inputs are validated, and you can forward your enquiry via WhatsApp.
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-[11px] tracking-[0.2em] text-[#a1a1a1] uppercase"
                >
                  Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  className="mt-2 w-full border border-[#2b2b2b] bg-[#080808] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#c8bfb0] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-[#c8bfb0]">{errors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-[11px] tracking-[0.2em] text-[#a1a1a1] uppercase"
                  >
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="mt-2 w-full border border-[#2b2b2b] bg-[#080808] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#c8bfb0] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[#c8bfb0]">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-[11px] tracking-[0.2em] text-[#a1a1a1] uppercase"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Your phone number"
                    className="mt-2 w-full border border-[#2b2b2b] bg-[#080808] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#c8bfb0] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1.5 text-xs text-[#c8bfb0]">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-[11px] tracking-[0.2em] text-[#a1a1a1] uppercase"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share the product, size, or store enquiry you need help with..."
                  className="mt-2 w-full border border-[#2b2b2b] bg-[#080808] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#c8bfb0] focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-[#c8bfb0]">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitState === "submitting"}
                className="inline-flex min-h-[44px] w-full items-center justify-center border border-[#c8bfb0] bg-[#c8bfb0] px-6 py-3.5 text-xs font-medium tracking-[0.22em] text-[#080808] uppercase transition-colors hover:border-white hover:bg-white disabled:opacity-60"
              >
                {submitState === "submitting" ? "Sending..." : "Submit Enquiry"}
              </button>

              {/* Honest feedback states */}
              {submitState === "needs_config" && (
                <div className="border border-[#363636] bg-[#080808] p-4 text-xs leading-relaxed text-[#a1a1a1] space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                    <div>
                      <p className="font-medium text-white">
                        Email delivery service not configured
                      </p>
                      <p className="mt-1">
                        Your message was validated, but no backend/email endpoint is connected in{" "}
                        <code className="text-[#c8bfb0]">src/config/siteConfig.js</code>{" "}
                        yet — so nothing has been sent by email. You can copy your prepared message or contact ZYVN via WhatsApp instead.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyEnquiry}
                      className="inline-flex items-center gap-1.5 border border-[#2e2e2e] bg-[#141414] px-3.5 py-2 text-[11px] tracking-[0.16em] text-white uppercase hover:border-[#c8bfb0]"
                    >
                      {copiedFormMsg ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#c8bfb0]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Enquiry</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {submitState === "sent" && (
                <div className="flex items-start gap-2.5 border border-[#c8bfb0]/50 bg-[#080808] p-4 text-xs text-white">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c8bfb0]" />
                  <span>Thank you. Your message has been sent to the ZYVN team.</span>
                </div>
              )}

              {submitState === "error" && (
                <div className="flex items-start gap-2.5 border border-[#444] bg-[#080808] p-4 text-xs text-[#c8bfb0]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Unable to send via email endpoint right now. Please reach us on WhatsApp.</span>
                </div>
              )}
            </form>
          </section>

          {/* Direct WhatsApp + Store Contact Details */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="border border-[#222222] bg-[#141414] p-6 sm:p-7 space-y-4">
              <p className="text-[11px] tracking-[0.22em] text-[#c8bfb0] uppercase">
                Instant Concierge
              </p>
              <h2 className="font-serif text-2xl text-white">
                WhatsApp Ordering & Support
              </h2>
              <p className="text-xs leading-relaxed text-[#a1a1a1]">
                Connect directly with ZYVN for product availability, size recommendations, and store pickup enquiries.
              </p>
              <WhatsAppButton
                message={compiledEnquiryMessage}
                label="Message ZYVN on WhatsApp"
              />
            </div>

            <div className="border border-[#222222] bg-[#141414] p-6 sm:p-7 space-y-5">
              <p className="text-[11px] tracking-[0.22em] text-[#c8bfb0] uppercase">
                Store Contact Details
              </p>
              <div className="divide-y divide-[#222222]">
                {stores.length > 0 ? (
                  stores.map((store) => (
                    <div key={store.id} className="py-4 first:pt-0 last:pb-0 space-y-2 text-xs">
                      <h3 className="font-serif text-xl text-white">{store.name}</h3>
                      <p className="flex items-start gap-2 text-[#a1a1a1]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                        <span>{store.address || "Address to be updated"}</span>
                      </p>
                      <p className="flex items-start gap-2 text-[#a1a1a1]">
                        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                        <span>{store.phone || "Phone number to be updated"}</span>
                      </p>
                      <p className="flex items-start gap-2 text-[#a1a1a1]">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5C5C5]" />
                        <span>{store.hours || "Opening hours to be updated"}</span>
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#a1a1a1]">
                    Store details will appear here once configured in the Admin Dashboard.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

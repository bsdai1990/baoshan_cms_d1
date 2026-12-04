import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";

import ContactForm from "@/components/public/ContactForm";
import { getPublicSettingsMap as getSettingsMap } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact Shenzhen BTON Communication Co., Ltd for product quotations and technical support.",
};

export const revalidate = 3600;

export default async function ContactPage() {
  const settingsMap = await getSettingsMap();
  const wechatQrcode = settingsMap.wechat_qrcode;

  const contactItems = [
    {
      icon: Phone,
      label: "Phone",
      value: settingsMap.company_phone ?? "+86-13590418442",
      href: `tel:${settingsMap.company_phone ?? ""}`,
    },
    {
      icon: MessageCircle,
      label: "WeChat / WhatsApp",
      value: settingsMap.contact_wechat_whatsapp ?? settingsMap.company_phone ?? "+86-13590418442",
      href: null,
    },
    {
      icon: Mail,
      label: "Email",
      value: settingsMap.company_email ?? "sales4@btonnet.com",
      href: `mailto:${settingsMap.company_email ?? ""}`,
    },
    {
      icon: MapPin,
      label: "Address",
      value: settingsMap.company_address ?? "Shenzhen",
      href: null,
    },
    {
      icon: Clock,
      label: "Business Hours",
      value: "Monday to Friday, 9:00 - 18:00",
      href: null,
    },
  ];

  return (
    <div className="bg-slate-50 text-slate-950">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Contact</p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Get in touch with our team</h1>
              <p className="mt-3 max-w-2xl text-slate-500">
                Contact us for product selection, quotation and technical support.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
              <Send size={16} className="text-blue-700" />
              Fast product consultation
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Contact Information</p>
              <div className="mt-5 space-y-4">
                {contactItems.map((item) => (
                  <div key={item.label} className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                      <item.icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm text-slate-500">{item.label}</div>
                      {item.href ? (
                        <a href={item.href} className="break-all font-semibold text-slate-950 hover:text-blue-700">
                          {item.value}
                        </a>
                      ) : (
                        <div className="break-all font-semibold text-slate-950">{item.value}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {wechatQrcode && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">WeChat</p>
                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <img src={wechatQrcode} alt="WeChat QR code" className="h-40 w-40 rounded-3xl border border-slate-200 bg-slate-50 object-contain p-3" />
                  <div>
                    <div className="text-lg font-semibold text-slate-950">Scan to contact us</div>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Add us on WeChat for quick product consultation and quotation support.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Send Message</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">Tell us what you need</h2>
            <p className="mt-3 text-sm text-slate-500">Our team will reply with product information, quotation and technical suggestions.</p>
            <div className="mt-6">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

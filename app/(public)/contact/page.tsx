import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import ContactForm from "@/components/public/ContactForm";
import { getPublicSettingsMap as getSettingsMap } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact Baoshan Optical for product quotations and technical support.",
};

export const revalidate = 3600;

export default async function ContactPage() {
  const settingsMap = await getSettingsMap();
  const wechatQrcode = settingsMap.wechat_qrcode;

  const contactItems = [
    {
      icon: Phone,
      label: "Phone",
      value: settingsMap.company_phone ?? "021-XXXXXXXX",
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
      value: settingsMap.company_email ?? "info@example.com",
      href: `mailto:${settingsMap.company_email ?? ""}`,
    },
    {
      icon: MapPin,
      label: "Address",
      value: settingsMap.company_address ?? "Baoshan District, Shanghai",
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
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-blue-800 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold">Contact Us</h1>
          <p className="text-blue-200 mt-2">Our professional team is ready to help you.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6">Contact Information</h2>
            <div className="space-y-4 mb-8">
              {contactItems.map((item) => (
                <div key={item.label} className="flex items-start space-x-4 bg-white rounded-lg shadow-sm p-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <item.icon size={18} className="text-blue-700" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">{item.label}</div>
                    {item.href ? (
                      <a href={item.href} className="font-medium text-gray-900 hover:text-blue-700">
                        {item.value}
                      </a>
                    ) : (
                      <div className="font-medium text-gray-900">{item.value}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {wechatQrcode && (
              <div className="bg-white rounded-lg shadow-sm p-4 mb-8">
                <h3 className="font-semibold text-gray-900 mb-3">WeChat</h3>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img src={wechatQrcode} alt="WeChat QR code" className="h-36 w-36 rounded-lg border border-gray-100 bg-white object-contain p-2" />
                  <div>
                    <div className="font-medium text-gray-900">Scan to contact us</div>
                    <p className="mt-1 text-sm text-gray-500">Add us on WeChat for quick product consultation and quotation support.</p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Company Location</h3>
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded h-48 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <MapPin size={32} className="mx-auto mb-2 text-blue-400" />
                  <p className="text-sm">
                    {settingsMap.company_address ?? "Baoshan District, Shanghai"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6">Send Us a Message</h2>
            <div className="bg-white rounded-lg shadow-sm p-6">
              <ContactForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


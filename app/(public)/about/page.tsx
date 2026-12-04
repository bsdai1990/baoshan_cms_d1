import { Award, Factory, Leaf, Lightbulb, ShieldCheck, UsersRound } from "lucide-react";
import type { Metadata } from "next";

import { getPublicSettingsMap as getSettingsMap } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Shenzhen BTON Communication Co., Ltd and our optical communication products and solutions.",
};

export const revalidate = 3600;

export default async function AboutPage() {
  const settingsMap = await getSettingsMap();

  const companyName = settingsMap.company_name ?? "Shenzhen BTON Communication Co., Ltd";
  const aboutContent =
    settingsMap.about_content ??
    "Shenzhen BTON Communication Co., Ltd specializes in the R&D, production and sales of optical communication products, providing high-quality optical modules, media converters, POE switches and system solutions for global customers.";

  const stats = [
    { value: "17+", label: "Years Experience" },
    { value: "148", label: "Catalog Products" },
    { value: "15", label: "Core Categories" },
    { value: "Global", label: "Supply Capability" },
  ];

  const values = [
    { icon: Factory, title: "Manufacturing Focus", desc: "Focused on optical communication hardware with stable production and product delivery." },
    { icon: Lightbulb, title: "Product Innovation", desc: "Continuous product updates for transceivers, media converters, POE switches and fiber solutions." },
    { icon: UsersRound, title: "Customer Support", desc: "Responsive communication for product selection, quotation and technical consultation." },
    { icon: Leaf, title: "Reliable Solutions", desc: "Practical, efficient and dependable solutions for carrier, data center and enterprise networks." },
  ];

  const certifications = [
    { icon: ShieldCheck, name: "Quality Control", desc: "Stable quality management across product sourcing, production and inspection." },
    { icon: Award, name: "Industry Experience", desc: "Long-term experience in optical communication product applications." },
    { icon: Factory, name: "Production Capability", desc: "Broad product portfolio covering modules, converters, switches and cables." },
    { icon: UsersRound, name: "Global Service", desc: "Support for international customers and export-oriented communication projects." },
  ];

  return (
    <div className="bg-slate-50 text-slate-950">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">About Us</p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">{companyName}</h1>
              <p className="mt-3 max-w-3xl text-slate-500">Professional fiber optical communication products and solutions.</p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
              <Factory size={16} className="text-blue-700" />
              Optical communication manufacturer
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">Company Profile</span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">Built for reliable optical networks</h2>
            <p className="mt-4 leading-7 text-slate-500">{aboutContent}</p>
            <div className="mt-8 grid grid-cols-2 gap-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <div className="text-2xl font-bold text-blue-700">{stat.value}</div>
                  <div className="mt-1 text-sm text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
            <div className="rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-8 text-white">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-200">
                <Factory size={28} />
              </div>
              <h2 className="mt-8 text-2xl font-bold tracking-tight">Modern production and product portfolio</h2>
              <p className="mt-4 text-slate-300">
                Covering SFP transceivers, media converters, POE switches, video optical converters, AOC/DAC cables and fiber cable products.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Values</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">How we work</h2>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <div key={value.title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                  <value.icon size={22} />
                </div>
                <h3 className="mt-4 font-semibold text-slate-950">{value.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{value.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Capabilities</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight">Product and service strengths</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {certifications.map((item) => (
              <div key={item.name} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <item.icon size={24} className="text-blue-700" />
                <div className="mt-4 font-semibold text-slate-950">{item.name}</div>
                <div className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

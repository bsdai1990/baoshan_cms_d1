import { ArrowRight, CalendarDays, Newspaper } from "lucide-react";
import { format } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { getPublicArticles as getArticles } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "News",
  description: "Optical communication industry news, technology insights and company updates.",
};

export const revalidate = 60;

export default async function NewsPage() {
  const allArticles = await getArticles({ publishedOnly: true });
  const featured = allArticles.find((article) => article.is_featured);
  const rest = allArticles.filter((article) => article.id !== featured?.id);

  return (
    <div className="bg-slate-50 text-slate-950">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">News</p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Latest BTON news updates</h1>
              <p className="mt-3 max-w-2xl text-slate-500">
                Industry updates, technology insights and company news for optical communication products.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
              <Newspaper size={16} className="text-blue-700" />
              {allArticles.length} articles
            </div>
          </div>
        </div>

        {allArticles.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
            No news articles yet.
          </div>
        ) : (
          <>
            {featured && (
              <Link
                href={`/news/${featured.slug}`}
                className="group mt-8 grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl md:grid-cols-[0.9fr_1.1fr]"
              >
                <div className="relative min-h-72 bg-gradient-to-br from-slate-50 to-blue-50">
                  {featured.cover_image_url ? (
                    <Image src={featured.cover_image_url} alt={featured.title} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full min-h-72 items-center justify-center text-sm text-slate-400">No Image</div>
                  )}
                </div>
                <div className="flex flex-col justify-center p-6 lg:p-8">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">Featured Article</span>
                    {featured.published_at && (
                      <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                        <CalendarDays size={15} />
                        {format(new Date(featured.published_at), "MMMM d, yyyy", { locale: enUS })}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 text-2xl font-bold tracking-tight group-hover:text-blue-700 lg:text-3xl">
                    {featured.title}
                  </h2>
                  {featured.summary && <p className="mt-4 line-clamp-3 text-slate-500">{featured.summary}</p>}
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
                    <span className="text-sm font-medium text-slate-500">Read article</span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950 text-white transition-colors group-hover:bg-blue-700">
                      <ArrowRight size={17} />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((article) => (
                <Link
                  key={article.id}
                  href={`/news/${article.slug}`}
                  className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative aspect-[16/10] bg-gradient-to-br from-slate-50 to-blue-50">
                    {article.cover_image_url ? (
                      <Image src={article.cover_image_url} alt={article.title} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">No Image</div>
                    )}
                  </div>
                  <div className="p-5">
                    {article.published_at && (
                      <div className="inline-flex items-center gap-1 text-sm text-slate-500">
                        <CalendarDays size={15} />
                        {format(new Date(article.published_at), "MMMM d, yyyy", { locale: enUS })}
                      </div>
                    )}
                    <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-slate-950 group-hover:text-blue-700">
                      {article.title}
                    </h3>
                    {article.summary && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{article.summary}</p>}
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-sm font-medium text-slate-500">Read more</span>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white transition-colors group-hover:bg-blue-700">
                        <ArrowRight size={16} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

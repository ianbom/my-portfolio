import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { getGalleryItems } from "@/data/gallery";
import { getCopy, isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = getCopy(locale);
  return pageMetadata(locale, "/gallery", text.nav.gallery, text.gallery.description);
}

export default async function LocaleGalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = getCopy(locale);
  return <main><section className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-24 pt-20 sm:px-6 sm:pt-24"><SectionHeading as="h1" eyebrow={text.gallery.eyebrow} title={text.gallery.title} description={text.gallery.description} align="left" className="mb-12 max-w-3xl" /><GalleryGrid items={getGalleryItems(locale)} locale={locale} /></section></main>;
}

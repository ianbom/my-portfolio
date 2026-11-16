import type { Metadata } from "next";
import { getProfileContent } from "@/data/profile";
import { localePath, type Locale } from "@/lib/i18n";

export const siteOrigin = "https://ianale.vercel.app";

export function languageAlternates(path = "/") {
  return {
    en: `${siteOrigin}${localePath("en", path)}`,
    id: `${siteOrigin}${localePath("id", path)}`,
    "x-default": `${siteOrigin}${localePath("en", path)}`,
  };
}

export function pageMetadata(locale: Locale, path: string, title: string, description: string): Metadata {
  const url = `${siteOrigin}${localePath(locale, path)}`;
  const fullTitle = path === "/" ? `Ian Ale Hansyah — ${title}` : `${title} — Ian Ale Hansyah`;
  const images = [{ url: `${siteOrigin}/ianbom.png`, alt: "Ian Ale Hansyah" }];
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type: "website", url, title: fullTitle, description,
      siteName: "Ian Ale Hansyah", locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? "en_US" : "id_ID", images,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

export function profileJsonLd(locale: Locale) {
  const { profile, achievements } = getProfileContent(locale);
  const personId = `${siteOrigin}/#person`;
  const websiteId = `${siteOrigin}/#website`;
  const url = `${siteOrigin}${localePath(locale)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person", "@id": personId, name: profile.name, alternateName: profile.shortName,
        url: `${siteOrigin}/en`, image: `${siteOrigin}/ianbom.png`,
        jobTitle: profile.primaryRole, description: profile.summary,
        sameAs: [profile.linkedin, profile.instagram],
        alumniOf: { "@type": "CollegeOrUniversity", name: profile.education.institution, alternateName: "PENS" },
        award: achievements.map((award) => `${award.placement} — ${award.competition} (${award.year})`),
      },
      { "@type": "WebSite", "@id": websiteId, url: `${siteOrigin}/en`, name: profile.name, inLanguage: ["en", "id"], publisher: { "@id": personId } },
      { "@type": "ProfilePage", "@id": `${url}#profile`, url, name: profile.name, inLanguage: locale, mainEntity: { "@id": personId }, isPartOf: { "@id": websiteId } },
    ],
  };
}

import type { MetadataRoute } from "next";
import { getProjects } from "@/data/projects";
import { locales, localePath } from "@/lib/i18n";
import { languageAlternates, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return locales.flatMap((locale) => {
    const paths = ["/", "/projects", "/gallery", "/contact", ...getProjects(locale).map((project) => `/projects/${project.slug}`)];
    return paths.map((path) => ({
      url: `${siteOrigin}${localePath(locale, path)}`,
      alternates: { languages: languageAlternates(path) },
    }));
  });
}

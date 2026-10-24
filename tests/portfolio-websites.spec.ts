import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { getProjectBySlug, getProjects } from "../src/data/projects";
import { categoryLabel, getCopy, locales } from "../src/lib/i18n";

const websites = [
  ["noirva-portfolio", "https://noir-black-six.vercel.app/"],
  ["noirva-studio", "https://noirva-studio.vercel.app/"],
  ["vantra-studio", "https://vantra-contractor.vercel.app/"],
  ["northform", "https://ecom-sepatu.vercel.app/"],
  ["lifetime-design", "https://web-hotel-eta.vercel.app/"],
  ["liftco-company", "https://web-pt-peach.vercel.app/"],
  ["aruna-vertical", "https://lift-navy-two.vercel.app/"],
  ["liftco-equipment", "https://web-eksa.vercel.app/"],
  ["spil", "https://spill-ship.vercel.app/"],
  ["tamara-overseas", "https://toc-webcare.vercel.app/"],
  ["wale-adventure", "https://wale-teal.vercel.app/"],
] as const;

for (const locale of locales) {
  test(`${locale} website data includes all 11 live demos and captured screenshots`, () => {
    for (const [slug, url] of websites) {
      const project = getProjectBySlug(slug, locale);
      expect(project, slug).toBeDefined();
      expect(project?.liveUrl).toBe(url);
      expect(project?.githubUrl).toBeUndefined();
      expect(project?.featured).toBe(false);
      expect(project?.categories).toContain("Frontend");
      expect(project?.technologies).toEqual(["Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui"]);
      expect(project?.overview.length).toBeGreaterThan(100);
      expect(project?.goals?.description).toBeTruthy();
      expect(project?.features?.items?.length).toBeGreaterThanOrEqual(3);
      expect(project?.images).toHaveLength(1);
      expect(project?.thumbnail).toBe(`/projects/${slug}/cover.jpg`);
      expect(project?.images[0].url).toBe(`/projects/${slug}/image-01.jpg`);
      for (const imageUrl of [project?.thumbnail, project?.images[0].url]) {
        expect(imageUrl).toBeTruthy();
        const image = readFileSync(path.join(process.cwd(), "public", imageUrl!));
        expect(image.readUInt16BE(0)).toBe(0xffd8);
        expect(image.length).toBeGreaterThan(20_000);
      }
      expect(project?.overview).not.toBe(getProjectBySlug(slug, locale === "en" ? "id" : "en")?.overview);
    }
    const slugs = getProjects(locale).map(project => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test(`${locale} Frontend filter lists every new website`, async ({ page }) => {
    const text = getCopy(locale);
    await page.goto(`/${locale}/projects`);
    await page.getByRole("button", { name: categoryLabel(locale, "Frontend"), exact: true }).click();
    await expect(page.getByText(`11 ${text.projects.projects}`, { exact: true })).toBeVisible();
    for (const [slug] of websites) {
      await expect(page.locator(`main a[href="/${locale}/projects/${slug}"]`).first()).toBeVisible();
    }
  });

  test(`${locale} website details render live links and loaded screenshots`, async ({ page }) => {
    test.setTimeout(120_000);
    const text = getCopy(locale);
    for (const [slug, url] of websites) {
      const project = getProjectBySlug(slug, locale)!;
      const response = await page.goto(`/${locale}/projects/${slug}`);
      expect(response?.status(), slug).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(project.title);
      await expect(page.getByRole("link", { name: text.projects.liveDemoButton, exact: true })).toHaveAttribute("href", url);
      await expect(page.getByRole("link", { name: text.projects.sourceCode, exact: true })).toHaveCount(0);
      const image = page.getByTestId("project-carousel").locator("img").first();
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true);
    }
  });
}

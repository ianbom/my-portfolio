import { expect, test } from "@playwright/test";

const origin = "https://ianale.vercel.app";

test.use({ javaScriptEnabled: false });

test("server HTML identifies the person and each localized canonical page", async ({ request, page }) => {
  for (const locale of ["en", "id"]) {
    for (const path of ["", "/projects", "/gallery", "/contact", "/projects/dentalyze"]) {
      const pathname = `/${locale}${path}`;
      const response = await request.get(pathname);
      expect(response.status(), pathname).toBe(200);
      // Parsing the HTTP response with scripts disabled proves metadata exists before hydration.
      await page.route("**/*", (route) => route.abort());
      await page.setContent(await response.text());
      expect(await page.locator("html").getAttribute("lang")).toBe(locale);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${origin}${pathname}`);
      for (const [language, href] of [["en", `/en${path}`], ["id", `/id${path}`], ["x-default", `/en${path}`]]) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${language}"]`)).toHaveAttribute("href", `${origin}${href}`);
      }
      const title = await page.title();
      expect(title.match(/Ian Ale Hansyah/g)).toHaveLength(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `${origin}${pathname}`);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/ianale\.vercel\.app\//);
      if (!path) {
        const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
        expect(scripts).toHaveLength(1);
        const graph = JSON.parse(scripts[0])["@graph"];
        const person = graph.find((item: { "@type": string }) => item["@type"] === "Person");
        expect(person.name).toBe("Ian Ale Hansyah");
        expect(person.alumniOf.name).toContain("Politeknik Elektronika Negeri Surabaya");
        expect(person.award.join(" ")).toContain("OLIVIA");
        expect(person.award.join(" ")).toContain("KMIPN");
        expect(person.sameAs).toContain("https://www.linkedin.com/in/ian-ale-hansyah-204ab9286/");
        await expect(page.locator("main")).toContainText("PENS");
        await expect(page.locator("main")).toContainText("OLIVIA");
      }
    }
  }
});

test("sitemap lists canonical localized pages and crawler discovery works", async ({ request, page }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");
  const xml = await sitemap.text();
  const entries = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Invalid sitemap XML");
    return Array.from(doc.getElementsByTagName("url")).map((entry) => ({
      url: entry.getElementsByTagName("loc")[0].textContent!,
      alternates: Array.from(entry.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "link")).map((link) => ({ lang: link.getAttribute("hreflang"), href: link.getAttribute("href") })),
    }));
  }, xml);
  const urls = entries.map((entry) => entry.url);
  expect(new Set(urls).size).toBe(urls.length);
  for (const locale of ["en", "id"]) {
    for (const path of ["", "/projects", "/gallery", "/contact", "/projects/dentalyze", "/projects/sobat-bumi"]) {
      expect(urls).toContain(`${origin}/${locale}${path}`);
    }
    const archive = await request.get(`/${locale}/projects`);
    const linkedProjects = [...(await archive.text()).matchAll(new RegExp(`href="(/${locale}/projects/[^"?#]+)"`, "g"))].map((match) => `${origin}${match[1]}`);
    expect(linkedProjects.length).toBeGreaterThan(0);
    for (const url of linkedProjects) expect(urls).toContain(url);
  }
  for (const entry of entries) {
    const url = new URL(entry.url);
    expect(url.origin).toBe(origin);
    expect(url.pathname).toMatch(/^\/(en|id)(\/|$)/);
    const path = url.pathname.replace(/^\/(en|id)/, "");
    expect(entry.alternates).toEqual(expect.arrayContaining([
      { lang: "en", href: `${origin}/en${path}` },
      { lang: "id", href: `${origin}/id${path}` },
    ]));
    const response = await request.get(url.pathname, { maxRedirects: 0 });
    expect(response.status(), url.pathname).toBe(200);
    expect(await response.text()).toContain(`rel="canonical" href="${entry.url}"`);
  }
  expect((await request.get("/ianbom.png")).status()).toBe(200);
});

test("unknown routes stay noindex 404 and root retains its redirect", async ({ request }) => {
  const root = await request.get("/", { maxRedirects: 0 });
  expect([307, 308]).toContain(root.status());
  expect(root.headers().location).toBe("/en");
  for (const pathname of ["/fr", "/en/projects/unknown-seo-project", "/id/not-a-page", "/en/nested/not-a-page"]) {
    const response = await request.get(pathname);
    expect(response.status(), pathname).toBe(404);
    const html = await response.text();
    expect(html).toMatch(/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/);
    expect(html).not.toContain('rel="canonical"');
  }
});

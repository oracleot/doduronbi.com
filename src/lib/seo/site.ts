import type { Metadata } from "next";

export const siteName = "Damilola Oduronbi";
export const siteOrigin = new URL("https://www.doduronbi.com");
export const canonicalUrl = (path: string) => new URL(path, siteOrigin).href;

export const homePage = {
  path: "/",
  title: `${siteName} | Product Engineering and Design`,
  description: "Damilola Oduronbi designs and builds software and develops AI workflows for writing, reviewing and testing it.",
};

export const writingPage = {
  path: "/writing",
  title: `Writing | ${siteName}`,
  description: "Notes by Damilola Oduronbi on building software, working with AI and design.",
};

export const privacyPage = {
  path: "/ddt-privacy",
  title: `DDT beta privacy | ${siteName}`,
  description: "How Dami's Digital Twin handles questions, session data and usage during the limited beta.",
};

function socialImage() {
  const previewHost = process.env.VERCEL_URL;
  // Enable actual image fetching on Vercel previews while keeping the page canonical.
  const origin = process.env.VERCEL_ENV === "preview" && /^[a-z0-9-]+\.vercel\.app$/.test(previewHost ?? "")
    ? `https://${previewHost}`
    : siteOrigin;
  return {
    url: new URL("/social-card.png", origin),
    width: 1200,
    height: 630,
    alt: "DO. wordmark, Damilola Oduronbi, product engineering and design",
  };
}

type PageDetails = { path: string; title: string; description: string };

export function publicPageMetadata(
  { path, title, description }: PageDetails,
  type: "website" | "article" = "website",
): Metadata {
  const url = canonicalUrl(path);
  const images = [socialImage()];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type, url, title, description, siteName, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

import assert from "node:assert/strict";
import test from "node:test";
import { loadArticles } from "../../src/lib/writing/content.mjs";

const base = process.env.SEO_TEST_URL ?? "http://127.0.0.1:3000";
const canonical = "https://www.doduronbi.com";
const imageOrigin = process.env.SEO_TEST_IMAGE_ORIGIN ?? canonical;
const articles = loadArticles();
const draftPaths = articles.filter(({ status }) => status === "draft")
  .map(({ slug }) => `/writing/${slug}`);
const staticPages = [
  { path: "/", title: /^Damilola Oduronbi \| Product Engineering and Design$/ },
  { path: "/writing", title: /^Writing \| Damilola Oduronbi$/ },
  { path: "/ddt-privacy", title: /^DDT beta privacy \| Damilola Oduronbi$/ },
];
const pages = [
  ...staticPages,
  ...articles.filter(({ status }) => status === "published")
    .map((article) => ({ path: `/writing/${article.slug}`, article })),
];

const get = (path) => fetch(new URL(path, base), {
  headers: { "user-agent": "Twitterbot/1.0" },
});

function one(values, label) {
  assert.equal(values.length, 1, label);
  return values[0];
}

function headTags(html, tag) {
  const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? "";
  return [...head.matchAll(new RegExp(`<${tag}(?=\\s)[^>]*>`, "g"))].map(([match]) =>
    Object.fromEntries([...match.matchAll(/([\w:-]+)="([^"]*)"/g)]
      .map(([, key, value]) => [key, value])));
}

function metaTags(html, key) {
  return headTags(html, "meta")
    .filter((tag) => tag.name === key || tag.property === key)
    .map(({ content }) => content);
}

function links(html, rel) {
  return headTags(html, "link").filter((tag) => tag.rel === rel);
}

function jsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, data]) => JSON.parse(data));
}

async function asset(path, contentType) {
  const { pathname, search } = new URL(path, base);
  const response = await get(pathname + search);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), contentType);
  return Buffer.from(await response.arrayBuffer());
}

function pngDimensions(bytes) {
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("public HTML gives crawlers unique, consistent canonical and share metadata", async () => {
  const titles = new Set();
  const descriptions = new Set();

  for (const { path, title: expectedTitle, article } of pages) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const head = html.split("</head>", 1)[0];
    const title = one([...head.matchAll(/<title>([^<]+)<\/title>/g)], path)[1];
    const description = one(metaTags(html, "description"), path);
    const meta = (key) => one(metaTags(html, key), `${path} ${key}`);

    if (article) assert.equal(title, `${article.title.replace(/\.$/, "")} | ${article.author}`);
    else assert.match(title, expectedTitle);
    assert.ok(description.trim());
    if (article) {
      assert.equal(description, article.description
        .replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;")
        .replaceAll("<", "&lt;").replaceAll(">", "&gt;"));
    }
    // Next 15 serializes the homepage canonical and Open Graph URL as the bare origin.
    const documentUrl = path === "/" ? canonical : canonical + path;
    assert.equal(one(links(html, "canonical"), path).href, documentUrl);
    assert.equal(meta("og:url"), documentUrl);
    assert.equal(meta("og:type"), article ? "article" : "website");
    assert.equal(meta("og:title"), title);
    assert.equal(meta("og:description"), description);
    assert.equal(meta("og:image:width"), "1200");
    assert.equal(meta("og:image:height"), "630");
    assert.match(meta("og:image:alt"), /Damilola Oduronbi/);
    assert.equal(meta("og:image"), imageOrigin + "/social-card.png");
    assert.equal(meta("twitter:card"), "summary_large_image");
    assert.equal(meta("twitter:title"), title);
    assert.equal(meta("twitter:description"), description);
    assert.equal(meta("twitter:image"), meta("og:image"));
    assert.equal(meta("twitter:image:alt"), meta("og:image:alt"));
    assert.ok(metaTags(html, "robots").every((value) => !value.includes("noindex")));
    titles.add(title);
    descriptions.add(description);

    const data = jsonLd(html);
    if (path === "/") {
      const graph = one(data, "home JSON-LD");
      assert.equal(graph["@context"], "https://schema.org");
      const [person, website] = graph["@graph"];
      assert.equal(person["@type"], "Person");
      assert.equal(person.name, "Damilola Oduronbi");
      assert.deepEqual(person.sameAs, ["https://www.linkedin.com/in/doduronbi/", "https://github.com/oracleot"]);
      assert.equal(website["@type"], "WebSite");
      assert.equal(website.url, canonical + "/");
      assert.equal(website.publisher["@id"], person["@id"]);
    } else if (article) {
      const posting = one(data, path);
      assert.equal(posting["@context"], "https://schema.org");
      assert.equal(posting["@type"], "BlogPosting");
      assert.equal(posting.headline, article.title);
      assert.equal(posting.author.name, article.author);
      assert.equal(posting.mainEntityOfPage, canonical + path);
      assert.equal(posting.datePublished, undefined);
    } else {
      assert.deepEqual(data, []);
    }
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test("favicon, Apple touch icon and the share card serve valid sizes and media types", async () => {
  const html = await (await get("/")).text();
  const favicon = one(links(html, "icon"), "favicon link");
  assert.equal(favicon.href, "/favicon.ico");
  const ico = await asset(favicon.href, /^image\/(x-icon|vnd\.microsoft\.icon)/);
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)], [0, 1, 3]);

  const sizes = [16, 32, 48];
  for (const [index, size] of sizes.entries()) {
    const entry = 6 + 16 * index;
    assert.deepEqual([ico[entry], ico[entry + 1]], [size, size]);
    assert.equal(ico.readUInt16LE(entry + 6), 32);
    const dataSize = ico.readUInt32LE(entry + 8);
    const offset = ico.readUInt32LE(entry + 12);
    assert.ok(offset + dataSize <= ico.length);
    assert.equal(ico.readInt32LE(offset + 4), size);
    assert.equal(ico.readInt32LE(offset + 8), 2 * size);
  }
  const apple = one(links(html, "apple-touch-icon"), "Apple touch icon link");
  assert.equal(apple.sizes, "180x180");
  assert.equal(new URL(apple.href, base).pathname, "/apple-icon.png");
  assert.deepEqual(pngDimensions(await asset(apple.href, /^image\/png/)), [180, 180]);
  const social = one(metaTags(html, "og:image"), "social share image");
  assert.deepEqual(pngDimensions(await asset(social, /^image\/png/)), [1200, 630]);
});

test("robots and sitemap advertise only canonical public routes", async () => {
  const sitemap = await get("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
  const xml = await sitemap.text();
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.deepEqual(urls.sort(), pages.map(({ path }) => canonical + path).sort());

  const robots = await get("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type"), /^text\/plain/);
  assert.match(await robots.text(), /^User-Agent: \*\nAllow: \/\n\nSitemap: https:\/\/www\.doduronbi\.com\/sitemap\.xml\n$/);
});

test("draft URLs are absent in production and noindexed with no share metadata in preview", async () => {
  const preview = process.env.SEO_TEST_DRAFT_VISIBLE === "1";
  const writing = await (await get("/writing")).text();
  for (const path of draftPaths) {
    const response = await get(path);
    assert.equal(response.status, preview ? 200 : 404, path);
    assert.equal(writing.includes(`href="${path}"`), preview, path);
    if (preview) {
      const html = await response.text();
      const robots = one(metaTags(html, "robots"), path).split(",").map((item) => item.trim());
      assert.deepEqual(robots.sort(), ["nofollow", "noindex"]);
      assert.deepEqual(links(html, "canonical"), []);
      assert.deepEqual(metaTags(html, "og:image"), []);
      assert.deepEqual(metaTags(html, "twitter:card"), []);
      assert.deepEqual(jsonLd(html), []);
    }
  }
});

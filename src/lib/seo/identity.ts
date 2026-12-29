import { canonicalUrl, siteName } from "./site";

export const person = {
  "@type": "Person",
  "@id": canonicalUrl("/#person"),
  name: siteName,
  url: canonicalUrl("/"),
  sameAs: ["https://www.linkedin.com/in/doduronbi/", "https://github.com/oracleot"],
};

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    person,
    {
      "@type": "WebSite",
      "@id": canonicalUrl("/#website"),
      url: canonicalUrl("/"),
      name: siteName,
      publisher: { "@id": person["@id"] },
    },
  ],
};

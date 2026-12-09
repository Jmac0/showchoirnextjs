import { GetServerSideProps } from "next";

import { getPageData, getVenueData } from "@/src/lib/contentfulClient";
import { SITE_URL as BASE_URL } from "@/src/lib/structuredData";

// Pages search engines are told not to list (the noindex rules in
// next.config.js) - e.g. "Login" is in Contentful's menu, but it doesn't
// belong in the sitemap. Keep in step with next.config.js
const PRIVATE_PATHS = ["auth/", "register/", "members/", "account/"];

function generateSitemap(slugs: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${BASE_URL}/</loc>
  </url>
  ${slugs
    .map(
      (slug) => `<url>
    <loc>${BASE_URL}/${slug}</loc>
  </url>`
    )
    .join("\n  ")}
</urlset>`;
}

// this page has no UI of its own - getServerSideProps writes the XML
// response directly and the component is never rendered
export default function Sitemap() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const pageResponse = await getPageData();
  const venueResponse = await getVenueData();

  const pageSlugs = pageResponse.items
    .map((item) => item.fields.slug)
    .filter((slug) => !PRIVATE_PATHS.some((path) => slug.startsWith(path)));
  const venueSlugs = venueResponse.items.map(
    (venue) => `venues/${venue.fields.slug}`
  );

  // Pages built in the code rather than in Contentful, so Google is told
  // about them too
  const codePages = ["walton"];

  const sitemap = generateSitemap([...pageSlugs, ...venueSlugs, ...codePages]);

  res.setHeader("Content-Type", "text/xml");
  res.write(sitemap);
  res.end();

  return { props: {} };
};

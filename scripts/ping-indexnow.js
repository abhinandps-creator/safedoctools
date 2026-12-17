// Submit the public URLs in sitemap.xml to IndexNow after deploying them.
// Usage: node scripts/ping-indexnow.js
// The key file must be publicly reachable at the configured SITE_ORIGIN.
const SITE_ORIGIN = (process.env.SITE_ORIGIN || "https://safedoctools.online").replace(/\/$/, "");
const KEY = process.env.INDEXNOW_KEY || "9f3a7c2e6b1d4a8f0c5e9b2d7a6f1c83";
const KEY_LOCATION = process.env.INDEXNOW_KEY_LOCATION || `${SITE_ORIGIN}/${KEY}.txt`;

async function main() {
  const sitemapResponse = await fetch(`${SITE_ORIGIN}/sitemap.xml`);
  if (!sitemapResponse.ok) throw new Error(`Could not fetch sitemap: HTTP ${sitemapResponse.status}`);
  const xml = await sitemapResponse.text();
  const urls = [...xml.matchAll(/<loc>\s*(https?:\/\/[^<]+)\s*<\/loc>/gi)].map(match => match[1].trim());
  if (!urls.length) throw new Error("No URLs found in sitemap.xml");

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_ORIGIN).host,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls
    })
  });
  if (![200, 202].includes(response.status)) {
    const body = await response.text();
    throw new Error(`IndexNow submission failed: HTTP ${response.status} ${body}`);
  }
  console.log(`IndexNow accepted submission for ${urls.length} URLs (HTTP ${response.status}).`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

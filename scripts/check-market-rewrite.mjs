import assert from "node:assert/strict";
import marketRewrite from "../netlify/edge-functions/market-rewrite.js";

const googlebotContext = {
  cookies: { get: () => undefined },
  geo: { country: { code: "BE" } },
};

async function run(url, userAgent = "Googlebot") {
  return marketRewrite(
    new Request(url, { headers: { "user-agent": userAgent } }),
    googlebotContext
  );
}

const globalAnswers = await run("https://creativapoeta.be/answers");
assert(globalAnswers instanceof URL);
assert.equal(globalAnswers.href, "https://creativapoeta.be/answers/index.html");

const globalQuery = await run("https://creativapoeta.be/contact?source=test");
assert(globalQuery instanceof URL);
assert.equal(globalQuery.href, "https://creativapoeta.be/contact/index.html?source=test");

const trailingSlash = await run("https://creativapoeta.be/answers/");
assert(trailingSlash instanceof Response);
assert.equal(trailingSlash.status, 301);
assert.equal(trailingSlash.headers.get("location"), "https://creativapoeta.be/answers");

const localeRedirect = await run("https://creativapoeta.be/fr/services/content-writing");
assert(localeRedirect instanceof Response);
assert.equal(localeRedirect.status, 301);
assert.equal(
  localeRedirect.headers.get("location"),
  "https://fr.creativapoeta.be/services/content-writing"
);

const marketPage = await run("https://fr.creativapoeta.be/services/content-writing");
assert(marketPage instanceof URL);
assert.equal(
  marketPage.href,
  "https://fr.creativapoeta.be/__markets/fr/services/content-writing/index.html"
);

const ignoredSitemap = await run("https://creativapoeta.be/sitemap.xml");
assert.equal(ignoredSitemap, undefined);

const previewPartnership = await run(
  "https://deploy-preview-35--creativapoeta.netlify.app/partnership"
);
assert(previewPartnership instanceof URL);
assert.equal(
  previewPartnership.href,
  "https://deploy-preview-35--creativapoeta.netlify.app/partnership/index.html"
);

const previewTrailingSlash = await run(
  "https://deploy-preview-35--creativapoeta.netlify.app/partnership/"
);
assert(previewTrailingSlash instanceof Response);
assert.equal(previewTrailingSlash.status, 301);
assert.equal(
  previewTrailingSlash.headers.get("location"),
  "https://deploy-preview-35--creativapoeta.netlify.app/partnership"
);

const humanGeoRedirect = await run("https://creativapoeta.be/answers", "Mozilla/5.0");
assert(humanGeoRedirect instanceof Response);
assert.equal(humanGeoRedirect.status, 302);
assert.equal(humanGeoRedirect.headers.get("location"), "https://be.creativapoeta.be/answers");

console.log("Market rewrite checks passed.");

for (const [oldHost, newHost] of [["creativapoeta.com", "creativapoeta.be"], ["www.creativapoeta.com", "creativapoeta.be"], ["be.creativapoeta.com", "be.creativapoeta.be"], ["fr.creativapoeta.com", "fr.creativapoeta.be"], ["nl.creativapoeta.com", "nl.creativapoeta.be"], ["rw.creativapoeta.com", "rw.creativapoeta.be"], ["www.creativapoeta.be", "creativapoeta.be"]]) {
  const result = await run(`https://${oldHost}/art/selection?source=legacy`);
  assert(result instanceof Response);
  assert.equal(result.status, 301);
  assert.equal(result.headers.get("location"), `https://${newHost}/art/selection?source=legacy`);
}
const admin = await run("https://creativapoeta.be/secure-admin-dashboard-2024/cp-art", "Mozilla/5.0");
assert.equal(admin, undefined);
console.log("Domain migration redirects preserve paths, queries and administrator access.");

for (const host of ["creativapoeta.be", "be.creativapoeta.be", "fr.creativapoeta.be", "nl.creativapoeta.be", "rw.creativapoeta.be", "creativapoeta.netlify.app", "deploy-preview-35--creativapoeta.netlify.app"]) {
  for (const path of ["/art", "/art/galerie", "/art/oeuvres/lautre-rive", "/fr/art", "/en/art/selection", "/nl/art/collections", "/rw/art/", "/kiny/art", "/ART", "/%61rt/galerie"]) {
    const result = await run(`https://${host}${path}?source=visibility`, "Mozilla/5.0");
    assert(result instanceof Response);
    assert.equal(result.status, 404, `${host}${path} must remain unpublished`);
    assert.equal(result.headers.get("x-robots-tag"), "noindex, nofollow");
  }
}
const impact = await run("https://be.creativapoeta.be/impact");
assert(impact instanceof URL);
assert.equal(impact.pathname, "/__markets/be/impact/index.html");
assert.equal(await run("https://creativapoeta.be/secure-admin-dashboard-2024/cp-art"), undefined);
console.log("Hosted Art pages are hidden; Impact and private administration remain available.");

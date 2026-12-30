import {
  cpSync,
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const out = new URL("_site/", root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const file of ["index.html", "assets"]) {
  cpSync(new URL(file, root), new URL(file, out), { recursive: true });
}
const { generateSEO } = await import("./seo.mjs");
const url = generateSEO(process.argv[2], out);
const read = (file) => readFileSync(new URL(file, out), "utf8");
const html = read("index.html");
assert.equal(html.match(/rel="canonical"/g)?.length, 1);
assert(html.includes('rel="canonical" href="' + url + '"'));
assert(html.includes('property="og:url" content="' + url + '"'));
assert.equal(
  JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  ).url,
  url,
);
assert(read("sitemap.xml").includes("<loc>" + url + "</loc>"));
assert(read("robots.txt").includes(url + "sitemap.xml"));
writeFileSync(new URL(".nojekyll", out), "");
console.log("Publicação validada para", url);
const store = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(store.logo, url + "assets/img/marca/logo.svg");
assert(read("assets/img/marca/logo.svg").includes("<svg"));

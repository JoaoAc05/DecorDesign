import { readFileSync, writeFileSync } from "node:fs";
export function generateSEO(address, root) {
  const base = new URL(address);
  if (
    base.protocol !== "https:" ||
    base.search ||
    base.hash ||
    base.username ||
    base.password
  )
    throw Error("Informe a URL pública HTTPS da pasta do site.");
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const file = (name) => new URL(name, root);
  const html = readFileSync(file("index.html"), "utf8");
  const slug = base.href;
  const image = slug + "assets/img/ambientes/sala.webp";
  let content = html.replace(/<!-- SEO-URL -->[\s\S]*?<!-- FIM-URL -->/g, "");
  content = content.replace(
    "</head>",
    `<!-- SEO-URL -->
<link rel="canonical" href="${slug}">
<meta property="og:url" content="${slug}">
<meta property="og:image" content="${image}">
<meta property="og:image:alt" content="Sala com parede de efeito decorativo · Decor Design">
<meta name="twitter:image" content="${image}">
<!-- FIM-URL -->
</head>`,
  );
  content = content.replace(
    /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,
    (_, a, data, b) =>
      a +
      JSON.stringify(
        {
          ...JSON.parse(data),
          url: slug,
          image,
          logo: slug + "assets/img/marca/logo.svg",
        },
        null,
        2,
      ) +
      b,
  );
  writeFileSync(file("index.html"), content);
  writeFileSync(
    file("robots.txt"),
    "User-agent: *\nAllow: /\nSitemap: " + slug + "sitemap.xml\n",
  );
  writeFileSync(
    file("sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${slug}</loc></url></urlset>`,
  );

  return slug;
}

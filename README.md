# DecorDesign

Site da Decor Design de Marcelândia, MT, com catálogo por fabricante, simulador de pintura e balde interativo em Three.js.

## Desenvolvimento

Abra index.html ou execute `python -m http.server 8000` na raiz. O simulador usa imagens locais incorporadas ao abrir via file://.

## Publicação

Mantenha index.html, assets, scripts e .github na raiz da branch main. Selecione GitHub Actions em Settings → Pages → Build and deployment → Source. O fluxo pages.yml pode ser executado manualmente ou por push na main.

O build usa a URL fornecida pelo GitHub Pages para gerar a URL canônica, dados estruturados, robots.txt e sitemap.xml. A pasta _site é temporária.

Para validar localmente, execute `node scripts/build.mjs https://joaoac05.github.io/DecorDesign/`. Se usar domínio próprio, substitua a URL pelo endereço final.

## Manutenção

O telefone e os links estão em index.html e assets/js/app.js. O crédito do desenvolvedor tem contato independente. As cores são referências ilustrativas. As licenças das fontes e do Three.js estão nas respectivas pastas de assets.

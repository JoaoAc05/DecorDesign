const $ = (id) => document.getElementById(id),
  wa = (t) =>
    "https://wa.me/5566999448689?text=" +
    encodeURIComponent(
      "Olá! Gostaria de consultar " + t + " na Decor Design Marcelândia.",
    );
const names =
  "Linho Antigo|Tubarão Branco|Algodão Egípcio|Avelã|Azul Petróleo|Cinza Escuro|Cinza Puro|Crômio|Elefante|Esmeralda|Grafite|Marrom Imperial|Mousse de Café|Rosé Gold|Rubi|Acrópole|Algodão Egípcio|Amarelo|Ametista|Avelã|Baby Blue|Baby Rosé|Bronze|Chocolate|Crômio|Diamante Negro|Elefante|Laranja|Lilás|Minério de Ônix|Off White|Ouro|Poeira de Jade|Prata Nobre|Rosé Gold|Rubi Marsala|Safira Escuro|Safira|Tiffany|Tubarão Branco|Vermelho Paixão|Véu|Branca|Bruma Natural|Cinza Natural|Algodão Natural".split(
    "|",
  );
const firstHighlight = cores.length;
const highlights = destaques.map(([name, code, hex], offset) => {
  names.push(name);
  cores.push(["9-" + code, hex]);
  return firstHighlight + offset;
});
const catalog = [...highlights, ...Array.from({length: firstHighlight}, (_, i) => i)];
const products = {2:"Efeito brilhante",3:"Efeito rústico",9:"Pintura lisa"};
const nav = $("nav");
function toggleMenu(open) {
  nav.classList.toggle("open", open);
  $("menu").setAttribute("aria-expanded", String(open));
}
$("menu").onclick = () => toggleMenu(!nav.classList.contains("open"));
nav.onclick = () => toggleMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});
$("unlock").onclick = () => {
  const active = $("unlock").parentElement.classList.toggle("interactive");
  $("unlock").setAttribute("aria-pressed", String(active));
  $("unlock").textContent = active ? "Bloquear mapa" : "Interagir com o mapa";
};

const title = (i) => names[i] + (i >= firstHighlight ? " · " + destaques[i - firstHighlight][1] : "") + " · " + products[cores[i][0][0]],
  norm = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
let chosen = 9;
const pageSize = 12;
const suggestions = ["Linho Antigo", "Rosé Gold", "Bronze", "Esmeralda", "Azul Petróleo", "Grafite"];
const selection = [...highlights, ...suggestions.map(name => names.indexOf(name))];
let currentPage = 0;
function palette(page = 0) {
  const q = norm($("query").value.trim());
  const line = $("line");
  const featured = !q && line.value === "top";
  const matches = featured ? selection : catalog.filter(i => {
    const code = destaques[i - firstHighlight]?.[1] || "";
    return q ? norm(names[i] + " " + code).includes(q) : cores[i][0][0] === line.value;
  });
  const count = Math.ceil(matches.length / pageSize);
  currentPage = Math.max(0, Math.min(page, count - 1));
  const start = currentPage * pageSize;
  $("pages").hidden = count <= 1;
  $("previous").disabled = currentPage === 0;
  $("next").disabled = currentPage >= count - 1;
  $("page-number").textContent = count ? (currentPage + 1) + " de " + count : "";
  $("palette-title").textContent = q ? "Resultados em todas as linhas"
    : featured ? "As mais pedidas" : line.selectedOptions[0].textContent;
  $("palette").classList.toggle("featured", featured);
  $("palette").innerHTML = matches.slice(start, start + pageSize).map((i, position) => {
    const [key, hex] = cores[i];
    const code = destaques[i - firstHighlight]?.[1] || "";
    if (code) {
      return `<button data-i="${i}" aria-label="Simular ${title(i)}">
        <span class="sample" style="background:${hex}"></span>
        <strong>${names[i]}</strong><span class="reference">${code} · Pintura lisa</span>
        <span class="simulate">Simular →</span></button>`;
    }
    const heading = featured && position === highlights.length
      ? '<h3 class="more-tones">Outros tons para experimentar</h3>' : "";
    return `${heading}<button data-i="${i}" aria-label="Simular ${title(i)}">
      <img loading="lazy" alt="" src="assets/img/cores/${key}.webp">
      ${names[i]}${q || featured ? `<span class="reference">${products[key[0]]}</span>` : ""}
    </button>`;
  }).join("") || "Nenhuma cor encontrada.";
}
function changePage(step) {
  palette(currentPage + step);
  $("palette-title").scrollIntoView({block: "start"});
  $("palette").querySelector("button")?.focus({preventScroll: true});
}
$("previous").onclick = () => changePage(-1);
$("next").onclick = () => changePage(1);
$("query").oninput = () => palette();
$("line").onchange = () => {
  $("query").value = "";
  palette();
};
palette();
$("palette").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) {
    choose(+b.dataset.i);
    location.hash = "simulador";
  }
};
$("color").innerHTML = catalog
  .map((i) => `<option value="${i}">${title(i)}</option>`)
  .join("");
$("color").onchange = (e) => choose(+e.target.value);
function swatches(id, items) {
  $(id).innerHTML = items
    .map(
      (i) =>
        `<button aria-label="${names[i]}" title="${names[i]}" data-i="${i}" style="background-color:${cores[i][1]}"></button>`,
    )
    .join("");
  $(id).onclick = (e) => {
    if (e.target.tagName == "BUTTON") choose(+e.target.dataset.i);
  };
}
swatches("dots", [9, 0, 13, 4, 10]);
swatches("quick", highlights);
function choose(i) {
  chosen = i;
  if (simReady) material();
  $("quote").href = wa((i >= firstHighlight ? "a pigmentação na cor " : "uma cor próxima à referência ") + title(i) + " (" + cores[i][1] + ")");
  $("color").value = i;
  if ([9, 0, 13, 4, 10].includes(i)) {
    $("hero").style.backgroundImage =
      "url(assets/img/ambientes/" + cores[i][0] + ".webp)";
    $("tone").textContent = names[i];
    for (let b of $("dots").children)
      b.classList.toggle("active", b.dataset.i == i);
  }
  for (let b of $("quick").children)
    b.classList.toggle("active", b.dataset.i == i);
  if (simReady) paint();
}

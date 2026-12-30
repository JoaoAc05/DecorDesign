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

const title = (i) => names[i] + " · " + products[cores[i][0][0]],
  norm = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
let chosen = 9;
function palette() {
  const q = norm($("query").value);
  $("palette").innerHTML =
    cores
      .map(([k], i) =>
        (q ? norm(names[i]).includes(q) : k[0] == $("line").value)
          ? `<button data-i="${i}"><img loading=lazy alt="" src="assets/img/cores/${k}.webp">${q ? title(i) : names[i]}</button>`
          : "",
      )
      .join("") || "Nenhuma cor encontrada.";
}
$("query").oninput = palette;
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
$("color").innerHTML = names
  .map((n, i) => `<option value="${i}">${title(i)}</option>`)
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
swatches("quick", [9, 0, 13, 4, 10, 14, 15]);
function choose(i) {
  chosen = i;
  if (simReady) material();
  $("quote").href = wa("uma cor próxima à referência " + title(i) + " (" + cores[i][1] + ")");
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

const cv = $("photo"),
  ctx = cv.getContext("2d", { willReadFrequently: true });
let w,
  h,
  source,
  mask,
  historyList = [],
  mode = 0,
  seed = -1,
  original = false,
  last,
  version = 0;
let lum,
  edge,
  pattern,
  stamp = 0;
function analyze() {
  const d = source.data,
    n = w * h;
  lum = new Float32Array(n);
  edge = new Float32Array(n);
  for (let i = 0; i < n; i++)
    lum[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1; i < (y + 1) * w - 1; i++) {
      const a = lum[i - w - 1],
        b = lum[i - w + 1],
        c = lum[i + w - 1],
        f = lum[i + w + 1];
      edge[i] =
        Math.hypot(
          b + f - a - c + 2 * (lum[i + 1] - lum[i - 1]),
          c + f - a - b + 2 * (lum[i + w] - lum[i - w]),
        ) * 0.25;
    }
}
function material() {
  let key = cores[chosen][0],
    id = ++stamp;
  pattern = null;
  const textured = !key.startsWith("9-");
  $("finish").hidden = !textured;
  if (!textured) return;
  let im = new Image();
  im.onload = () => {
    if (id !== stamp) return;
    let tile = document.createElement("canvas");
    tile.width = tile.height = 512;
    let tc = tile.getContext("2d");
    tc.drawImage(im, 0, 0, 512, 512);
    let pixels = tc.getImageData(0, 0, 512, 512).data;
    let noise = new Float32Array(512 * 512),
      mean = 0;
    for (let i = 0; i < noise.length; i++)
      mean += noise[i] =
        pixels[i * 4] * 0.3 +
        pixels[i * 4 + 1] * 0.59 +
        pixels[i * 4 + 2] * 0.11;
    mean /= noise.length;
    for (let i = 0; i < noise.length; i++) noise[i] -= mean;
    pattern = noise;
    paint();
  };
  im.src = offline ? samples[key] : `assets/img/cores/${key}.webp`;
}
$("strength").oninput = () => {
  $("amount").value = $("strength").value + "%";
  paint();
};
// Combina luz difusa e detalhes locais, sem aplicar a textura do acabamento.
let demoRoom = false;
function smoothLight() {
  const light = new Float32Array(lum.length);
  // Só a área selecionada contribui para a iluminação.
  const stride = w + 1;
  const sum = new Float64Array(stride * (h + 1));
  const area = new Uint32Array(sum.length);
  for (let y = 0; y < h; y++) {
    let value = 0, pixels = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x, pos = (y + 1) * stride + x + 1;
      if (mask[i]) {
        value += lum[i];
        pixels++;
      }
      sum[pos] = sum[pos - stride] + value;
      area[pos] = area[pos - stride] + pixels;
    }
  }
  const radius = Math.max(3, Math.round(Math.min(w, h) / 28));
  const near = Math.max(1, Math.round(radius / 5));
  function average(x, y, r) {
    const top = Math.max(0, y - r) * stride;
    const bottom = Math.min(h, y + r + 1) * stride;
    const a = Math.max(0, x - r), b = Math.min(w, x + r + 1);
    const total = sum[bottom+b] - sum[bottom+a] - sum[top+b] + sum[top+a];
    const n = area[bottom+b] - area[bottom+a] - area[top+b] + area[top+a];
    return total / n;
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      const diffuse = average(x, y, radius);
      const local = average(x, y, near);
      if (demoRoom) {
        const u = x / w;
        const daylight = 85 + 24 * u - 16 * Math.exp(-u * 15)
          + 18 * Math.exp((u - 0.92) * 12);
        light[i] = 0.65 * daylight + 0.27 * diffuse + 0.06 * local + 0.02 * lum[i];
      } else {
        light[i] = 0.67 * diffuse + 0.26 * local + 0.07 * lum[i];
      }
    }
  }
  return light;
}

function paint() {
  if (!source) return;
  if (original) {
    ctx.putImageData(source, 0, 0);
    return;
  }
  let rgb = cores[chosen][1]
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16)),
    out = new ImageData(new Uint8ClampedArray(source.data), w, h),
    d = out.data;
  const smooth = cores[chosen][0].startsWith("9-");
  const lighting = smooth ? smoothLight() : lum;
  const hist = new Uint32Array(256);
  let count = 0;
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) {
      hist[Math.round(lighting[i])]++;
      count++;
    }
  let ref = 0,
    left = count * 0.63;
  while (left > 0 && ref < 255) {
    left -= hist[ref];
    if (left > 0) ref++;
  }
  const intensity = $("strength").value / 100,
    scale = 750 / Math.max(w, h);
  function mirror(x) {
    let t = Math.floor(x * scale) % 1024;
    return t < 512 ? t : 1023 - t;
  }
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) {
      let p = i * 4,
        l = lighting[i],
        v = !smooth && pattern
          ? pattern[mirror(Math.floor(i / w)) * 512 + mirror(i % w)] * intensity
          : 0;
      let ratio = (l + 14) / (ref + 14),
        alpha =
          mask[i - 1] + mask[i + 1] + mask[i + w] + mask[i - w] < 4 ? 0.82 : 1;
      for (let k = 0; k < 3; k++) {
        let base = rgb[k] + v;
        let value =
          l < ref
            ? base * ratio
            : base + (l - ref) * (0.42 + (0.58 * (255 - base)) / 190);
        if (smooth && base > 225) value *= 1 - (base - 225) / 600;
        d[p + k] += alpha * (value - d[p + k]);
      }
    }
  ctx.putImageData(out, 0, 0);
}
function load(src, demo = false) {
  let img = new Image(),
    v = ++version;
  img.onload = () => {
    if (!demo) URL.revokeObjectURL(src);
    if (v != version) return;
    let s = Math.min(1, 1400 / Math.max(img.width, img.height));
    w = cv.width = Math.round(img.width * s);
    h = cv.height = Math.round(img.height * s);
    ctx.drawImage(img, 0, 0, w, h);
    source = ctx.getImageData(0, 0, w, h);
    demoRoom = demo;
    analyze();
    mask = new Uint8Array(w * h);
    historyList = [];
    seed = -1;
    tool(0);
    show(false);
    if (demo) {
      const cut = document.createElement("canvas");
      cut.width = w;
      cut.height = h;
      let m = cut.getContext("2d");
      m.scale(w / 600, h / 375);
      m.fill(
        new Path2D(
          "M17 0H551V299H528V272H508V299H506V269L485 260L475 258L440 259L441 257L367 258L353 261L349 221L346 219H316L317 213L298 215L268 213L238 215L236 219L174 217L172 204L149 213L120 215L99 209L103 219Q85 214 44 230L47 267L35 274V299H17Z",
        ),
      );
      m.clearRect(35, 100, 3, 174);
      m.clearRect(33, 107, 37, 27);
      m.clearRect(494, 247, 48, 3);
      m.clearRect(518, 250, 2, 23);
      m.clearRect(510, 241, 23, 6);
      const alpha = m.getImageData(0, 0, w, h).data;
      mask = mask.map((_, i) => (alpha[4 * i + 3] > 127 ? 1 : 0));
      paint();
    }
  };
  img.onerror = () => {
    if (!demo) URL.revokeObjectURL(src);
    alert("Não foi possível abrir a foto. Use um arquivo JPG ou PNG.");
  };
  img.src = src;
}
function fill(start, t) {
  const d = source.data,
    q = new Int32Array(w * h),
    seen = new Uint8Array(w * h);
  let head = 0,
    end = 0,
    limit = 10 + t * 0.64;
  const cr = (i) => (d[4 * i] - lum[i]) / (lum[i] + 45),
    cb = (i) => (d[4 * i + 2] - lum[i]) / (lum[i] + 45);
  const sr = cr(start),
    sb = cb(start),
    sl = lum[start];
  function add(i, from) {
    if (seen[i]) return;
    if (i !== start) {
      if (
        (edge[i] > limit &&
          edge[i] +
            (edge[i - 1] || 0) +
            (edge[i + 1] || 0) +
            (edge[i + w] || 0) +
            (edge[i - w] || 0) >
            limit * 3.8) ||
        Math.abs(lum[i] - lum[from]) > limit * 0.72
      )
        return;
      let chroma = Math.hypot(cr(i) - sr, cb(i) - sb);
      if (
        chroma > 0.046 + t * 0.0033 ||
        Math.abs(lum[i] - sl) > 19 + t * 1.85 ||
        lum[i] < sl * Math.max(0.1, 0.52 - t * 0.005)
      )
        return;
    }
    seen[i] = 1;
    mask[i] = 1;
    q[end++] = i;
  }
  add(start, start);
  while (head < end) {
    let i = q[head++];
    if (i % w) add(i - 1, i);
    if (i % w < w - 1) add(i + 1, i);
    if (i >= w) add(i - w, i);
    if (i < w * (h - 1)) add(i + w, i);
  }
  // Fill only enclosed pinholes from surface grain. Keep larger object silhouettes.
  const visited = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] || visited[i]) continue;
    head = 0;
    end = 1;
    q[0] = i;
    visited[i] = 1;
    let border = false;
    while (head < end) {
      let j = q[head++];
      if (j < w || j >= w * (h - 1) || j % w === 0 || j % w === w - 1) {
        border = true;
        continue;
      }
      for (let k of [j - 1, j + 1, j - w, j + w])
        if (!mask[k] && !visited[k]) {
          visited[k] = 1;
          q[end++] = k;
        }
    }
    if (!border && end < Math.max(12, w * h * 0.00013))
      for (let a = 0; a < end; a++) mask[q[a]] = 1;
  }
  paint();
}
const ring = $("ring"),
  sizes = [32, 46, 46];
function radius() {
  return Math.ceil((+$("range").value * w) / 2000);
}
function preview(e) {
  if (!source) return;
  let rect = cv.getBoundingClientRect(),
    diameter = (radius() * 2 * rect.width) / w;
  $("num").value = mode ? Math.round(diameter) + " px" : $("range").value;
  $("swatchSize").hidden = !mode;
  $("swatchSize").style.width = $("swatchSize").style.height = diameter + "px";
  ring.hidden = !mode;
  cv.style.cursor = mode ? "none" : "crosshair";
  if (!mode) return;
  let x = e ? e.clientX - rect.left : rect.width / 2,
    y = e ? e.clientY - rect.top : rect.height / 2;
  Object.assign(ring.style, {
    width: diameter + "px",
    height: diameter + "px",
    left: x + "px",
    top: y + "px",
    background: mode === 2 ? "#ff583d42" : cores[chosen][1] + "66",
  });
}
cv.addEventListener("pointermove", preview);
cv.addEventListener("pointerdown", preview);
cv.addEventListener("pointerleave", () => (ring.hidden = true));
window.addEventListener("resize", () => preview());
function tool(m) {
  mode = m;
  $("range").value = sizes[m];
  preview();
  seed = -1;
  last = null;
  [...$("tools").children].forEach((b, i) => b.classList.toggle("on", i == m));
  $("scale").textContent = m ? "Diâmetro" : "Tolerância";
}
for (let m = 0; m < 3; m++) $("tools").children[m].onclick = () => tool(m);
$("range").oninput = () => {
  sizes[mode] = +$("range").value;
  preview();
  if (seed >= 0) {
    mask = historyList.at(-1).slice();
    fill(seed, +$("range").value);
  }
};
function point(e) {
  let b = cv.getBoundingClientRect();
  return [
    Math.max(
      0,
      Math.min(w - 1, Math.floor(((e.clientX - b.left) * w) / b.width)),
    ),
    Math.max(
      0,
      Math.min(h - 1, Math.floor(((e.clientY - b.top) * h) / b.height)),
    ),
  ];
}
function brush(pos) {
  let [x, y] = pos,
    r = radius(),
    [a, b] = last || pos,
    n = Math.ceil(Math.hypot(a - x, b - y) / Math.max(1, r / 2)) || 1;
  for (let j = 1; j <= n; j++) {
    let cx = Math.round(a + ((x - a) * j) / n),
      cy = Math.round(b + ((y - b) * j) / n);
    for (let v = Math.max(0, cy - r); v <= Math.min(h - 1, cy + r); v++) {
      let dx = Math.floor(Math.sqrt(r * r - (cy - v) ** 2));
      mask.fill(
        mode == 1 ? 1 : 0,
        v * w + Math.max(0, cx - dx),
        v * w + Math.min(w, cx + dx + 1),
      );
    }
  }
  last = pos;
  paint();
}
cv.onpointerdown = (e) => {
  if (!source) return;
  show(false);
  historyList.push(mask.slice());
  if (historyList.length > 10) historyList.shift();
  let p = point(e);
  if (!mode) {
    seed = p[0] + p[1] * w;
    fill(seed, +$("range").value);
  } else {
    cv.setPointerCapture(e.pointerId);
    last = null;
    brush(p);
  }
};
cv.onpointermove = (e) => {
  if (mode && last && cv.hasPointerCapture(e.pointerId)) brush(point(e));
};
cv.onlostpointercapture = () => (last = null);
$("undo").onclick = () => {
  seed = -1;
  if (historyList.length) {
    mask = historyList.pop();
    show(false);
  }
};
function show(v) {
  original = v;
  $("compare").textContent = v ? "Ver pintura" : "Ver original";
  paint();
}
$("compare").onclick = () => show(!original);
$("save").onclick = () => {
  show(false);
  let a = document.createElement("a");
  a.href = cv.toDataURL("image/jpeg", 0.94);
  a.download = "Decor Design - " + title(chosen) + ".jpg";
  a.click();
};
$("file").onchange = (e) => {
  if (e.target.files.length) load(URL.createObjectURL(e.target.files[0]));
  e.target.value = "";
};
const offline = location.protocol === "file:";
let simReady = false;
function startSimulator() {
  if (simReady) return;
  simReady = true;
  material();
  if (!version) $("reset").click();
}
$("reset").onclick = () =>
  load(offline ? roomURL : "assets/img/ambientes/sala.webp", true);
choose(9);

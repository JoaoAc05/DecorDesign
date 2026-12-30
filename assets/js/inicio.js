// Adia o processamento até o componente se aproximar da tela.
function near(element, margin, run) {
  if (!("IntersectionObserver" in window)) return run();
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      run();
    },
    { rootMargin: margin + "px" },
  );
  observer.observe(element);
}

function script(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.head.append(el);
  });
}

// Apenas file:// precisa das imagens em base64 para a exportação do Canvas.
const imagesReady = offline
  ? script("assets/js/imagens-locais.js")
  : Promise.resolve();
near($("simulador"), 350, () => imagesReady.then(startSimulator));
const mapFrame = document.querySelector(".map iframe");
near(mapFrame, 300, () => {
  mapFrame.src = mapFrame.dataset.src;
});

const bucket = $("model");
let initialRotation = 0,
  dragStart = 0,
  loading = false;
async function enable3D() {
  if (loading) return;
  loading = true;
  try {
    await Promise.all([imagesReady, script("assets/vendor/three.js")]);
    await script("assets/js/model.js");
  } catch {
    loading = false;
  }
}
// Preserva o primeiro gesto enquanto o WebGL carrega.
bucket.addEventListener("pointerdown", (event) => {
  if (bucket.dataset.ready) return;
  dragStart = event.clientX;
  bucket.setPointerCapture(event.pointerId);
  enable3D();
});
bucket.addEventListener("pointermove", (event) => {
  if (bucket.dataset.ready || !bucket.hasPointerCapture(event.pointerId))
    return;
  initialRotation += (event.clientX - dragStart) * 0.012;
  dragStart = event.clientX;
});
bucket.addEventListener("keydown", (event) => {
  if (bucket.dataset.ready || !["ArrowLeft", "ArrowRight"].includes(event.key))
    return;
  event.preventDefault();
  initialRotation += event.key === "ArrowRight" ? 0.25 : -0.25;
  enable3D();
});
bucket.addEventListener("focus", enable3D, { once: true });
bucket.addEventListener("pointerenter", enable3D, { once: true });
for (const type of ["wheel", "touchstart", "scroll"]) {
  window.addEventListener(type, enable3D, { once: true, passive: true });
}
if (scrollY || location.hash) enable3D();

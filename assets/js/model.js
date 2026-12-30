(() => {
  if (!window.THREE) return;
  const T = THREE,
    box = document.querySelector("#model"),
    logo = new Image();
  logo.onload = () => {
    let r;
    try {
      r = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(29, 1, 0.1, 50),
      g = new T.Group();
    scene.add(g);
    camera.position.set(0, 1.15, 6);
    camera.lookAt(0, 0, 0);
    let surface = document.createElement("canvas");
    surface.width = 3072;
    surface.height = 1024;
    let c = surface.getContext("2d");
    c.fillStyle = "#0b203b";
    c.fillRect(0, 0, 3072, 1024);
    c.fillStyle = "#159b94";
    c.fillRect(0, 820, 3072, 62);
    for (let x of [0, 1536, 3072]) {
      c.drawImage(logo,x-134,145,268,268);
      c.fillStyle="white";
      c.textAlign="center";
      c.font="80px Arial";
      c.fillText("DECOR DESIGN",x,522);
      c.font = "22px Arial";
      c.textAlign = "center";
      c.fillText("C O R E S   •   T E X T U R A S", x, 641);
      c.font = "bold 32px Arial";
      c.fillText("I N S P I R A Ç Ã O", x, 704);
    }
    let tex = new T.CanvasTexture(surface);
    tex.colorSpace = T.SRGBColorSpace;
    function mesh(geo, material, y = 0) {
      let o = new T.Mesh(geo, material);
      o.position.y = y;
      g.add(o);
      return o;
    }
    let black = new T.MeshPhongMaterial({
      color: 0x111113,
      specular: 0x777777,
      shininess: 45,
    });
    mesh(
      new T.CylinderGeometry(1.01, 0.927, 2.05, 128),
      new T.MeshPhongMaterial({ map: tex, specular: 0x555555, shininess: 26 }),
    );
    for (let [rad, h, y] of [
      [1.07, 0.17, 1.04],
      [1.04, 0.05, 1.14],
      [1.025, 0.04, 0.9],
      [0.934, 0.04, -1.02],
    ])
      mesh(new T.CylinderGeometry(rad, rad, h, 128), black, y);
    for (let y of [1.165, 1.12, 0.96, 0.88, -1.04])
      mesh(
        new T.TorusGeometry(
          y < 0 ? 0.92 : y > 0.96 ? 1.03 : 1.05,
          0.016,
          12,
          128,
        ),
        black,
        y,
      ).rotation.x = Math.PI / 2;
    let wire = new T.MeshPhongMaterial({ color: 0x777777, specular: 0xffffff });
    for (let s of [-1, 1]) {
      let pin = mesh(
        new T.CylinderGeometry(0.105, 0.105, 0.115, 32),
        black,
        0.72,
      );
      pin.rotation.z = 1.57;
      pin.position.x = s * 1.02;
    }
    let path = new T.CatmullRomCurve3(
      [
        [-1.07, 0.72, 0],
        [-1.12, 0.22, -0.21],
        [0, -0.56, -1.04],
        [1.12, 0.22, -0.21],
        [1.07, 0.72, 0],
      ].map((p) => new T.Vector3(...p)),
    );
    mesh(new T.TubeGeometry(path, 72, 0.014, 10), wire);
    scene.add(new T.AmbientLight(0xffffff, 1.9));
    for (let [x, y, z, k] of [
      [-4, 2, 3, 2],
      [4, 1, -2, 3],
      [-1, 5, -3, 2],
    ]) {
      let light = new T.DirectionalLight(0xffffff, k);
      light.position.set(x, y, z);
      scene.add(light);
    }
    // Softbox reflections in camera space on the molded plastic
    function studio(mat, amount) {
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 vec3 reflected=reflect(-normalize(vViewPosition),normal);
 float side=reflected.x;
 float boxA=1.-smoothstep(.08,.21,abs(side+.82));
 float boxB=1.-smoothstep(.015,.08,abs(side-.94));
 float gleam=exp(-abs(side+.65)*95.);
 float light=(boxA*.047+boxB*.067+gleam*.035)*smoothstep(-.88,.24,reflected.y+.52)*smoothstep(-.33,.2,reflected.z);
 outgoingLight+=vec3(.95,.98,1.)*light*${amount.toFixed(2)};
 #include <opaque_fragment>`,
        );
      };
      mat.customProgramCacheKey = () => String(amount);
    }
    studio(g.children[0].material, 1);
    studio(black, 1.6);
    for (let i = 0; i < 112; i++) {
      let a = (i * Math.PI) / 56;
      let rib = mesh(new T.BoxGeometry(0.012, 0.086, 0.012), black, 1.05);
      rib.position.set(1.071 * Math.sin(a), 1.05, 1.071 * Math.cos(a));
      rib.rotation.y = a;
    }
    for (let radius of [0.81, 0.85, 0.98])
      mesh(
        new T.TorusGeometry(radius, 0.012, 10, 128),
        black,
        1.169,
      ).rotation.x = Math.PI / 2;
    mesh(new T.TubeGeometry(path, 32, 0.039, 12), black).geometry.setDrawRange(
      13 * 72,
      6 * 72,
    );
    let manual = initialRotation;
    let progress = 0;
    let frame = 0;
    function scrollFrame() {
      frame = 0;
      const rect = box.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight) return;
      const travel = Math.max(
        1,
        rect.height * 0.85,
        (rect.top + scrollY + rect.height / 2) * 0.84,
      );
      const goal = Math.min(1, Math.max(0, scrollY / travel));
      progress =
        Math.abs(goal - progress) < 0.001
          ? goal
          : progress + (goal - progress) * 0.22;
      g.rotation.y = manual + 3.7 * progress;
      g.rotation.x = 0.045 + 0.13 * progress;
      draw();
      if (progress !== goal) scrollTick();
    }
    function scrollTick() {
      if (!frame) frame = requestAnimationFrame(scrollFrame);
    }
    for (const event of ["scroll", "resize", "pageshow"]) {
      window.addEventListener(event, scrollTick, { passive: true });
    }
    scrollTick();
    const fallback = document.getElementById("fallback"),
      hint = document.getElementById("hint");
    function visible(enabled) {
      fallback.hidden = enabled;
      hint.hidden = !enabled;
      r.domElement.hidden = !enabled;
      box.style.cursor = enabled ? "grab" : "default";
    }
    box.append(r.domElement);
    box.dataset.ready = "true";
    r.domElement.addEventListener("webglcontextlost", () => visible(false));
    r.domElement.addEventListener("webglcontextrestored", () => {
      draw();
      visible(true);
    });

    function draw() {
      r.render(scene, camera);
      if (!r.getContext().isContextLost() && !fallback.hidden) visible(true);
    }
    new ResizeObserver(() => {
      let w = box.clientWidth,
        h = box.clientHeight;
      r.setPixelRatio(Math.min(devicePixelRatio, 2));
      r.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    }).observe(box);
    let start = dragStart;
    box.onpointerdown = (e) => {
      box.setPointerCapture(e.pointerId);
      start = e.clientX;
    };
    box.onpointermove = (e) => {
      if (box.hasPointerCapture(e.pointerId)) {
        manual += (e.clientX - start) * 0.012;
        start = e.clientX;
        scrollTick();
      }
    };
    box.tabIndex = 0;
    box.setAttribute("aria-label", "Girar embalagem com as setas");
    box.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        manual += e.key == "ArrowRight" ? 0.25 : -0.25;
        scrollTick();
      }
    };
  };
  logo.src = offline ? labelURL : "assets/img/marca/icon.svg";
})();

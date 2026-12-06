(() => {
const scene = document.querySelector(".scene");
if (scene.dataset.introStarted) return;
scene.dataset.introStarted = "true";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const duration = 7.5;
const camera = document.querySelector("#camera");
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => x * x * (3 - 2 * x);
const vanishingX = 957.5;
const vanishingY = 729;
const layerCount = 7;

// 중심의 깊은 영역에서 바깥으로 깊이 층을 만들고, 한 층 전체가 같이 초점을 잡는다.
const ranked = [...camera.children].map((line, index) => {
  const { x, y, width, height } = line.getBBox();
  const dx = (x + width / 2 - vanishingX) / vanishingX;
  const dy = (y + height / 2 - vanishingY) / vanishingY;
  return { line, index, distance: Math.hypot(dx * .44, dy) };
}).sort((a, b) => a.distance - b.distance);
const layers = Array.from({ length: layerCount }, (_, index) => {
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const first = Math.floor(index * ranked.length / layerCount);
  const last = Math.floor((index + 1) * ranked.length / layerCount);
  const records = ranked.slice(first, last).sort((a, b) => a.index - b.index);
  const lines = records.map(({ line }, lineIndex) => {
    const outline = line.hasAttribute("stroke") && !line.hasAttribute("fill");
    // 원본에서 지정한 색과 투명도는 두고, 투명한 선이 같은 층에서 조금 먼저 나타난다.
    const authoredOpacity = Number(line.getAttribute("opacity") ?? 1);
    const inkOpacity = Number(line.getAttribute(outline ? "stroke-opacity" : "fill-opacity") ?? 1);
    line.style.opacity = "0";
    if (outline) {
      line.setAttribute("pathLength", "1");
      line.style.strokeDasharray = "1 1";
      line.style.strokeDashoffset = "1";
    }
    group.append(line);
    return { line, outline, authoredOpacity, delay: (lineIndex % 61) / 61 * .52 + inkOpacity * .19 };
  });
  group.style.opacity = "0";
  camera.append(group);
  return { group, lines, index, begin: .12 + index * .75, complete: false };
});
let start;
let phase = "drawing";
let photoStart, titleStart;

function drawIntro(seconds) {
  for (const layer of layers) {
    const { group, lines, index, begin } = layer;
    const age = seconds - begin;
    if (age < 0 || layer.complete) continue;
    const progress = clamp(age / 2.8);
    const focus = ease(progress);
    const blur = (4.1 - index * .49) * (1 - focus);
    group.style.opacity = String(ease(clamp(age / 1.35)));
    if (progress < 1) {
      group.style.filter = `blur(${blur.toFixed(2)}px)`;
    } else {
      group.style.filter = "";
      layer.complete = true;
    }
    for (const { line, outline, authoredOpacity, delay } of lines) {
      const portion = ease(clamp((age - delay) / 2.08));
      line.style.opacity = String(portion * authoredOpacity);
      if (outline) line.style.strokeDashoffset = String(1 - portion);
    }
  }
}
const poster = document.querySelector("main");
const viewportFit = document.querySelector(".viewport-fit");
const stageBounds = document.querySelector(".stage-bounds");
const door = document.querySelector(".door-scene");
const cover = document.querySelector(".poster-cover");
const typingRows = [...cover.querySelectorAll("[data-type]")].map(node => ({
  node, characters: Array.from(node.textContent),
}));
const exhibitionRoom = document.querySelector(".exhibition-room");
const glass = document.querySelector(".glass-screen");
const panelCount = 19;
const panels = Array.from({ length: panelCount }, (_, index) => {
  const panel = document.createElement("span");
  panel.className = "glass-panel";
  panel.style.setProperty("--panel-position", index * 100 / (panelCount - 1) + "%");
  for (const face of ["front", "back"]) {
    const surface = document.createElement("span");
    surface.className = "glass-face glass-" + face;
    panel.append(surface);
  }
  glass.append(panel);
  return panel;
});
let drag, rotation = 0;
let stageScale = 1;

function rotateGlass(amount, direction) {
  rotation = clamp(amount);
  panels.forEach((panel, index) => {
    const local = clamp(rotation * 1.28 - index / (panelCount - 1) * .28);
    panel.style.setProperty("--angle", direction * local * 105 + "deg");
    panel.style.setProperty("--lift", Math.sin(local * Math.PI) * 29 + "px");
  });
}

function openGlass(direction = 1) {
  if (exhibitionRoom.inert || glass.inert) return;
  glass.inert = true;
  exhibitionRoom.classList.add("glass-opening");
  rotateGlass(1, direction);
  setTimeout(() => {
    exhibitionRoom.classList.add("approaching");
    setTimeout(() => {
      exhibitionRoom.classList.add("flight-active");
      if (!reducedMotion.matches) {
        startBirdFlight(side => exhibitionRoom.classList.add("departed-" + side));
      }
      setTimeout(startLogoAssembly, reducedMotion.matches ? 2050 : 6250);
    }, reducedMotion.matches ? 0 : 1080);
  }, reducedMotion.matches ? 0 : 950);
}

glass.addEventListener("pointerdown", event => {
  if (glass.inert || !event.isPrimary || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, direction: 1 };
  glass.setPointerCapture(event.pointerId);
  exhibitionRoom.classList.add("dragging");
});
glass.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  const delta = event.clientX - drag.x;
  drag.direction = Math.sign(delta) || 1;
  rotateGlass(Math.abs(delta) / (310 * stageScale), drag.direction);
});
glass.addEventListener("lostpointercapture", () => {
  if (!drag) return;
  const { direction } = drag;
  drag = undefined;
  exhibitionRoom.classList.remove("dragging");
  if (rotation >= .26) openGlass(direction);
  else rotateGlass(0, direction);
});
glass.addEventListener("keydown", event => {
  if (!["Enter", " ", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  openGlass(event.key === "ArrowLeft" ? -1 : 1);
});

function showDoor() {
  scene.classList.add("finished");
  door.classList.add("visible");
  setTimeout(() => {
    door.classList.add("opening");
    setTimeout(() => {
      poster.classList.add("entering");
      exhibitionRoom.classList.add("open");
      exhibitionRoom.inert = false;
      glass.inert = false;
      glass.focus({ preventScroll: true });
    }, reducedMotion.matches ? 50 : 1600);
  }, reducedMotion.matches ? 50 : 450);
}

function resize() {
  // 포스터의 고정 판형과 배치는 그대로 두고 화면 전체를 같은 비율로 맞춘다.
  const visual = window.visualViewport;
  const viewWidth = Math.min(viewportFit.clientWidth, visual?.width ?? Infinity);
  const viewHeight = Math.min(viewportFit.clientHeight, visual?.height ?? Infinity);
  stageScale = Math.min((viewWidth - 4) / poster.clientWidth, (viewHeight - 4) / poster.clientHeight, 1);
  stageBounds.style.width = poster.clientWidth * stageScale + "px";
  stageBounds.style.height = poster.clientHeight * stageScale + "px";
  poster.style.setProperty("--stage-scale", stageScale);
}

function tick(now) {
  start ??= now;
  const seconds = reducedMotion.matches ? Infinity : (now - start) / 1000;
  if (phase === "drawing") {
    drawIntro(Math.min(seconds, duration));
    if (seconds >= duration) {
      phase = "photo";
      photoStart = seconds;
      scene.classList.add("drawing-complete", "original-visible");
    }
  }
  if (phase === "photo" && (reducedMotion.matches || seconds - photoStart >= 1.12)) {
    phase = "titles";
    titleStart = seconds;
    scene.classList.add("focus-background");
    cover.classList.add("titles-ready");
  }
  if (phase === "titles") {
    let elapsed = reducedMotion.matches ? Infinity : (seconds - titleStart - 2.24) * 1000;
    let complete = true;
    for (const { node, characters } of typingRows) {
      const count = Math.max(0, Math.min(characters.length, Math.floor(elapsed / 22)));
      node.textContent = characters.slice(0, count).join("");
      elapsed -= characters.length * 22 + 95;
      if (count < characters.length) complete = false;
    }
    if (complete) {
      phase = "ready";
      cover.classList.add("info-ready");
    }
  }
  if (phase !== "ready") requestAnimationFrame(tick);
}

function enterFromPoster() {
  if (phase !== "ready") return;
  phase = "entered";
  cover.inert = true;
  poster.classList.add("cover-entered");
  showDoor();
}

window.addEventListener("resize", resize);
window.visualViewport?.addEventListener("resize", resize);
cover.addEventListener("click", enterFromPoster);
cover.addEventListener("keydown", event => {
  if (phase !== "ready" || !["Enter", " "].includes(event.key)) return;
  event.preventDefault();
  enterFromPoster();
});
typingRows.forEach(({ node }) => { node.textContent = ""; });
exhibitionRoom.inert = true;
glass.inert = true;
scene.classList.add("assembling");
resize();
requestAnimationFrame(tick);
})();

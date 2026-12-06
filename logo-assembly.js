// 원본 로고를 세로 조각으로 나누고, 하나씩 제자리로 옮긴다.
const logoFinale = document.querySelector(".neon-finale");
const logoSvg = document.querySelector(".assembled-logo");
const rows = [
  { x: [464, 502, 551, 592, 641, 680, 737], y: 252, height: 64 },
  { x: [464, 507, 545, 610, 658, 692], y: 316, height: 61 },
];
const tiles = rows.flatMap(row => row.x.slice(0, -1).map((x, index) => ({
  x, y: row.y, width: row.x[index + 1] - x, height: row.height,
})));
const cellDelay = 110;
const firstDelay = 180;
const lockTime = 720;

function startLogoAssembly() {
  if (logoFinale.classList.contains("open")) return;
  const svgNamespace = "http://www.w3.org/2000/svg";
  for (const [index, tile] of tiles.entries()) {
    const piece = document.createElementNS(svgNamespace, "g");
    const crop = document.createElementNS(svgNamespace, "rect");
    piece.classList.add("logo-piece");
    piece.style.setProperty("--delay", firstDelay + cellDelay * index + "ms");
    piece.style.setProperty("--from-x", (index % 3 - 1) * 15 + "px");
    piece.style.setProperty("--from-y", (index % 2 === 0 ? -1 : 1) * (32 + index % 3 * 11) + "px");
    for (const [key, value] of Object.entries(tile)) crop.setAttribute(key, value);
    crop.setAttribute("fill", "#fff");
    crop.setAttribute("mask", "url(#wordmark-mask)");
    piece.append(crop);
    logoSvg.append(piece);
  }
  logoFinale.inert = false;
  logoFinale.classList.add("open");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = firstDelay + cellDelay * (tiles.length - 1) + lockTime;
  setTimeout(() => logoFinale.classList.add("complete"), reduced ? 0 : duration);
}

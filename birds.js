// 연필로 그린 원본 포즈를 유지한 채 거리와 몸의 기울기만 바꾼다.
const flockCanvas = document.querySelector(".bird-flock");
const flockInk = flockCanvas.getContext("2d");
const birdImage = new Image();
const birdArt = new Promise(resolve => {
  birdImage.onload = () => resolve(true);
  birdImage.onerror = () => resolve(false);
});
birdImage.src = "assets/bird-flock.png";

// 정면으로 날아오는 새는 날개를 펼친 정면 스케치의 영역을 사용한다.
const frontImage = new Image();
frontImage.src = "assets/front-flight-sheet.png";
const frontSprite = [477, 675, 632, 189];

const darkBirds = [[24, 64, 468, 423], [510, 18, 505, 476], [1031, 39, 490, 472]];
const lightBirds = [[19, 558, 483, 446], [521, 575, 482, 432], [1002, 513, 516, 495]];
let flockFrame;
let flockRun = 0;

function stopBirdFlight() {
  flockRun++;
  cancelAnimationFrame(flockFrame);
  flockInk.clearRect(0, 0, flockCanvas.width, flockCanvas.height);
}

async function startBirdFlight(onDeparture) {
  stopBirdFlight();
  const run = flockRun;
  const loaded = await birdArt;
  if (run !== flockRun || !loaded) return;

  const random = (min, max) => min + Math.random() * (max - min);
  const birds = Array.from({ length: 12 }, (_, index) => {
    const source = index === 0 ? { side: "left", x: 402, y: 281 } :
      index === 1 ? { side: "right", x: 553, y: 301 } : null;
    const direction = index % 2 === 0 ? -1 : 1;
    const group = Math.floor(index / 4);
    const forward = index === 4 || index === 8 || index === 11;
    const foreground = group === 2;
    const palette = !source && (index % 5 === 2 || index % 5 === 4) ? lightBirds : darkBirds;
    return {
      source, direction, foreground, forward, notified: false,
      sprite: palette[index % palette.length],
      delay: source ? .16 + index * .72 :  .53 + group * 1.04 + random(0, .31),
      life: random(2.42, 3.21),
      originX: source ? source.x / 962 - .5 : random(-.068, .068),
      originY: source ? source.y / 542 - .5 : random(-.14, .125),
      exitX: direction * (forward ? random(.025, .09) : foreground ? random(.22, .67) : random(.58, .89)),
      exitY: forward ? random(.14, .28) : random(-.46, .27),
      climb: random(.036, .105), bank: random(.035, .16),
      size: foreground ? random(.9, 1.26) : random(.52, .99),
    };
  });
  let start;

  function animate(now) {
    start ??= now;
    const time = (now - start) / 1000;
    const width = flockCanvas.clientWidth;
    const height = flockCanvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pixelsWide = Math.max(1, Math.round(width * dpr));
    const pixelsHigh = Math.max(1, Math.round(height * dpr));
    if (flockCanvas.width !== pixelsWide || flockCanvas.height !== pixelsHigh) {
      flockCanvas.width = pixelsWide;
      flockCanvas.height = pixelsHigh;
    }
    flockInk.setTransform(dpr, 0, 0, dpr, 0, 0);
    flockInk.clearRect(0, 0, width, height);

    const coverScale = Math.max(width / 962, height / 542);
    const photoWidth = 962 * coverScale * 1.19;
    const photoHeight = 542 * coverScale * 1.19;
    for (const bird of birds) {
      const age = time - bird.delay;
      if (age < 0 || age >= bird.life) continue;
      if (bird.source && !bird.notified && age >= .075) {
        bird.notified = true;
        onDeparture?.(bird.source.side);
      }
      const progress = age / bird.life;
      // 원근을 연속적으로 변화시키고, 천천히 진입한 뒤 화면 앞을 빠르게 통과한다.
      const approach = progress * (.48 + .52 * progress);
      const nearDepth = bird.forward ? .085 : bird.foreground ? .17 : .26;
      const perspective = 1 / (1 - (1 - nearDepth) * approach);
      const travel = progress * (.45 + .55 * progress);
      const x = width * (.5 + bird.exitX * travel) + photoWidth * bird.originX;
      const y = height * (.5057 + bird.exitY * travel - bird.climb * Math.sin(Math.PI * progress)) +
        photoHeight * bird.originY;
      const initialSpan = bird.source ? 83 * coverScale * 1.19 : Math.min(width, height) * .078 * bird.size;
      const span = initialSpan * perspective * (bird.foreground ? 1 + progress * .90 : 1);
      const usesFront = bird.forward && frontImage.complete && frontImage.naturalWidth > 0;
      const [sx, sy, sw, sh] = usesFront ? frontSprite : bird.sprite;
      const extentY = span * sh / sw;

      flockInk.save();
      flockInk.globalAlpha = Math.min(1, age / (bird.source ? .08 : .18), (1 - progress) * (bird.forward ? 30 : 17));
      flockInk.translate(x, y);
      flockInk.rotate(-bird.direction * bird.bank * Math.sin(Math.PI * progress));
      if (!usesFront) flockInk.scale(-bird.direction, 1);
      flockInk.drawImage(usesFront ? frontImage : birdImage, sx, sy, sw, sh, -span / 2, -extentY / 2, span, extentY);
      flockInk.restore();
    }
    if (time < 6.15) flockFrame = requestAnimationFrame(animate);
  }
  flockFrame = requestAnimationFrame(animate);
}

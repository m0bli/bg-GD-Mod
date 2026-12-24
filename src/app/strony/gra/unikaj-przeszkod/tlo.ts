import { PODLOGA, SZEROKOSC_PLANSZY } from './plansza-przeszkod';

// Nieruchome warstwy są rysowane tylko przy tworzeniu planszy.
export function narysujTlo(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);
  const niebo = ctx.createLinearGradient(0, 0, 0, PODLOGA);
  niebo.addColorStop(0, '#100f39');
  niebo.addColorStop(0.52, '#50328e');
  niebo.addColorStop(0.88, '#da639c');
  niebo.addColorStop(1, '#ff997c');
  ctx.fillStyle = niebo;
  ctx.fillRect(0, 0, SZEROKOSC_PLANSZY, PODLOGA);

  ctx.fillStyle = '#ede6ff';
  for (let i = 1; i < 110; i++) {
    const x = (i * 193) % SZEROKOSC_PLANSZY;
    const y = (i * i * 31) % 126;
    ctx.globalAlpha = 0.3 + (i % 7) / 10;
    ctx.fillRect(x, y, 1, 1);
    if (i % 13 === 0) {
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }
  }
  ctx.globalAlpha = 1;

  const blask = ctx.createRadialGradient(491, 97, 30, 491, 97, 119);
  blask.addColorStop(0, '#ff997989');
  blask.addColorStop(1, '#ff749400');
  ctx.fillStyle = blask;
  ctx.fillRect(370, 0, 240, PODLOGA);
  ctx.save();
  ctx.beginPath();
  ctx.arc(491, 97, 49, 0, Math.PI * 2);
  ctx.clip();
  const slonce = ctx.createLinearGradient(0, 48, 0, 146);
  slonce.addColorStop(0, '#fff0a8');
  slonce.addColorStop(1, '#ff6699');
  ctx.fillStyle = slonce;
  ctx.fillRect(440, 48, 102, 43);
  for (let i = 0; i < 7; i++) ctx.fillRect(440, 93 + i * 8, 102, 7 - i * 0.8);
  ctx.restore();

  for (const [kolor, wysokosci] of [
    ['#503578', [103, 128, 99, 135, 111, 143, 132, 153, 111, 137, 122, 147, 113, 127, 93, 121, 104]],
    ['#2c225e', [135, 146, 127, 158, 133, 142, 165, 139, 158, 147, 163, 138, 155, 151, 129, 145, 118]]
  ] as const) {
    ctx.fillStyle = kolor;
    ctx.beginPath();
    ctx.moveTo(0, PODLOGA);
    wysokosci.forEach((y, i) => ctx.lineTo(i * 40, y));
    ctx.lineTo(SZEROKOSC_PLANSZY, PODLOGA);
    ctx.fill();
  }

  for (let i = 0; i < 50; i++) {
    const x = i * 13;
    const y = 151 + ((i * 19) % 33);
    ctx.fillStyle = '#1a1646';
    ctx.fillRect(x, y, 14, PODLOGA - y);
    ctx.fillStyle = '#6952af';
    for (let j = y + 4; j < PODLOGA; j += 7) ctx.fillRect(x + 3, j, 4, 2);
  }
}

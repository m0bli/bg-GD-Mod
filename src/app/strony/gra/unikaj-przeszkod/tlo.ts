import { PODLOGA, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY } from './plansza-przeszkod';

// Kartkę i rysunki na marginesie wystarczy przygotować raz.
export function narysujTlo(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(0, 0, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY);
  ctx.fillStyle = '#c8dff0';
  for (let y = PODLOGA % 24; y < WYSOKOSC_PLANSZY; y += 24) {
    ctx.fillRect(0, y, SZEROKOSC_PLANSZY, 0.9);
  }
  ctx.fillStyle = '#efaaaa';
  ctx.fillRect(41, 0, 1, WYSOKOSC_PLANSZY);
  for (const y of [41, 115, 189]) {
    ctx.fillStyle = '#e0dae7';
    ctx.beginPath();
    ctx.arc(17, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bfb6cf';
    ctx.stroke();
  }

  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#977bbb';
  ctx.setLineDash([4, 5]);
  ctx.stroke(new Path2D('M401 78 C434 86 484 75 481 50 C478 27 447 41 463 62 Q485 89 553 51'));
  ctx.setLineDash([]);
  const samolot = new Path2D('M537 40 L602 22 L565 68 L559 49 Z');
  ctx.fillStyle = '#eae2ff';
  ctx.fill(samolot);
  ctx.strokeStyle = '#745398';
  ctx.stroke(samolot);
  ctx.stroke(new Path2D('M559 49 L602 22 L554 55 L555 63 L562 59'));

  ctx.strokeStyle = '#80adce';
  ctx.stroke(new Path2D('M80 71 C56 71 65 47 82 52 C83 28 120 27 122 51 C141 43 152 71 132 71 Z'));
  ctx.stroke(new Path2D('M98 78 L121 78 M128 78 L133 78'));
  ctx.fillStyle = '#ffe387';
  ctx.strokeStyle = '#be8c38';
  for (const [x, y, rozmiar] of [[166, 35, 10], [200, 73, 6], [511, 29, 6], [606, 85, 8]]) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const kat = i * Math.PI / 5 - 1.4;
      const r = i % 2 ? rozmiar * 0.46 : rozmiar;
      ctx.lineTo(x + Math.cos(kat) * r, y + Math.sin(kat) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

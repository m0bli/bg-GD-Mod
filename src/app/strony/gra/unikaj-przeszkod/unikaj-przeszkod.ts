import { AfterViewInit, Component, NgZone, OnDestroy, inject, signal, viewChild, ElementRef } from '@angular/core';
import { JezykService } from '../../../uslugi/jezyk.service';
import {
  BOK_KOSTKI, KROK, PREDKOSC, PODLOGA, PlanszaPrzeszkod, SZEROKOSC_KOLCA, SZEROKOSC_PLANSZY,
  TRUDNOSCI, WYSOKOSC_PLANSZY, X_KOSTKI, type Kolec
} from './plansza-przeszkod';
import { narysujTlo } from './tlo';

const CZAS_KLATKI = 1000 / 60;

type Trudnosc = typeof TRUDNOSCI[number];

@Component({
  selector: 'app-unikaj-przeszkod',
  templateUrl: './unikaj-przeszkod.html',
  styleUrl: './unikaj-przeszkod.css'
})
export class UnikajPrzeszkod implements AfterViewInit, OnDestroy {
  readonly tl = inject(JezykService);
  readonly trudnosci = TRUDNOSCI;
  readonly trudnosc = signal<Trudnosc>(TRUDNOSCI[0]);
  readonly stan = signal<'gotowa' | 'gra' | 'koniec'>('gotowa');
  readonly wynik = signal(0);

  private readonly strefaSkoku = viewChild.required<ElementRef<HTMLButtonElement>>('strefaSkoku');
  private readonly tlo = viewChild.required<ElementRef<HTMLCanvasElement>>('tlo');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('plansza');
  private readonly zone = inject(NgZone);
  private plansza = new PlanszaPrzeszkod(TRUDNOSCI[0].odstep);
  private kontekst: CanvasRenderingContext2D | null = null;
  private nastepnyObraz = 0;
  private readonly slad: number[] = [];
  private klatka: number | undefined;
  private poprzedniCzas = 0;
  private pozostalyCzas = 0;

  ngAfterViewInit(): void {
    this.kontekst = this.canvas().nativeElement.getContext('2d');
    this.kontekst?.scale(2, 2);
    narysujTlo(this.tlo().nativeElement);
    this.rysuj();
  }

  ngOnDestroy(): void {
    this.zatrzymaj();
  }

  wybierzTrudnosc(trudnosc: Trudnosc): void {
    if (this.trudnosc() === trudnosc) return;
    this.trudnosc.set(trudnosc);
    this.przygotujProbe();
  }

  akcja(): void {
    if (this.stan() === 'gra') {
      this.plansza.skocz();
      return;
    }

    this.przygotujProbe();
    this.stan.set('gra');
    this.strefaSkoku().nativeElement.focus({ preventScroll: true });
    this.zone.runOutsideAngular(() => {
      this.poprzedniCzas = performance.now();
      this.klatka = requestAnimationFrame(this.animuj);
    });
  }

  spacjaNaPlanszy(event: Event): void {
    event.preventDefault();
    if (event instanceof KeyboardEvent && !event.repeat) this.akcja();
  }

  private przygotujProbe(): void {
    this.zatrzymaj();
    this.plansza = new PlanszaPrzeszkod(this.trudnosc().odstep);
    this.nastepnyObraz = 0;
    this.slad.length = 0;
    this.pozostalyCzas = 0;
    this.wynik.set(0);
    this.stan.set('gotowa');
    this.rysuj();
  }

  private zatrzymaj(): void {
    if (this.klatka !== undefined) cancelAnimationFrame(this.klatka);
    this.klatka = undefined;
  }

  private readonly animuj = (czas: number): void => {
    this.pozostalyCzas += Math.min(Math.max(0, czas - this.poprzedniCzas) / 1000, 0.05);
    this.poprzedniCzas = czas;
    while (this.pozostalyCzas >= KROK && !this.plansza.trafienie) {
      this.slad.unshift(this.plansza.y);
      if (this.slad.length > 40) this.slad.pop();
      this.plansza.krok();
      this.pozostalyCzas -= KROK;
    }

    // Zachowaj rytm 60 Hz także na monitorach 120/144 Hz.
    if (czas + 0.5 >= this.nastepnyObraz || this.plansza.trafienie) {
      if (czas - this.nastepnyObraz >= CZAS_KLATKI) this.nastepnyObraz = czas;
      this.nastepnyObraz += CZAS_KLATKI;
      this.rysuj();
    }
    if (this.wynik() !== this.plansza.wynik) this.wynik.set(this.plansza.wynik);
    if (this.plansza.trafienie) {
      this.stan.set('koniec');
      this.klatka = undefined;
      return;
    }
    this.klatka = requestAnimationFrame(this.animuj);
  };

  private rysuj(): void {
    const ctx = this.kontekst;
    if (!ctx) return;

    ctx.clearRect(0, 0, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY);
    const { dystans, y, obrot, trafienie } = this.plansza;
    ctx.strokeStyle = '#9786b4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = -(dystans % 14); x < SZEROKOSC_PLANSZY + 14; x += 14) {
      ctx.moveTo(x, PODLOGA + 2);
      ctx.lineTo(x - 9, PODLOGA + 12);
    }
    ctx.stroke();
    ctx.strokeStyle = '#45345e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, PODLOGA);
    ctx.lineTo(SZEROKOSC_PLANSZY, PODLOGA);
    ctx.stroke();

    for (const kolec of [...this.plansza.kolce(), ...this.plansza.kolce(true)]) {
      this.rysujKolec(ctx, kolec);
    }

    const polowa = BOK_KOSTKI / 2;
    ctx.fillStyle = '#7546c8';
    for (let i = 3; i < this.slad.length; i += 4) {
      const bok = 10 - i / 5;
      ctx.globalAlpha = 0.8 - i / 50;
      ctx.fillRect(X_KOSTKI - (i + 1) * KROK * PREDKOSC, this.slad[i] + polowa - bok / 2, bok, bok);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(X_KOSTKI + polowa, y + polowa);
    ctx.rotate(obrot);
    ctx.fillStyle = trafienie ? '#ff806d' : '#79d3c4';
    ctx.fillRect(-polowa, -polowa, BOK_KOSTKI, BOK_KOSTKI);
    ctx.strokeStyle = '#35254f';
    ctx.lineWidth = 2;
    ctx.strokeRect(1 - polowa, 1 - polowa, BOK_KOSTKI - 2, BOK_KOSTKI - 2);
    ctx.fillStyle = '#35254f';
    ctx.fillRect(-6, -6, 3, 6);
    ctx.fillRect(4, -6, 3, 6);
    ctx.beginPath();
    ctx.moveTo(-5, 4);
    ctx.quadraticCurveTo(0, 9, 6, 3);
    ctx.stroke();
    ctx.restore();
  }

  private rysujKolec(ctx: CanvasRenderingContext2D, { x, podstawa, czubek }: Kolec): void {
    const srodek = x + SZEROKOSC_KOLCA / 2;
    ctx.fillStyle = podstawa === PODLOGA ? '#ff917f' : '#c1a4f6';
    ctx.strokeStyle = '#35254f';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, podstawa);
    ctx.lineTo(srodek, czubek);
    ctx.lineTo(x + SZEROKOSC_KOLCA, podstawa);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#35254f70';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      ctx.moveTo(x + i * 6, podstawa);
      ctx.lineTo(x + i * 6 - 24, czubek);
    }
    ctx.stroke();
    ctx.restore();
  }
}

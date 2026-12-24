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
    ctx.fillStyle = '#110e31';
    ctx.fillRect(0, PODLOGA, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY - PODLOGA);
    ctx.strokeStyle = '#42338a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -(dystans % 42); x < SZEROKOSC_PLANSZY + 42; x += 42) {
      ctx.moveTo(x, PODLOGA);
      ctx.lineTo(x - 25, WYSOKOSC_PLANSZY);
    }
    ctx.stroke();
    ctx.fillStyle = '#42338a';
    for (const dy of [7, 17, 33]) ctx.fillRect(0, PODLOGA + dy, SZEROKOSC_PLANSZY, 1);
    ctx.fillStyle = '#9b7aff';
    ctx.fillRect(0, PODLOGA, SZEROKOSC_PLANSZY, 4);
    ctx.fillStyle = '#f6edff';
    ctx.fillRect(0, PODLOGA, SZEROKOSC_PLANSZY, 1.5);

    for (const kolec of [...this.plansza.kolce(), ...this.plansza.kolce(true)]) {
      this.rysujKolec(ctx, kolec);
    }

    const polowa = BOK_KOSTKI / 2;
    ctx.fillStyle = '#67ffed';
    for (let i = 3; i < this.slad.length; i += 4) {
      const bok = 10 - i / 5;
      ctx.globalAlpha = 0.8 - i / 50;
      ctx.fillRect(X_KOSTKI - (i + 1) * KROK * PREDKOSC, this.slad[i] + polowa - bok / 2, bok, bok);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(X_KOSTKI + polowa, y + polowa);
    ctx.rotate(obrot);
    ctx.fillStyle = trafienie ? '#ff527f' : '#34edce';
    ctx.fillRect(-polowa, -polowa, BOK_KOSTKI, BOK_KOSTKI);
    ctx.strokeStyle = '#edfffc';
    ctx.lineWidth = 2;
    ctx.strokeRect(1 - polowa, 1 - polowa, BOK_KOSTKI - 2, BOK_KOSTKI - 2);
    ctx.fillStyle = '#12233f';
    ctx.fillRect(-10, -7, 20, 14);
    ctx.fillStyle = '#edfffc';
    ctx.fillRect(-4, -4, 3, 8);
    ctx.fillRect(4, -4, 3, 8);
    ctx.restore();
  }

  private rysujKolec(ctx: CanvasRenderingContext2D, { x, podstawa, czubek }: Kolec): void {
    const srodek = x + SZEROKOSC_KOLCA / 2;
    ctx.fillStyle = podstawa === PODLOGA ? '#ff6248' : '#ef47bc';
    ctx.strokeStyle = '#fff5dd';
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, podstawa);
    ctx.lineTo(srodek, czubek);
    ctx.lineTo(x + SZEROKOSC_KOLCA, podstawa);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#431147';
    ctx.beginPath();
    ctx.moveTo(x + 5, podstawa);
    ctx.lineTo(srodek, czubek + (podstawa - czubek) * 0.27);
    ctx.lineTo(x + SZEROKOSC_KOLCA - 5, podstawa);
    ctx.fill();
    ctx.fillStyle = '#ffffff88';
    ctx.fillRect(x, podstawa - 1, SZEROKOSC_KOLCA, 2);
  }
}

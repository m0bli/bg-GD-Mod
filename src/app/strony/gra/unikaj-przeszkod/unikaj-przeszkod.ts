import { AfterViewInit, Component, NgZone, OnDestroy, inject, signal, viewChild, ElementRef } from '@angular/core';
import { JezykService } from '../../../uslugi/jezyk.service';
import {
  BOK_KOSTKI, KROK, PODLOGA, PlanszaPrzeszkod, SZEROKOSC_KOLCA, SZEROKOSC_PLANSZY,
  TRUDNOSCI, WYSOKOSC_PLANSZY, X_KOSTKI, type Kolec
} from './plansza-przeszkod';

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
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('plansza');
  private readonly zone = inject(NgZone);
  private plansza = new PlanszaPrzeszkod(TRUDNOSCI[0].odstep);
  private kontekst: CanvasRenderingContext2D | null = null;
  private klatka: number | undefined;
  private poprzedniCzas = 0;
  private pozostalyCzas = 0;

  ngAfterViewInit(): void {
    this.kontekst = this.canvas().nativeElement.getContext('2d');
    this.kontekst?.scale(2, 2);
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
      this.plansza.krok();
      this.pozostalyCzas -= KROK;
    }

    this.rysuj();
    this.wynik.set(this.plansza.wynik);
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

    ctx.fillStyle = '#121b30';
    ctx.fillRect(0, 0, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY);
    ctx.strokeStyle = '#23304a';
    ctx.beginPath();
    for (let x = -(this.plansza.dystans % 40); x < SZEROKOSC_PLANSZY; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, PODLOGA);
    }
    ctx.stroke();

    ctx.fillStyle = '#202d47';
    ctx.fillRect(0, PODLOGA, SZEROKOSC_PLANSZY, WYSOKOSC_PLANSZY - PODLOGA);
    ctx.fillStyle = '#8ea7d5';
    ctx.fillRect(0, PODLOGA, SZEROKOSC_PLANSZY, 2);

    for (const kolec of [...this.plansza.kolce(), ...this.plansza.kolce(true)]) {
      this.rysujKolec(ctx, kolec);
    }

    const polowa = BOK_KOSTKI / 2;
    ctx.save();
    ctx.translate(X_KOSTKI + polowa, this.plansza.y + polowa);
    ctx.rotate(this.plansza.obrot);
    ctx.fillStyle = this.plansza.trafienie ? '#ff8791' : '#72f0da';
    ctx.fillRect(-polowa, -polowa, BOK_KOSTKI, BOK_KOSTKI);
    ctx.fillStyle = '#121b30';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  private rysujKolec(ctx: CanvasRenderingContext2D, { x, podstawa, czubek }: Kolec): void {
    ctx.fillStyle = podstawa === PODLOGA ? '#ffd478' : '#dfabfa';
    ctx.beginPath();
    ctx.moveTo(x, podstawa);
    ctx.lineTo(x + SZEROKOSC_KOLCA / 2, czubek);
    ctx.lineTo(x + SZEROKOSC_KOLCA, podstawa);
    ctx.closePath();
    ctx.fill();
  }
}

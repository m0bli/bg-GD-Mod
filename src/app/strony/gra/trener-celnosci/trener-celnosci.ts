import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WynikiService, type TrybCelnosci } from '../../../uslugi/wyniki.service';
import { JezykService } from '../../../uslugi/jezyk.service';

type StanTreningu = 'start' | 'odliczanie' | 'gra' | 'wynik';

@Component({
  selector: 'app-trener-celnosci',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './trener-celnosci.html',
  styleUrl: './trener-celnosci.css'
})
export class TrenerCelnosci implements OnChanges, OnDestroy {
  readonly tl = inject(JezykService);
  private readonly wynikiService = inject(WynikiService);

  @Output() zaliczono = new EventEmitter<void>();
  @Output() niezaliczono = new EventEmitter<void>();

  @Input() trybWyzwania = false;
  @Input() powiekszony = false;
  @Input() wariantWyzwania = 'celnosc-standard';
  @Input() wymaganeTrafienia = 10;
  @Input() limitCzasuWyzwania = 45;
  @Input() dopuszczalnePudla = 2;
  @Input() restartToken = 0;
  readonly tryb = signal<TrybCelnosci>('klasyczny');
  readonly stan = signal<StanTreningu>('start');
  readonly odliczanie = signal(3);
  readonly czasPozostaly = signal(30);
  readonly trafienia = signal(0);
  readonly pudla = signal(0);
  readonly punkty = signal(0);
  readonly seria = signal(0);
  readonly najlepszaSeria = signal(0);
  readonly precyzjaSuma = signal(0);
  readonly celX = signal(50);
  readonly celY = signal(50);
  readonly celRozmiar = computed(() => {
    if (!this.trybWyzwania) return this.tryb() === 'precyzja' ? 30 : this.tryb() === 'ruchome' ? 44 : 52;
    const min = this.wariantWyzwania === 'celnosc-male-cele' ? 22 : 30;
    const start = this.wariantWyzwania === 'celnosc-male-cele' ? 42 : 70;
    return Math.max(min, start - this.trafienia() * (start - min) / Math.max(1, this.wymaganeTrafienia));
  });
  readonly dokladnosc = computed(() => {
    const wszystkie = this.trafienia() + this.pudla();
    return wszystkie ? Math.round(this.trafienia() / wszystkie * 100) : 0;
  });
  readonly sredniaPrecyzja = computed(() => this.trafienia()
    ? Math.round(this.precyzjaSuma() / this.trafienia()) : 0);
  readonly sredniCzasTrafienia = computed(() => this.trafienia()
    ? Math.round(this.sumaCzasowTrafien / this.trafienia()) : 0);
  readonly etykietaTrybu = computed(() => ({
    klasyczny: 'Klasyczny',
    precyzja: 'Precyzja',
    ruchome: 'Ruchome cele'
  })[this.tryb()]);
  readonly postepWyzwania = computed(() => Math.min(100, Math.round(this.trafienia() / Math.max(1, this.wymaganeTrafienia) * 100)));
  readonly sukcesWyzwania = signal(false);

  private timer: ReturnType<typeof setInterval> | null = null;
  private ruchTimer: ReturnType<typeof setInterval> | null = null;
  private odliczanieTimer: ReturnType<typeof setInterval> | null = null;
  private startGry = 0;
  private ostatnieTrafienie = 0;
  private predkoscX = 0.35;
  private predkoscY = 0.24;
  private sumaCzasowTrafien = 0;
  private zapisanoWynik = false;
  private wyslanoWynikWyzwania = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['restartToken'] || changes['restartToken'].firstChange) return;
    this.wyczyscTimery();
    this.wyczyscWynik();
    this.stan.set('start');
  }

  ngOnDestroy(): void {
    this.wyczyscTimery();
  }

  wybierzTryb(tryb: TrybCelnosci): void {
    if (!this.trybWyzwania && this.stan() === 'start') this.tryb.set(tryb);
  }

  rozpocznij(): void {
    if (this.stan() !== 'start') return;
    this.wyczyscTimery();
    this.wyczyscWynik();
    this.stan.set('odliczanie');
    this.odliczanie.set(3);
    this.odliczanieTimer = setInterval(() => {
      const pozostalo = this.odliczanie() - 1;
      this.odliczanie.set(pozostalo);
      if (pozostalo <= 0) {
        this.wyczyscOdliczanie();
        this.uruchomRunde();
      }
    }, 1000);
  }

  zablokujAktywacjeKlawiszem(event: KeyboardEvent): void {
    if (event.code === 'Space' || event.code === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  trafCel(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.detail === 0 || this.stan() !== 'gra') return;

    const cel = event.currentTarget as HTMLButtonElement;
    const prostokat = cel.getBoundingClientRect();
    const dx = event.clientX - (prostokat.left + prostokat.width / 2);
    const dy = event.clientY - (prostokat.top + prostokat.height / 2);
    const promien = prostokat.width / 2;
    const odleglosc = Math.sqrt(dx * dx + dy * dy);
    const jakBliskoSrodka = Math.max(0, Math.min(100, Math.round((1 - odleglosc / promien) * 100)));

    const now = performance.now();
    const czasOdOstatniego = this.ostatnieTrafienie ? now - this.ostatnieTrafienie : now - this.startGry;
    this.sumaCzasowTrafien += Math.max(0, czasOdOstatniego);
    this.ostatnieTrafienie = now;

    const nowaSeria = this.seria() + 1;
    const bonus = 100 + Math.round(jakBliskoSrodka * 0.5) + Math.min(nowaSeria, 10) * 5;
    this.trafienia.update(v => v + 1);
    this.seria.set(nowaSeria);
    this.najlepszaSeria.update(v => Math.max(v, nowaSeria));
    this.precyzjaSuma.update(v => v + jakBliskoSrodka);
    this.punkty.update(v => v + bonus);

    if (this.trybWyzwania && this.trafienia() >= this.wymaganeTrafienia) {
      this.zakoncz(true);
      return;
    }
    this.przesunCel();
  }

  pudlo(): void {
    if (this.stan() !== 'gra') return;
    this.pudla.update(v => v + 1);
    this.seria.set(0);
    if (this.trybWyzwania && this.pudla() > this.dopuszczalnePudla) this.zakoncz(false);
  }

  zagrajPonownie(): void {
    if (this.trybWyzwania) return;
    this.wyczyscTimery();
    this.wyczyscWynik();
    this.stan.set('start');
  }

  zmienTryb(): void {
    if (this.trybWyzwania) return;
    this.wyczyscTimery();
    this.wyczyscWynik();
    this.stan.set('start');
  }

  private uruchomRunde(): void {
    this.stan.set('gra');
    this.startGry = performance.now();
    this.ostatnieTrafienie = 0;
    const limit = this.trybWyzwania ? this.limitCzasuWyzwania : 30;
    this.czasPozostaly.set(limit);
    this.timer = setInterval(() => {
      const uplynelo = (performance.now() - this.startGry) / 1000;
      this.czasPozostaly.set(Math.max(0, Math.ceil((limit - uplynelo) * 10) / 10));
      if (uplynelo >= limit) this.zakoncz(!this.trybWyzwania);
    }, 100);

    this.losujPredkosc();
    if (!this.trybWyzwania && this.tryb() === 'ruchome') {
      this.ruchTimer = setInterval(() => this.przesunRuchomyCel(), 40);
    }
    this.przesunCel();
  }

  private zakoncz(sukces: boolean): void {
    if (this.stan() !== 'gra') return;
    this.wyczyscTimery();
    this.sukcesWyzwania.set(sukces);
    this.stan.set('wynik');

    if (this.trybWyzwania) {
      if (!this.wyslanoWynikWyzwania) {
        this.wyslanoWynikWyzwania = true;
        if (sukces) this.zaliczono.emit();
        else this.niezaliczono.emit();
      }
      return;
    }

    if (!this.zapisanoWynik) {
      this.zapisanoWynik = true;
      const czasMs = Math.max(1, Math.round(performance.now() - this.startGry));
      this.wynikiService.dodajWynikCelnosci({
        tryb: this.tryb(),
        punkty: this.punkty(),
        trafienia: this.trafienia(),
        pudla: this.pudla(),
        dokladnosc: this.dokladnosc(),
        sredniaPrecyzja: this.sredniaPrecyzja(),
        najlepszaSeria: this.najlepszaSeria(),
        czasMs,
        sredniCzasTrafieniaMs: this.trafienia() ? Math.round(this.sumaCzasowTrafien / this.trafienia()) : 0
      });
    }
  }

  private przesunCel(): void {
    this.celX.set(9 + Math.random() * 82);
    this.celY.set(13 + Math.random() * 74);
  }

  private losujPredkosc(): void {
    this.predkoscX = (0.25 + Math.random() * 0.3) * (Math.random() < 0.5 ? -1 : 1);
    this.predkoscY = (0.2 + Math.random() * 0.25) * (Math.random() < 0.5 ? -1 : 1);
  }

  private przesunRuchomyCel(): void {
    let x = this.celX() + this.predkoscX;
    let y = this.celY() + this.predkoscY;
    if (x < 9 || x > 91) this.predkoscX *= -1;
    if (y < 13 || y > 87) this.predkoscY *= -1;
    x = Math.max(9, Math.min(91, x));
    y = Math.max(13, Math.min(87, y));
    this.celX.set(x);
    this.celY.set(y);
  }

  private wyczyscWynik(): void {
    this.trafienia.set(0);
    this.pudla.set(0);
    this.punkty.set(0);
    this.seria.set(0);
    this.najlepszaSeria.set(0);
    this.precyzjaSuma.set(0);
    this.sumaCzasowTrafien = 0;
    this.czasPozostaly.set(this.trybWyzwania ? this.limitCzasuWyzwania : 30);
    this.odliczanie.set(3);
    this.sukcesWyzwania.set(false);
    this.zapisanoWynik = false;
    this.wyslanoWynikWyzwania = false;
    this.przesunCel();
  }

  private wyczyscTimery(): void {
    this.wyczyscOdliczanie();
    if (this.timer !== null) clearInterval(this.timer);
    if (this.ruchTimer !== null) clearInterval(this.ruchTimer);
    this.timer = null;
    this.ruchTimer = null;
  }

  private wyczyscOdliczanie(): void {
    if (this.odliczanieTimer !== null) clearInterval(this.odliczanieTimer);
    this.odliczanieTimer = null;
  }
}

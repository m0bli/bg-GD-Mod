import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { WyzwaniaService } from '../../uslugi/wyzwania.service';
import { ObslugaSpacji } from '../../wspolne/dyrektywy/obsluga-spacji.directive';
import { TrenerCelnosci } from '../gra/trener-celnosci/trener-celnosci';
import { MinigraRozgrywka } from '../gra/minigry/minigra-rozgrywka';
import { JezykService } from '../../uslugi/jezyk.service';

interface ParametryWyzwania {
  celMs?: number;
  tolerancjaMs?: number;
  limitProb?: number;
  wymaganeTrafienia?: number;
  limitCzasu?: number;
  dopuszczalnePudla?: number;
}

interface WariantWyzwania {
  id: string;
  tekst: string;
  parametry?: ParametryWyzwania;
}

interface DefinicjaGry {
  slug: string;
  nazwa: string;
  opis: string;
  warianty: WariantWyzwania[];
}

type GraDnia = {
  slug: string;
  nazwa: string;
  opis: string;
  quirk: string;
  wariant: string;
  ukonczona: boolean;
} & ParametryWyzwania;

type StanReakcji = 'start' | 'czekaj' | 'gotowy' | 'wynik' | 'falstart';

const GRY: DefinicjaGry[] = [
  {
    slug: 'czas-reakcji', nazwa: 'Czas reakcji',
    opis: 'Kliknij przycisk, poczekaj na sygnał i zatrzymaj licznik blisko wskazanego czasu.',
    warianty: [
      { id: 'reakcja-standard', tekst: 'Zatrzymaj licznik jak najbliżej 3 sekund. Masz 3 próby, a tolerancja wynosi ±100 ms.', parametry: { celMs: 3000, tolerancjaMs: 100, limitProb: 3 } },
      { id: 'reakcja-krotka', tekst: 'Cel to 2 sekundy. Masz 3 próby, a tolerancja wynosi ±120 ms.', parametry: { celMs: 2000, tolerancjaMs: 120, limitProb: 3 } },
      { id: 'reakcja-precyzyjna', tekst: 'Cel to 4 sekundy. Masz tylko 2 próby, a tolerancja wynosi ±80 ms.', parametry: { celMs: 4000, tolerancjaMs: 80, limitProb: 2 } }
    ]
  },
  {
    slug: 'trener-celnosci', nazwa: 'Trener celności',
    opis: 'Celuj w środek pojawiających się celów i pilnuj limitu czasu oraz pudeł.',
    warianty: [
      { id: 'celnosc-standard', tekst: 'Traf 10 celów, a każdy następny będzie mniejszy. Masz 45 sekund i możesz spudłować 2 razy.', parametry: { wymaganeTrafienia: 10, limitCzasu: 45, dopuszczalnePudla: 2 } },
      { id: 'celnosc-male-cele', tekst: 'Traf 8 małych celów w 35 sekund. Nie możesz spudłować ani razu.', parametry: { wymaganeTrafienia: 8, limitCzasu: 35, dopuszczalnePudla: 0 } },
      { id: 'celnosc-szybka', tekst: 'Traf 12 celów w 40 sekund. Możesz spudłować najwyżej 2 razy.', parametry: { wymaganeTrafienia: 12, limitCzasu: 40, dopuszczalnePudla: 2 } }
    ]
  },
  {
    slug: 'pamiec-kwadraty', nazwa: 'Pamięć kwadratów',
    opis: 'Zapamiętaj podświetlone pola i odtwórz ich położenie.',
    warianty: [
      { id: 'kwadraty-szybko', tekst: 'Podgląd układu trwa tylko chwilę. Zapamiętaj pola w pół sekundy.' },
      { id: 'kwadraty-lustro', tekst: 'Po podglądzie wybierz lustrzane odbicie zapamiętanego układu.' },
      { id: 'kwadraty-jedna-pomylka', tekst: 'Możesz popełnić jedną pomyłkę przy odtwarzaniu układu.' }
    ]
  },
  {
    slug: 'pamiec-liczb', nazwa: 'Pamięć liczb',
    opis: 'Zapamiętaj ciąg cyfr, zanim zniknie z ekranu.',
    warianty: [
      { id: 'liczby-szybko', tekst: 'Ciąg cyfr będzie widoczny krócej niż zwykle.' },
      { id: 'liczby-odwrotnie', tekst: 'Wpisz zapamiętany ciąg od końca do początku.' },
      { id: 'liczby-bez-powtorzen', tekst: 'Zapamiętaj ciąg, w którym żadna cyfra się nie powtarza.' }
    ]
  },
  {
    slug: 'test-stroopa', nazwa: 'Test Stroopa',
    opis: 'Wybieraj właściwą odpowiedź, ignorując rozpraszające informacje.',
    warianty: [
      { id: 'stroop-szybko', tekst: 'Na każdą odpowiedź masz mniej niż 2 sekundy.' },
      { id: 'stroop-odwrotnie', tekst: 'Tym razem wybieraj treść słowa, a nie kolor jego czcionki.' },
      { id: 'stroop-seria', tekst: 'Odpowiedz na 12 pytań. Możesz popełnić tylko jeden błąd.' }
    ]
  },
  {
    slug: 'szybkosc-pisania', nazwa: 'Szybkość pisania',
    opis: 'Przepisz zdanie dokładnie i bez zbędnych przerw.',
    warianty: [
      { id: 'pisanie-bezbledne', tekst: 'Przepisz zdanie bez żadnego błędu.' },
      { id: 'pisanie-dlugi', tekst: 'Przepisz dłuższe zdanie, zachowując dokładność.' },
      { id: 'pisanie-pamiec', tekst: 'Zapamiętaj zdanie. Po chwili zniknie i trzeba będzie wpisać je z pamięci.' }
    ]
  },
  {
    slug: 'roznica-kolorow', nazwa: 'Różnica kolorów',
    opis: 'Znajdź pole o innym odcieniu pośród podobnych kolorów.',
    warianty: [
      { id: 'kolory-trudne', tekst: 'Różnica odcienia jest bardzo niewielka. Pomyłka kończy próbę.' },
      { id: 'kolory-ruchome', tekst: 'Odmienne pole zmienia położenie. Obserwuj planszę.' },
      { id: 'kolory-szybko', tekst: 'Znajdź 8 odmiennych pól, zanim minie 12 sekund.' }
    ]
  },
  {
    slug: 'uderz-krecika', nazwa: 'Uderz krecika',
    opis: 'Klikaj pojawiający się cel, zanim zniknie, i omijaj pułapki.',
    warianty: [
      { id: 'krecik-szybko', tekst: 'Cel znika bardzo szybko. Traf 10 razy w 15 sekund.' },
      { id: 'krecik-pulapki', tekst: 'Na planszy pojawią się pułapki. Nie klikaj czerwonych pól.' },
      { id: 'krecik-seria', tekst: 'Zdobądź 14 trafień bez żadnej pomyłki.' }
    ]
  },
  {
    slug: 'skill-check', nazwa: 'Próba zręczności',
    opis: 'Zatrzymaj obracający się wskaźnik w wyznaczonej strefie pierścienia.',
    warianty: [
      { id: 'skillcheck-waski', tekst: 'Strefa trafienia jest bardzo wąska. Zdobądź 5 trafień.' },
      { id: 'skillcheck-dwa', tekst: 'Na pierścieniu pojawią się dwie strefy trafienia.' },
      { id: 'skillcheck-odwrotnie', tekst: 'Wskaźnik obraca się w przeciwnym kierunku. Traf 5 razy.' }
    ]
  }
];

@Component({
  selector: 'app-wyzwanie',
  imports: [Nawigacja, ObslugaSpacji, TrenerCelnosci, MinigraRozgrywka],
  templateUrl: './wyzwanie.html',
  styleUrl: './wyzwanie.css'
})
export class Wyzwanie implements OnInit, OnDestroy {
  readonly tl = inject(JezykService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly historiaService = inject(WyzwaniaService);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private startedAt = 0;
  private readonly klucz = 'benchmarkgames-wyzwanie-dnia-v3';
  private zapisanoHistorie = false;

  readonly dzisiaj = computed(() => new Date().toLocaleDateString(this.tl.locale(), { weekday: 'long', day: 'numeric', month: 'long' }));
  readonly etapy = signal<GraDnia[]>([]);
  readonly indeks = signal(0);
  readonly stan = signal<StanReakcji>('start');
  readonly proby = signal(0);
  readonly roznice = signal<number[]>([]);
  readonly komunikat = signal('');
  readonly trybTestera = signal(false);
  readonly restartToken = signal(0);
  readonly aktywny = computed(() => this.etapy()[this.indeks()] ?? null);
  readonly zakonczone = computed(() => this.etapy().length > 0 && this.etapy().every(g => g.ukonczona));
  readonly liczbaUkonczonych = computed(() => this.etapy().filter(g => g.ukonczona).length);
  readonly postep = computed(() => this.etapy().length ? Math.round((this.liczbaUkonczonych() / this.etapy().length) * 100) : 0);
  readonly najlepszaRoznica = computed(() => this.roznice().length ? Math.min(...this.roznice()) : null);
  readonly podejsciaDzisiaj = this.historiaService.podejsciaDzisiaj;
  readonly celSekundy = computed(() => ((this.aktywny()?.celMs ?? 3000) / 1000).toLocaleString(this.tl.locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  readonly tolerancja = computed(() => this.aktywny()?.tolerancjaMs ?? 100);
  readonly limitProb = computed(() => this.aktywny()?.limitProb ?? 3);
  readonly czyZaliczone = computed(() => this.roznice().some(roznica => roznica <= this.tolerancja()));

  ngOnInit(): void { if (isPlatformBrowser(this.platformId)) this.wczytajLubLosuj(); }
  ngOnDestroy(): void { this.wyczyscTimer(); }

  obsluzSpacje(): void {
    if (this.aktywny()?.slug === 'czas-reakcji') this.kliknijPole();
  }

  rozpocznijProbe(): void {
    if (!['start', 'wynik', 'falstart'].includes(this.stan()) || this.proby() >= this.limitProb()) return;
    this.komunikat.set(this.tl.t('Obserwuj pole. Kliknij ponownie, gdy zmieni kolor.'));
    this.stan.set('czekaj');
    this.timer = setTimeout(() => {
      this.timer = null;
      this.stan.set('gotowy');
      this.startedAt = performance.now();
    }, 1400 + Math.random() * 2600);
  }

  kliknijPole(): void {
    if (this.stan() === 'czekaj') {
      this.wyczyscTimer();
      this.proby.update(v => v + 1);
      this.stan.set('falstart');
      this.komunikat.set(this.tl.t('Za wcześnie! To była próba.'));
      return;
    }
    if (this.stan() !== 'gotowy') return;
    const celMs = this.aktywny()?.celMs ?? 3000;
    const roznica = Math.round(Math.abs((performance.now() - this.startedAt) - celMs));
    this.roznice.update(v => [...v, roznica]);
    this.proby.update(v => v + 1);
    this.stan.set('wynik');
    const tolerancja = this.tolerancja();
    this.komunikat.set(roznica <= tolerancja
      ? this.tl.t('Świetnie! Trafiłeś w tolerancję ±{tolerance} ms.').replace('{tolerance}', String(tolerancja))
      : this.tl.t('Różnica od celu: {difference} ms. Spróbuj ponownie.').replace('{difference}', String(roznica)));
  }

  kolejnaProbaLubDalej(): void {
    if (this.proby() < this.limitProb()) {
      this.stan.set('start');
      this.komunikat.set('');
      return;
    }
    if (this.czyZaliczone()) {
      this.zakonczBiezace();
      return;
    }
    this.nieudanePodejscie();
  }

  zakonczTrenerWyzwanie(): void { this.zakonczBiezace(); }
  niezaliczTrenerWyzwanie(): void { this.nieudanePodejscie(); }
  przejdzDalej(): void {
    this.indeks.update(v => v + 1);
    this.resetReakcji();
    this.zapisz();
  }

  powtorzJakoTester(): void {
    this.wyczyscTimer();
    this.etapy.update(lista => lista.map(g => ({ ...g, ukonczona: false })));
    this.indeks.set(0);
    this.trybTestera.set(true);
    this.zapisanoHistorie = false;
    this.restartToken.update(v => v + 1);
    this.resetReakcji();
    this.zapisz();
  }

  private zakonczBiezace(): void {
    const aktualne = this.aktywny();
    if (!aktualne || aktualne.ukonczona) return;
    this.etapy.update(lista => lista.map((gra, i) => i === this.indeks() ? { ...gra, ukonczona: true } : gra));
    this.zapisz();
    if (this.etapy().every(g => g.ukonczona) && !this.zapisanoHistorie) {
      this.historiaService.dodajUkonczone(this.etapy().map(g => g.nazwa), this.trybTestera());
      this.zapisanoHistorie = true;
    }
  }

  private nieudanePodejscie(): void {
    if (!this.trybTestera()) this.historiaService.dodajNieudanePodejscie();
    this.etapy.update(lista => lista.map(gra => ({ ...gra, ukonczona: false })));
    this.indeks.set(0);
    this.zapisanoHistorie = false;
    this.restartToken.update(v => v + 1);
    this.resetReakcji();
    this.komunikat.set(this.tl.t('Nie spełniono wymogu. Dzisiejsze wyzwanie zaczyna się od początku.'));
    this.zapisz();
  }

  private resetReakcji(): void {
    this.wyczyscTimer();
    this.stan.set('start');
    this.proby.set(0);
    this.roznice.set([]);
    this.komunikat.set('');
  }

  private wczytajLubLosuj(): void {
    const dzien = this.dzienKlucz();
    try {
      const zapis = localStorage.getItem(this.klucz);
      if (zapis) {
        const dane = JSON.parse(zapis) as { dzien?: string; etapy?: GraDnia[]; indeks?: number; trybTestera?: boolean };
        if (dane.dzien === dzien && Array.isArray(dane.etapy) && dane.etapy.length >= 3 &&
            dane.etapy.every(g => typeof g.slug === 'string' && typeof g.wariant === 'string' &&
              typeof g.quirk === 'string' && typeof g.ukonczona === 'boolean')) {
          this.etapy.set(dane.etapy);
          this.indeks.set(Math.min(dane.indeks ?? 0, dane.etapy.length - 1));
          this.trybTestera.set(dane.trybTestera ?? false);
          this.zapisanoHistorie = dane.etapy.every(g => g.ukonczona);
          return;
        }
      }
    } catch { /* Uszkodzony zapis zostanie zastąpiony nowym zestawem. */ }

    let seed = Number(dzien.replaceAll('-', ''));
    const losuj = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const pula = [...GRY];
    for (let i = pula.length - 1; i > 0; i--) {
      const j = Math.floor(losuj() * (i + 1));
      [pula[i], pula[j]] = [pula[j], pula[i]];
    }

    const liczba = 3 + Math.floor(losuj() * 3);
    const wybrane = pula.slice(0, liczba).map(definicja => {
      const wariant = definicja.warianty[Math.floor(losuj() * definicja.warianty.length)];
      return {
        slug: definicja.slug,
        nazwa: definicja.nazwa,
        opis: definicja.opis,
        quirk: wariant.tekst,
        wariant: wariant.id,
        ...wariant.parametry,
        ukonczona: false
      } satisfies GraDnia;
    });
    this.etapy.set(wybrane);
    this.indeks.set(0);
    this.trybTestera.set(false);
    this.zapisz();
  }

  private dzienKlucz(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private zapisz(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(this.klucz, JSON.stringify({
        dzien: this.dzienKlucz(), etapy: this.etapy(),
        indeks: this.indeks(), trybTestera: this.trybTestera()
      }));
    } catch { /* Pamięć przeglądarki może być niedostępna. */ }
  }

  private wyczyscTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { RouterLink } from '@angular/router';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { WynikiService } from '../../uslugi/wyniki.service';
import { WyzwaniaService } from '../../uslugi/wyzwania.service';
import type { TrybCelnosci } from '../../uslugi/wyniki.service';
import { JezykService } from '../../uslugi/jezyk.service';
import { WSZYSTKIE_GRY } from '../../dane/gry';

interface PunktWykresu {
  etykieta: string;
  wartosc: number;
  liczbaProbek: number;
  x: number;
  y: number;
}

@Component({
  selector: 'app-statystyki',
  imports: [RouterLink, Nawigacja],
  templateUrl: './statystyki.html',
  styleUrl: './statystyki.css'
})
export class Statystyki {

  constructor() {
    interval(30_000).pipe(takeUntilDestroyed()).subscribe(() => {
      const obecny = this.indeksPodpowiedzi();
      const przesuniecie = 1 + Math.floor(Math.random() * (this.podpowiedziStatystyk.length - 1));
      this.indeksPodpowiedzi.set((obecny + przesuniecie) % this.podpowiedziStatystyk.length);
    });
  }

  readonly tl = inject(JezykService);
  private readonly wynikiService = inject(WynikiService);
  private readonly wyzwaniaService = inject(WyzwaniaService);
  readonly wyniki = this.wynikiService.wyniki;
  readonly wynikiPisania = this.wynikiService.wynikiPisania;
  readonly wynikiCelnosci = this.wynikiService.wynikiCelnosci;
  readonly wynikiMinigier = this.wynikiService.wynikiMinigier;
  readonly ostatnieMinigry = computed(() => [...this.filtrujPoZakresie(this.wynikiMinigier())].reverse().slice(0, 20));
  readonly zakresDat = signal<'7' | '30' | 'all'>('7');
  readonly wynikiReakcjiWOkresie = computed(() => this.filtrujPoZakresie(this.wyniki()));
  readonly wynikiPisaniaWOkresie = computed(() => this.filtrujPoZakresie(this.wynikiPisania()));
  readonly wynikiCelnosciWOkresie = computed(() => this.filtrujPoZakresie(this.wynikiCelnosci()));
  readonly wybranyTrybCelnosci = signal<TrybCelnosci>('klasyczny');
  readonly wynikiCelnosciTrybu = computed(() => this.wynikiCelnosciWOkresie()
    .filter(wynik => wynik.tryb === this.wybranyTrybCelnosci()));
  readonly aktywnaStrona = signal(0);
  readonly liczbaStron = 5;
  readonly podejsciaDzisiaj = this.wyzwaniaService.podejsciaDzisiaj;
  readonly historiaWyzwan = computed(() => [...this.wyzwaniaService.historia()]
    .sort((a, b) => Number(b.przypiete) - Number(a.przypiete) || Date.parse(b.data) - Date.parse(a.data)));

  readonly podpowiedziStatystyk = [
    { tytul: 'Liczy się regularność.', tresc: 'Wróć jutro i spróbuj poprawić choć jeden wynik. Mały progres też jest progressem.' },
    { tytul: 'Sprawdź swój refleks.', tresc: 'Krótkie, regularne sesje pomagają lepiej śledzić własne postępy.' },
    { tytul: 'Podejmij wyzwanie dnia.', tresc: 'Dzisiejsza seria to okazja, by sprawdzić się w kilku różnych minigrach.' },
    { tytul: 'Porównuj swoje wyniki.', tresc: 'Zaglądaj do historii i sprawdzaj, czy ostatnie próby są lepsze od poprzednich.' },
    { tytul: 'Trenuj precyzję.', tresc: 'W Trenerze celności spróbuj trafiać bliżej środka, nie tylko szybciej.' },
    { tytul: 'Pisz dokładniej.', tresc: 'W szybkości pisania dokładność jest równie ważna jak liczba słów na minutę.' },
    { tytul: 'Nie ścigaj się z każdym wynikiem.', tresc: 'Najlepszym punktem odniesienia jest Twój własny poprzedni rekord.' }
  ];
  readonly indeksPodpowiedzi = signal(0);
  readonly aktualnaPodpowiedz = computed(() => this.podpowiedziStatystyk[this.indeksPodpowiedzi()]);

  readonly liczbaWszystkichTreningow = computed(() =>
    this.wyniki().length + this.wynikiPisania().length + this.wynikiCelnosci().length + this.wynikiMinigier().length);
  readonly liczbaProb = computed(() => this.wynikiReakcjiWOkresie().length);
  readonly najlepszyWynik = computed(() => {
    const czasy = this.wynikiReakcjiWOkresie().map(wynik => wynik.czas);
    return czasy.length ? Math.min(...czasy) : null;
  });
  readonly sredniWynik = computed(() => {
    const czasy = this.wynikiReakcjiWOkresie().map(wynik => wynik.czas);
    return czasy.length ? Math.round(czasy.reduce((suma, czas) => suma + czas, 0) / czasy.length) : null;
  });
  readonly ostatnieWyniki = computed(() => [...this.wynikiReakcjiWOkresie()].reverse().slice(0, 10));
  readonly najlepszeWpm = computed(() => this.wynikiPisaniaWOkresie().length
    ? Math.max(...this.wynikiPisaniaWOkresie().map(w => w.wpm)) : null);
  readonly srednieWpm = computed(() => this.wynikiPisaniaWOkresie().length
    ? Math.round(this.wynikiPisaniaWOkresie().reduce((s, w) => s + w.wpm, 0) / this.wynikiPisaniaWOkresie().length) : null);
  readonly sredniaDokladnoscPisania = computed(() => this.wynikiPisaniaWOkresie().length
    ? Math.round(this.wynikiPisaniaWOkresie().reduce((s, w) => s + w.dokladnosc, 0) / this.wynikiPisaniaWOkresie().length) : null);
  readonly lacznaLiczbaBledowPisania = computed(() => this.wynikiPisaniaWOkresie()
    .reduce((suma, wynik) => suma + wynik.bledy, 0));
  readonly ostatniePisanie = computed(() => [...this.wynikiPisaniaWOkresie()].reverse().slice(0, 10));
  readonly liczbaTreningowCelnosci = computed(() => this.wynikiCelnosciTrybu().length);
  readonly najlepszyWynikCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.max(...this.wynikiCelnosciTrybu().map(w => w.punkty)) : null);
  readonly sredniWynikCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.round(this.wynikiCelnosciTrybu().reduce((s, w) => s + w.punkty, 0) / this.wynikiCelnosciTrybu().length) : null);
  readonly sredniaDokladnoscCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.round(this.wynikiCelnosciTrybu().reduce((s, w) => s + w.dokladnosc, 0) / this.wynikiCelnosciTrybu().length) : null);
  readonly sredniaPrecyzjaCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.round(this.wynikiCelnosciTrybu().reduce((s, w) => s + w.sredniaPrecyzja, 0) / this.wynikiCelnosciTrybu().length) : null);
  readonly najlepszaSeriaCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.max(...this.wynikiCelnosciTrybu().map(w => w.najlepszaSeria)) : null);
  readonly lacznaLiczbaTrafienCelnosci = computed(() => this.wynikiCelnosciTrybu()
    .reduce((s, w) => s + w.trafienia, 0));
  readonly sredniCzasTrafieniaCelnosci = computed(() => this.wynikiCelnosciTrybu().length
    ? Math.round(this.wynikiCelnosciTrybu().reduce((s, w) => s + w.sredniCzasTrafieniaMs, 0) / this.wynikiCelnosciTrybu().length) : null);
  readonly lacznaLiczbaPudelCelnosci = computed(() => this.wynikiCelnosciTrybu()
    .reduce((s, w) => s + w.pudla, 0));
  readonly ostatnieCelnosci = computed(() => [...this.wynikiCelnosciTrybu()].reverse().slice(0, 10));

  readonly punktyWykresuReakcji = computed(() =>
    this.przygotujWykres(this.wynikiReakcjiWOkresie(), wynik => wynik.czas));
  readonly punktyWykresuPisania = computed(() =>
    this.przygotujWykres(this.wynikiPisaniaWOkresie(), wynik => wynik.wpm));
  readonly punktyWykresuCelnosci = computed(() =>
    this.przygotujWykres(this.wynikiCelnosciTrybu(), wynik => wynik.punkty));

  wybierzZakresDat(zakres: '7' | '30' | 'all'): void { this.zakresDat.set(zakres); }

  private filtrujPoZakresie<T extends { data: string }>(wyniki: T[]): T[] {
    const zakres = this.zakresDat();
    if (zakres === 'all') return wyniki;
    const od = new Date();
    od.setHours(0, 0, 0, 0);
    od.setDate(od.getDate() - (zakres === '7' ? 6 : 29));
    const granica = od.getTime();
    return wyniki.filter(wynik => {
      const czas = Date.parse(wynik.data);
      return Number.isFinite(czas) && czas >= granica;
    });
  }

  private przygotujWykres<T extends { data: string }>(
    wyniki: T[],
    pobierzWartosc: (wynik: T) => number
  ): PunktWykresu[] {
    const grupy = new Map<string, { data: Date; wartosci: number[] }>();
    for (const wynik of wyniki) {
      const data = new Date(wynik.data);
      if (!Number.isFinite(data.getTime())) continue;
      const klucz = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
      const wartosc = pobierzWartosc(wynik);
      if (!Number.isFinite(wartosc)) continue;
      const grupa = grupy.get(klucz) ?? { data, wartosci: [] };
      grupa.wartosci.push(wartosc);
      grupy.set(klucz, grupa);
    }

    const dni = [...grupy.values()].sort((a, b) => a.data.getTime() - b.data.getTime());
    if (!dni.length) return [];
    const srednie = dni.map(dzien =>
      dzien.wartosci.reduce((suma, wartosc) => suma + wartosc, 0) / dzien.wartosci.length);
    const minimum = Math.min(...srednie);
    const maksimum = Math.max(...srednie);
    const roznica = maksimum - minimum || Math.max(1, Math.abs(maksimum) * 0.15);
    const dol = minimum - roznica * 0.12;
    const gora = maksimum + roznica * 0.12;

    return dni.map((dzien, indeks) => {
      const wartosc = Math.round(srednie[indeks] * 10) / 10;
      return {
        etykieta: dzien.data.toLocaleDateString(this.tl.locale(), { day: '2-digit', month: '2-digit' }),
        wartosc,
        liczbaProbek: dzien.wartosci.length,
        x: dni.length === 1 ? 320 : 24 + (indeks / (dni.length - 1)) * 592,
        y: 160 - ((srednie[indeks] - dol) / (gora - dol)) * 126
      };
    });
  }

  punktySvg(punkty: PunktWykresu[]): string {
    return punkty.map(punkt => `${punkt.x},${punkt.y}`).join(' ');
  }

  wybierzTrybCelnosci(tryb: TrybCelnosci): void { this.wybranyTrybCelnosci.set(tryb); }

  ustawStrone(numer: number): void {
    if (numer >= 0 && numer < this.liczbaStron) this.aktywnaStrona.set(numer);
  }

  poprzedniaStrona(): void { this.ustawStrone((this.aktywnaStrona() - 1 + this.liczbaStron) % this.liczbaStron); }
  nastepnaStrona(): void { this.ustawStrone((this.aktywnaStrona() + 1) % this.liczbaStron); }

  formatujDate(data: string): string {
    return new Date(data).toLocaleString(this.tl.locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  etykietaTrybuCelnosci(tryb: string): string {
    const etykieta = ({ klasyczny: 'Klasyczny', precyzja: 'Precyzja', ruchome: 'Ruchome cele' } as Record<string, string>)[tryb] ?? tryb;
    return this.tl.t(etykieta);
  }

  etykietaDlugosci(dlugosc: string): string {
    const etykieta = ({ krotki: 'Krótki', sredni: 'Średni', dlugi: 'Długi' } as Record<string, string>)[dlugosc] ?? dlugosc;
    return this.tl.t(etykieta);
  }

  etykietaMinigry(slug: string): string {
    const gra = WSZYSTKIE_GRY.find(element => element.slug === slug);
    return this.tl.t(gra?.nazwa ?? 'Minigra');
  }

  przelaczPrzypiecie(id: string): void { this.wyzwaniaService.przelaczPrzypiecie(id); }
}
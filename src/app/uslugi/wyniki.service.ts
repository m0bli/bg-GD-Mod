import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface WynikReakcji {
  czas: number;
  data: string;
}

export interface WynikPisania {
  wpm: number;
  dokladnosc: number;
  bledy: number;
  czasMs: number;
  dlugosc: string;
  data: string;
}

export interface WynikMinigry {
  slug: string;
  punkty: number;
  sukces: boolean;
  data: string;
}

export type TrybCelnosci = 'klasyczny' | 'precyzja' | 'ruchome';

export interface WynikCelnosci {
  tryb: TrybCelnosci;
  punkty: number;
  trafienia: number;
  pudla: number;
  dokladnosc: number;
  sredniaPrecyzja: number;
  najlepszaSeria: number;
  czasMs: number;
  sredniCzasTrafieniaMs: number;
  data: string;
}

@Injectable({ providedIn: 'root' })
export class WynikiService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly klucz = 'benchmarkgames-wyniki-reakcji-v1';
  private readonly kluczPisania = 'benchmarkgames-wyniki-pisania-v1';
  private readonly kluczCelnosci = 'benchmarkgames-wyniki-celnosci-v1';
  private readonly kluczMinigier = 'benchmarkgames-wyniki-minigier-v1';

  readonly wyniki = signal<WynikReakcji[]>(this.odczytaj<WynikReakcji[]>(this.klucz, []));
  readonly wynikiPisania = signal<WynikPisania[]>(this.odczytaj<WynikPisania[]>(this.kluczPisania, []));
  readonly wynikiCelnosci = signal<WynikCelnosci[]>(this.odczytaj<WynikCelnosci[]>(this.kluczCelnosci, []));
  readonly wynikiMinigier = signal<WynikMinigry[]>(this.odczytaj<WynikMinigry[]>(this.kluczMinigier, []));

  dodajWynik(czas: number): void {
    if (!Number.isFinite(czas) || czas <= 0) return;
    const noweWyniki = [...this.wyniki(), { czas: Math.round(czas), data: new Date().toISOString() }].slice(-100);
    this.wyniki.set(noweWyniki);
    this.zapisz(this.klucz, noweWyniki);
  }

  dodajWynikPisania(wynik: Omit<WynikPisania, 'data'>): void {
    if (!Number.isFinite(wynik.wpm) || !Number.isFinite(wynik.dokladnosc) ||
        !Number.isFinite(wynik.bledy) || !Number.isFinite(wynik.czasMs)) return;
    const nowe = [...this.wynikiPisania(), { ...wynik, data: new Date().toISOString() }].slice(-100);
    this.wynikiPisania.set(nowe);
    this.zapisz(this.kluczPisania, nowe);
  }

  dodajWynikCelnosci(wynik: Omit<WynikCelnosci, 'data'>): void {
    if (!Number.isFinite(wynik.punkty) || !Number.isFinite(wynik.trafienia) ||
        !Number.isFinite(wynik.pudla) || !Number.isFinite(wynik.dokladnosc) ||
        !Number.isFinite(wynik.sredniaPrecyzja) || !Number.isFinite(wynik.najlepszaSeria) ||
        !Number.isFinite(wynik.czasMs) || !Number.isFinite(wynik.sredniCzasTrafieniaMs)) return;
    const nowe = [...this.wynikiCelnosci(), { ...wynik, data: new Date().toISOString() }].slice(-100);
    this.wynikiCelnosci.set(nowe);
    this.zapisz(this.kluczCelnosci, nowe);
  }

  dodajWynikMinigry(slug: string, punkty: number, sukces: boolean): void {
    if (!slug.trim() || !Number.isFinite(punkty)) return;
    const nowe = [...this.wynikiMinigier(), {
      slug, punkty: Math.max(0, Math.round(punkty)), sukces,
      data: new Date().toISOString()
    }].slice(-100);
    this.wynikiMinigier.set(nowe);
    this.zapisz(this.kluczMinigier, nowe);
  }

  private odczytaj<T>(klucz: string, domyslne: T): T {
    if (!isPlatformBrowser(this.platformId)) return domyslne;
    try {
      const zapis = localStorage.getItem(klucz);
      if (!zapis) return domyslne;
      const dane = JSON.parse(zapis) as T;
      return Array.isArray(dane) ? dane.slice(-100) as T : domyslne;
    } catch { return domyslne; }
  }

  private zapisz(klucz: string, wartosc: unknown): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try { localStorage.setItem(klucz, JSON.stringify(wartosc)); }
    catch { /* Brak miejsca lub blokada pamięci nie powinna zatrzymać gry. */ }
  }
}

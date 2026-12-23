import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface HistoriaWyzwania {
  id: string;
  data: string;
  nazwyGier: string[];
  liczbaGier: number;
  testowe: boolean;
  przypiete: boolean;
}

interface PodejsciaDnia {
  dzien: string;
  liczba: number;
}

@Injectable({ providedIn: 'root' })
export class WyzwaniaService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly klucz = 'benchmarkgames-historia-wyzwan-v1';
  private readonly kluczPodejsc = 'benchmarkgames-podejscia-wyzwania-v1';
  readonly historia = signal<HistoriaWyzwania[]>(this.odczytaj());
  readonly podejsciaDzisiaj = signal<PodejsciaDnia>(this.odczytajPodejscia());

  dodajUkonczone(nazwyGier: string[], testowe: boolean): void {
    if (!isPlatformBrowser(this.platformId) || !nazwyGier.length) return;
    const wpis: HistoriaWyzwania = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      data: new Date().toISOString(),
      nazwyGier: [...nazwyGier],
      liczbaGier: nazwyGier.length,
      testowe,
      przypiete: false
    };
    this.zapisz([wpis, ...this.historia()].slice(0, 30));
  }

  dodajNieudanePodejscie(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const dzien = this.dzisiajKlucz();
    const poprzednie = this.podejsciaDzisiaj();
    const nowe = { dzien, liczba: (poprzednie.dzien === dzien ? poprzednie.liczba : 0) + 1 };
    this.podejsciaDzisiaj.set(nowe);
    try { localStorage.setItem(this.kluczPodejsc, JSON.stringify(nowe)); } catch { /* Pamięć może być niedostępna. */ }
  }

  przelaczPrzypiecie(id: string): void {
    this.zapisz(this.historia().map(wpis => wpis.id === id ? { ...wpis, przypiete: !wpis.przypiete } : wpis));
  }

  private dzisiajKlucz(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private odczytajPodejscia(): PodejsciaDnia {
    const domyslne = { dzien: this.dzisiajKlucz(), liczba: 0 };
    if (!isPlatformBrowser(this.platformId)) return domyslne;
    try {
      const zapis = localStorage.getItem(this.kluczPodejsc);
      if (!zapis) return domyslne;
      const dane = JSON.parse(zapis) as PodejsciaDnia;
      return dane?.dzien === domyslne.dzien && Number.isFinite(dane.liczba) && dane.liczba >= 0
        ? dane : domyslne;
    } catch { return domyslne; }
  }

  private odczytaj(): HistoriaWyzwania[] {
    if (!isPlatformBrowser(this.platformId)) return [];
    try {
      const dane: unknown = JSON.parse(localStorage.getItem(this.klucz) ?? '[]');
      if (!Array.isArray(dane)) return [];
      return dane.filter((w): w is HistoriaWyzwania =>
        !!w && typeof w.id === 'string' && typeof w.data === 'string' &&
        Array.isArray(w.nazwyGier) && w.nazwyGier.every((n: unknown) => typeof n === 'string') &&
        typeof w.testowe === 'boolean' && typeof w.przypiete === 'boolean'
      ).slice(0, 30);
    } catch { return []; }
  }

  private zapisz(wpisy: HistoriaWyzwania[]): void {
    this.historia.set(wpisy);
    if (!isPlatformBrowser(this.platformId)) return;
    try { localStorage.setItem(this.klucz, JSON.stringify(wpisy)); } catch { /* Pamięć może być niedostępna. */ }
  }
}
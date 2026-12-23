import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { TLUMACZENIA } from './tlumaczenia/podstawowe';
import { UZUPELNIENIA } from './tlumaczenia/uzupelnienia';
import { TLUMACZENIA_WIDOKOW } from './tlumaczenia/widokow';
import { DODATKOWE_TLUMACZENIA } from './tlumaczenia/dodatkowe';
import { TLUMACZENIA_MINIGIER_EN, TLUMACZENIA_MINIGIER_ES, TLUMACZENIA_MINIGIER_FR, TLUMACZENIA_MINIGIER_HI, TLUMACZENIA_MINIGIER_ZH } from './tlumaczenia/minigry';

export type KodJezyka = 'pl' | 'en' | 'es' | 'fr' | 'hi' | 'zh';

export interface OpcjaJezyka {
  kod: KodJezyka;
  flaga: string;
  nazwa: string;
  nazwaOjczysta: string;
  region: string;
}

@Injectable({ providedIn: 'root' })
export class JezykService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly dokument = inject(DOCUMENT);
  private readonly klucz = 'benchmarkgames-jezyk-v1';

  readonly opcje: OpcjaJezyka[] = [
    { kod: 'pl', flaga: '🇵🇱', nazwa: 'Polski', nazwaOjczysta: 'Polski', region: 'Polska' },
    { kod: 'en', flaga: '🇬🇧', nazwa: 'Angielski', nazwaOjczysta: 'English', region: 'Wielka Brytania' },
    { kod: 'es', flaga: '🇪🇸', nazwa: 'Hiszpański', nazwaOjczysta: 'Español', region: 'Hiszpania i Ameryka Łacińska' },
    { kod: 'fr', flaga: '🇫🇷', nazwa: 'Francuski', nazwaOjczysta: 'Français', region: 'Francja i kraje frankofońskie' },
    { kod: 'hi', flaga: '🇮🇳', nazwa: 'Hindi', nazwaOjczysta: 'हिन्दी', region: 'Indie' },
    { kod: 'zh', flaga: '🇨🇳', nazwa: 'Chiński mandaryński', nazwaOjczysta: '简体中文', region: 'Chiny' }
  ];

  readonly jezyk = signal<KodJezyka>(this.odczytaj());

  constructor() { this.aktualizujJezykDokumentu(); }
  readonly wybrany = () => this.opcje.find(opcja => opcja.kod === this.jezyk()) ?? this.opcje[0];

  t(tekst: string): string {
    if (this.jezyk() === 'pl') return tekst;
    return TLUMACZENIA[this.jezyk()]?.[tekst] ?? tekst;
  }

  locale(): string {
    return ({ pl: 'pl-PL', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', hi: 'hi-IN', zh: 'zh-CN' } as const)[this.jezyk()];
  }

  ustaw(kod: KodJezyka): void {
    this.jezyk.set(kod);
    this.aktualizujJezykDokumentu();
    if (!isPlatformBrowser(this.platformId)) return;
    try { localStorage.setItem(this.klucz, kod); } catch { /* Język pozostaje aktywny do końca sesji. */ }
  }

  private aktualizujJezykDokumentu(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.dokument.documentElement.lang = this.locale();
  }

  private odczytaj(): KodJezyka {
    if (!isPlatformBrowser(this.platformId)) return 'pl';
    try {
      const zapis = localStorage.getItem(this.klucz);
      return zapis === 'en' || zapis === 'es' || zapis === 'fr' || zapis === 'hi' || zapis === 'zh' ? zapis : 'pl';
    } catch { return 'pl'; }
  }
}

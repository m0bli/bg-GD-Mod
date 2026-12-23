import { Component, computed, inject, signal } from '@angular/core';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { UstawieniaService } from '../../uslugi/ustawienia.service';
import { JezykService, type KodJezyka } from '../../uslugi/jezyk.service';

@Component({
  selector: 'app-ustawienia',
  imports: [Nawigacja],
  templateUrl: './ustawienia.html',
  styleUrl: './ustawienia.css'
})
export class Ustawienia {
  readonly ustawienia = inject(UstawieniaService);
  readonly tl = inject(JezykService);
  readonly podswietlonyJezyk = signal<KodJezyka | null>(null);
  readonly opcjaPodgladu = computed(() => this.tl.opcje.find(opcja => opcja.kod === (this.podswietlonyJezyk() ?? this.tl.jezyk())) ?? this.tl.opcje[0]);
  // Przybliżone położenie państw na podkładzie mapy politycznej świata.
  readonly pozycjeMapy: Record<KodJezyka, { x: number; y: number }> = {
    pl: { x: 56, y: 22 }, en: { x: 47, y: 19 }, es: { x: 47, y: 32 },
    fr: { x: 52, y: 27 }, hi: { x: 71, y: 42 }, zh: { x: 79, y: 32 }
  };

  podgladJezyka(kod: KodJezyka | null): void { this.podswietlonyJezyk.set(kod); }
  wybierzJezyk(kod: KodJezyka): void { this.tl.ustaw(kod); this.podswietlonyJezyk.set(kod); }

  zmienMotyw(event: Event): void {
    this.ustawienia.ustawTrybCiemny((event.target as HTMLInputElement).checked);
  }

  zmienAnimacje(event: Event): void {
    this.ustawienia.ustawOgraniczenieAnimacji((event.target as HTMLInputElement).checked);
  }
}

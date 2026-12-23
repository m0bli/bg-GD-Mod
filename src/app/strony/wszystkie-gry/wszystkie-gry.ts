import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MiniGra, WSZYSTKIE_GRY } from '../../dane/gry';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { JezykService } from '../../uslugi/jezyk.service';

@Component({
  selector: 'app-wszystkie-gry',
  imports: [RouterLink, Nawigacja],
  templateUrl: './wszystkie-gry.html',
  styleUrl: './wszystkie-gry.css'
})
export class WszystkieGry {
  readonly tl = inject(JezykService);
  readonly wszystkieGry = WSZYSTKIE_GRY;
  readonly szukanaFraza = signal('');
  readonly wybranaKategoria = signal('Wszystkie');
  readonly kategorie = ['Wszystkie', 'Refleks', 'Precyzja', 'Pamięć', 'Koncentracja', 'Pisanie', 'Spostrzegawczość'];

  readonly przefiltrowaneGry = computed(() => {
    const fraza = this.szukanaFraza().trim().toLocaleLowerCase(this.tl.locale());
    const kategoria = this.wybranaKategoria();

    return this.wszystkieGry.filter((gra: MiniGra) => {
      const pasujeKategoria = kategoria === 'Wszystkie' || gra.kategoria === kategoria;
      const tekst = `${this.tl.t(gra.nazwa)} ${this.tl.t(gra.opis)} ${this.tl.t(gra.kategoria)}`.toLocaleLowerCase(this.tl.locale());
      return pasujeKategoria && (!fraza || tekst.includes(fraza));
    });
  });

  ustawFraze(event: Event): void {
    const pole = event.target as HTMLInputElement | null;
    this.szukanaFraza.set(pole?.value ?? '');
  }

  ustawKategorie(kategoria: string): void {
    this.wybranaKategoria.set(kategoria);
  }
}

import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MiniGra, WSZYSTKIE_GRY } from '../../dane/gry';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { JezykService } from '../../uslugi/jezyk.service';

@Component({
  selector: 'app-glowna',
  imports: [RouterLink, Nawigacja],
  templateUrl: './glowna.html',
  styleUrl: './glowna.css'
})
export class Glowna implements OnInit, OnDestroy {
  readonly tl = inject(JezykService);
  readonly widoczneGry = signal<MiniGra[]>([]);
  readonly losowaMinigra = signal<MiniGra>(WSZYSTKIE_GRY[1]);
  readonly uruchamianaGra = signal<string | null>(null);
  readonly zmianaZestawu = signal(false);
  readonly codzienneWyzwanie = WSZYSTKIE_GRY.find(gra => gra.slug === 'czas-reakcji')!;

  private zegar: ReturnType<typeof setTimeout> | undefined;
  private opoznienie: ReturnType<typeof setTimeout> | undefined;
  private przejscieTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly router: Router) {}

  ngOnInit(): void {
    this.losujGry();
    this.zaplanujLosowanie();
  }

  ngOnDestroy(): void {
    if (this.zegar) clearTimeout(this.zegar);
    if (this.opoznienie) clearTimeout(this.opoznienie);
    if (this.przejscieTimer) clearTimeout(this.przejscieTimer);
  }

  otworzGre(gra: MiniGra): void {
    if (this.uruchamianaGra()) return;

    this.uruchamianaGra.set(gra.slug);
    this.opoznienie = setTimeout(() => {
      void this.router.navigate(['/gra', gra.slug]);
    }, 220);
  }

  private losujGry(): void {
    // Fisher–Yates: każda kolejność jest równie prawdopodobna.
    const pula = [...WSZYSTKIE_GRY];
    for (let i = pula.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pula[i], pula[j]] = [pula[j], pula[i]];
    }
    const wybrane = pula.slice(0, 4);
    const pozostale = pula.slice(4);

    this.widoczneGry.set(wybrane);
    this.losowaMinigra.set(pozostale[Math.floor(Math.random() * pozostale.length)]);
  }

  private zaplanujLosowanie(): void {
    this.zegar = setTimeout(() => {
      this.zmianaZestawu.set(true);
      this.przejscieTimer = setTimeout(() => {
        this.losujGry();
        this.zmianaZestawu.set(false);
        this.zaplanujLosowanie();
      }, 280);
    }, 20000 + Math.floor(Math.random() * 10001));
  }
}

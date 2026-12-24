export const SZEROKOSC_PLANSZY = 640;
export const WYSOKOSC_PLANSZY = 240;
export const PODLOGA = 196;
export const X_KOSTKI = 84;
export const BOK_KOSTKI = 28;
export const SZEROKOSC_KOLCA = 36;
export const KROK = 1 / 240;

export const PREDKOSC = 400;
const GRAWITACJA = 2150;
const IMPULS_SKOKU = 530;
const ODSTEP_PAR = 360;
const PIERWSZA_PARA = X_KOSTKI + 325;

export const TRUDNOSCI = [
  { nazwa: 'Easy', odstep: 108 },
  { nazwa: 'Normal', odstep: 94 },
  { nazwa: 'Hard', odstep: 80 },
  { nazwa: 'Insane', odstep: 66 },
  { nazwa: 'Demon', odstep: 55 }
] as const;

export interface Kolec {
  x: number;
  podstawa: number;
  czubek: number;
}

export class PlanszaPrzeszkod {
  y = PODLOGA - BOK_KOSTKI;
  obrot = 0;
  dystans = 0;
  wynik = 0;
  trafienie = false;

  private predkoscY = 0;
  private xPary = PIERWSZA_PARA;
  private obrotStartu = 0;

  constructor(private readonly odstep: number) {}

  skocz(): void {
    if (this.trafienie || this.y < PODLOGA - BOK_KOSTKI) return;
    this.predkoscY = -IMPULS_SKOKU;
    this.obrotStartu = this.obrot;
  }

  kolce(nastepnaPara = false): [Kolec, Kolec] {
    const x = this.xPary + (nastepnaPara ? ODSTEP_PAR : 0);
    return [
      { x: x - this.odstep, podstawa: 100, czubek: 153 },
      { x, podstawa: PODLOGA, czubek: 162 }
    ];
  }

  krok(): void {
    if (this.trafienie) return;

    const przesuniecie = PREDKOSC * KROK;
    this.dystans += przesuniecie;
    this.xPary -= przesuniecie;

    const ziemia = PODLOGA - BOK_KOSTKI;
    if (this.y < ziemia || this.predkoscY < 0) {
      this.predkoscY += GRAWITACJA * KROK;
      this.y = Math.min(ziemia, this.y + this.predkoscY * KROK);
      this.obrot += Math.PI * GRAWITACJA / (2 * IMPULS_SKOKU) * KROK;
      if (this.y === ziemia) {
        this.predkoscY = 0;
        this.obrot = (this.obrotStartu + Math.PI) % (2 * Math.PI);
      }
    }

    this.trafienie = this.kolce().some(kolec => this.kolizja(kolec));
    if (this.xPary + SZEROKOSC_KOLCA <= X_KOSTKI) {
      this.wynik++;
      this.xPary += ODSTEP_PAR;
    }
  }

  private kolizja({ x, podstawa, czubek }: Kolec): boolean {
    const dolKostki = this.y + BOK_KOSTKI;
    if (this.y >= Math.max(podstawa, czubek) || dolKostki <= Math.min(podstawa, czubek)) {
      return false;
    }

    // Najszerszy przekrój trójkąta w pionowym zakresie hitboxa.
    const przekroj = podstawa < czubek ? Math.max(this.y, podstawa) : Math.min(dolKostki, podstawa);
    const srodek = x + SZEROKOSC_KOLCA / 2;
    const polowa = (SZEROKOSC_KOLCA / 2) * Math.abs((przekroj - czubek) / (podstawa - czubek));
    return X_KOSTKI + BOK_KOSTKI > srodek - polowa && X_KOSTKI < srodek + polowa;
  }
}

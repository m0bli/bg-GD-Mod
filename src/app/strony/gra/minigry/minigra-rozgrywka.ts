import { Component, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject, signal } from '@angular/core';
import { JezykService } from '../../../uslugi/jezyk.service';
import { WynikiService } from '../../../uslugi/wyniki.service';

type StanMinigry = 'start' | 'podglad' | 'gra' | 'wynik';
interface KolorOpcja { klucz: string; hex: string; }

@Component({
  selector: 'app-minigra-rozgrywka',
  standalone: true,
  templateUrl: './minigra-rozgrywka.html',
  styleUrl: './minigra-rozgrywka.css'
})
export class MinigraRozgrywka implements OnChanges, OnDestroy {
  readonly tl = inject(JezykService);
  private readonly wynikiService = inject(WynikiService);
  @Input() slug = '';
  @Input() wariant = 'standard';
  @Input() trybWyzwania = false;
  @Input() restartToken = 0;
  @Output() zaliczono = new EventEmitter<void>();
  @Output() niezaliczono = new EventEmitter<void>();

  readonly stan = signal<StanMinigry>('start');
  readonly sukces = signal(false);
  readonly punkty = signal(0);
  readonly runda = signal(0);
  readonly pudla = signal(0);
  readonly czasPozostaly = signal(20);

  readonly wzorPodgladu = signal<number[]>([]);
  readonly polaKwadratow = signal<number[]>([]);
  readonly zaznaczoneKwadraty = signal<number[]>([]);
  private wzorDocelowy: number[] = [];
  readonly ciagLiczb = signal('');
  readonly wpisanyCiag = signal('');
  readonly slowoStroopa = signal('Czerwony');
  readonly kolorStroopa = signal('Niebieski');
  readonly opcjeKolorow: KolorOpcja[] = [
    { klucz: 'Czerwony', hex: '#e65e67' },
    { klucz: 'Niebieski', hex: '#4c86d8' },
    { klucz: 'Zielony', hex: '#389b75' },
    { klucz: 'Żółty', hex: '#d8ad32' },
    { klucz: 'Fioletowy', hex: '#9364c7' },
    { klucz: 'Pomarańczowy', hex: '#e88a3a' }
  ];
  readonly polaKolorow = signal<string[]>([]);
  readonly celKoloru = signal(0);
  private specjalnyKolor = '#000000';
  private bazowyKolor = '#777777';
  readonly pozycjaKrecika = signal(-1);
  readonly pozycjaPulapki = signal(-1);
  readonly trafionePoleKrecika = signal(-1);
  private poprzedniaPozycjaKrecika = -1;
  readonly trafieniaKrecika = signal(0);
  readonly katWskazowki = signal(0);
  readonly katyCelu = signal<number[]>([110]);
  readonly szerokoscStrefySkill = signal(40);
  readonly promienStrefySkill = 90;
  readonly gruboscStrefySkill = signal(22);
  readonly trafieniaSkill = signal(0);
  readonly pudlaSkill = signal(0);
  readonly kierunekWskazowki = signal(1);
  readonly tekstDoWpisania = signal('');
  readonly wpisanyTekst = signal('');
  readonly bledyPisania = signal(0);

  private timeout: ReturnType<typeof setTimeout> | null = null;
  private odpowiedzTimeout: ReturnType<typeof setTimeout> | null = null;
  private krecikRuchTimeout: ReturnType<typeof setTimeout> | null = null;
  private efektTrafieniaTimeout: ReturnType<typeof setTimeout> | null = null;
  private skillFrameId: number | null = null;
  private skillAngleAt = 0;
  private skillTimeAt = 0;
  private skillSpeed = 210;
  private ruchInterval: ReturnType<typeof setInterval> | null = null;
  private czasInterval: ReturnType<typeof setInterval> | null = null;
  private wyemitowanoWynik = false;
  private zapisanoSamodzielnyWynik = false;

  get nazwaKlucza(): string {
    return ({
      'pamiec-kwadraty': 'Pamięć kwadratów', 'pamiec-liczb': 'Pamięć liczb',
      'test-stroopa': 'Test Stroopa', 'roznica-kolorow': 'Różnica kolorów',
      'uderz-krecika': 'Uderz krecika', 'skill-check': 'Próba zręczności',
      'szybkosc-pisania': 'Szybkość pisania'
    } as Record<string, string>)[this.slug] ?? 'Minigra';
  }

  rozmiarSiatkiKwadratow(): number { return 3 + this.runda(); }

  get opisKlucza(): string {
    return ({
      'pamiec-kwadraty': 'Zapamiętaj podświetlone pola i odtwórz ich układ.',
      'pamiec-liczb': 'Zapamiętaj ciąg cyfr, zanim zniknie z ekranu.',
      'test-stroopa': 'Wybierz odpowiedź zgodną z poleceniem, ignorując rozpraszające informacje.',
      'roznica-kolorow': 'Znajdź jedno pole o innym odcieniu.',
      'uderz-krecika': 'Klikaj pojawiający się cel, zanim zniknie.',
      'skill-check': 'Naciśnij w odpowiednim momencie, gdy wskaźnik znajdzie się w zaznaczonym polu.',
      'szybkosc-pisania': 'Przepisz krótki tekst możliwie szybko i dokładnie.'
    } as Record<string, string>)[this.slug] ?? '';
  }

  pobierzHexKoloru(klucz: string): string {
    return this.opcjeKolorow.find(k => k.klucz === klucz)?.hex ?? '#ffffff';
  }

  ngOnChanges(changes: SimpleChanges): void {
    const zmieniono = ['slug', 'wariant', 'restartToken'].some(key =>
      !!changes[key] && !changes[key].firstChange);
    if (!zmieniono) return;
    this.wyczyscTimery();
    this.wyczyscStan();
    this.stan.set('start');
    this.wyemitowanoWynik = false;
    this.zapisanoSamodzielnyWynik = false;
  }

  ngOnDestroy(): void { this.wyczyscTimery(); }

  rozpocznij(): void {
    this.wyczyscTimery();
    this.wyczyscStan();
    this.wyemitowanoWynik = false;
    this.zapisanoSamodzielnyWynik = false;
    switch (this.slug) {
      case 'pamiec-kwadraty': this.noweKwadraty(); break;
      case 'pamiec-liczb': this.nowyCiagLiczb(); break;
      case 'test-stroopa': this.nowyStroop(); break;
      case 'roznica-kolorow': this.noweKolory(); break;
      case 'uderz-krecika': this.rozpocznijKrecika(); break;
      case 'skill-check': this.rozpocznijSkillCheck(); break;
      case 'szybkosc-pisania': this.rozpocznijPisanie(); break;
      default: this.zakoncz(false);
    }
  }

  ponow(): void { this.rozpocznij(); }

  // Pamięć kwadratów
  kliknijKwadrat(indeks: number): void {
    if (this.stan() !== 'gra') return;
    this.zaznaczoneKwadraty.update(lista => lista.includes(indeks)
      ? lista.filter(v => v !== indeks) : [...lista, indeks]);
  }

  sprawdzKwadraty(): void {
    const zaznaczone = this.zaznaczoneKwadraty();
    const trafione = zaznaczone.filter(v => this.wzorDocelowy.includes(v)).length;
    const pomylki = zaznaczone.length - trafione;
    const brakujace = this.wzorDocelowy.length - trafione;
    const poprawnie = this.wariant === 'kwadraty-jedna-pomylka'
      ? pomylki + brakujace <= 1 : pomylki === 0 && brakujace === 0;
    if (!poprawnie) { this.pudla.update(v => v + 1); this.zakoncz(false); return; }
    this.punkty.update(v => v + 100);
    if (this.trybWyzwania && this.runda() >= 4) { this.zakoncz(true); return; }
    this.runda.update(v => v + 1);
    this.noweKwadraty();
  }

  private noweKwadraty(): void {
    const bok = this.rozmiarSiatkiKwadratow();
    const liczba = Math.min(bok * bok - 1, 3 + this.runda());
    const pula = Array.from({ length: bok * bok }, (_, i) => i);
    for (let i = pula.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pula[i], pula[j]] = [pula[j], pula[i]];
    }
    this.polaKwadratow.set(pula);
    const wzor = pula.slice(0, liczba);
    this.wzorPodgladu.set(wzor);
    this.wzorDocelowy = this.wariant === 'kwadraty-lustro'
      ? wzor.map(i => Math.floor(i / bok) * bok + (bok - 1 - i % bok)) : [...wzor];
    this.zaznaczoneKwadraty.set([]);
    this.stan.set('podglad');
    this.timeout = setTimeout(() => { this.timeout = null; this.stan.set('gra'); },
      this.wariant === 'kwadraty-szybko' ? 550 : 1100);
  }

  // Pamięć liczb
  private nowyCiagLiczb(): void {
    const dlugosc = 4 + Math.floor(this.runda() / 2);
    let liczby = '';
    if (this.wariant === 'liczby-bez-powtorzen') {
      const pula = '0123456789'.split('');
      while (liczby.length < dlugosc) {
        const indeks = Math.floor(Math.random() * pula.length);
        liczby += pula.splice(indeks, 1)[0];
      }
    } else {
      for (let i = 0; i < dlugosc; i++) liczby += Math.floor(Math.random() * 10);
    }
    this.ciagLiczb.set(liczby);
    this.wpisanyCiag.set('');
    this.stan.set('podglad');
    this.timeout = setTimeout(() => { this.timeout = null; this.stan.set('gra'); },
      this.wariant === 'liczby-szybko' ? 650 : 1450);
  }

  sprawdzLiczby(): void {
    const oczekiwane = this.wariant === 'liczby-odwrotnie'
      ? [...this.ciagLiczb()].reverse().join('') : this.ciagLiczb();
    if (this.wpisanyCiag().trim() !== oczekiwane) {
      this.pudla.update(v => v + 1); this.zakoncz(false); return;
    }
    this.punkty.update(v => v + 100);
    if (this.trybWyzwania && this.runda() >= 3) { this.zakoncz(true); return; }
    this.runda.update(v => v + 1);
    this.nowyCiagLiczb();
  }

  // Test Stroopa
  private nowyStroop(): void {
    const opcje = this.opcjeKolorow;
    const slowo = opcje[Math.floor(Math.random() * opcje.length)].klucz;
    let kolor = opcje[Math.floor(Math.random() * opcje.length)].klucz;
    while (kolor === slowo) kolor = opcje[Math.floor(Math.random() * opcje.length)].klucz;
    this.slowoStroopa.set(slowo);
    this.kolorStroopa.set(kolor);
    this.stan.set('gra');
    if (this.runda() === 0) this.uruchomLimitCzasu(this.wariant === 'stroop-szybko' ? 20 : 30);
    if (this.wariant === 'stroop-szybko') {
      this.odpowiedzTimeout = setTimeout(() => {
        this.odpowiedzTimeout = null;
        this.nastepnyStroop(false);
      }, 1700);
    }
  }

  odpowiedzStroop(odpowiedz: string): void {
    if (this.stan() !== 'gra') return;
    if (this.odpowiedzTimeout !== null) clearTimeout(this.odpowiedzTimeout);
    this.odpowiedzTimeout = null;
    const cel = this.wariant === 'stroop-odwrotnie' ? this.slowoStroopa() : this.kolorStroopa();
    this.nastepnyStroop(odpowiedz === cel);
  }

  private nastepnyStroop(poprawnie: boolean): void {
    if (this.odpowiedzTimeout !== null) clearTimeout(this.odpowiedzTimeout);
    this.odpowiedzTimeout = null;
    if (!poprawnie && this.wariant !== 'stroop-seria') { this.zakoncz(false); return; }
    if (!poprawnie) this.pudla.update(v => v + 1);
    else this.punkty.update(v => v + 100);
    if (this.wariant === 'stroop-seria' && this.pudla() >= 2) { this.zakoncz(false); return; }
    const limitRund = this.wariant === 'stroop-seria' ? 11 : 9;
    if (this.trybWyzwania && this.runda() >= limitRund) { this.zakoncz(true); return; }
    this.runda.update(v => v + 1);
    this.nowyStroop();
  }

  // Różnica kolorów
  private noweKolory(): void {
    const hue = Math.floor(Math.random() * 360);
    const roznica = this.wariant === 'kolory-trudne' ? 7 : this.wariant === 'kolory-szybko' ? 12 : 20;
    this.bazowyKolor = 'hsl(' + hue + ' 58% 55%)';
    this.specjalnyKolor = 'hsl(' + hue + ' 72% ' + Math.min(78, 55 + roznica) + '%)';
    const bok = 4 + this.runda();
    const pola = Array.from({ length: bok * bok }, () => this.bazowyKolor);
    const cel = Math.floor(Math.random() * pola.length);
    pola[cel] = this.specjalnyKolor;
    this.polaKolorow.set(pola);
    this.celKoloru.set(cel);
    this.stan.set('gra');
    if (this.runda() === 0) this.uruchomLimitCzasu(this.wariant === 'kolory-szybko' ? 12 : 45);
    if (this.wariant === 'kolory-ruchome' && this.ruchInterval === null) {
      this.ruchInterval = setInterval(() => {
        if (this.stan() !== 'gra') return;
        const polaNowe = [...this.polaKolorow()];
        const poprzedni = this.celKoloru();
        let nastepny = Math.floor(Math.random() * polaNowe.length);
        while (nastepny === poprzedni) nastepny = Math.floor(Math.random() * polaNowe.length);
        polaNowe[poprzedni] = this.bazowyKolor;
        polaNowe[nastepny] = this.specjalnyKolor;
        this.polaKolorow.set(polaNowe);
        this.celKoloru.set(nastepny);
      }, 900);
    }
  }

  kliknijKolor(indeks: number): void {
    if (this.stan() !== 'gra') return;
    if (indeks !== this.celKoloru()) {
      this.pudla.update(v => v + 1);
      if (this.wariant === 'kolory-trudne' || this.pudla() >= 2) this.zakoncz(false);
      return;
    }
    this.punkty.update(v => v + 100);
    const limitRund = this.wariant === 'kolory-szybko' ? 7 : 4;
    if (this.trybWyzwania && this.runda() >= limitRund) { this.zakoncz(true); return; }
    this.runda.update(v => v + 1);
    this.noweKolory();
  }

  // Uderz krecika
  private rozpocznijKrecika(): void {
    this.trafieniaKrecika.set(0);
    const limit = this.wariant === 'krecik-szybko' ? 15 : 20;
    this.czasPozostaly.set(this.trybWyzwania ? limit : 0);
    this.poprzedniaPozycjaKrecika = -1;
    this.stan.set('gra');
    this.losujPozycjeKrecika();
    this.zaplanujRuchKrecika();
    if (this.trybWyzwania) {
      this.czasInterval = setInterval(() => this.czasPozostaly.update(v => Math.max(0, v - 1)), 1000);
      this.timeout = setTimeout(() => {
        this.timeout = null; this.zakoncz(this.trafieniaKrecika() >= this.celTrafienKrecika());
      }, limit * 1000);
    }
  }

  private zaplanujRuchKrecika(): void {
    const przyspieszenie = Math.min(260, this.trafieniaKrecika() * 7);
    const opoznienie = Math.max(230, (this.wariant === 'krecik-szybko' ? 430 : 720) - przyspieszenie)
      + Math.random() * 520;
    this.krecikRuchTimeout = setTimeout(() => {
      this.krecikRuchTimeout = null;
      if (this.stan() !== 'gra') return;
      this.losujPozycjeKrecika();
      this.zaplanujRuchKrecika();
    }, opoznienie);
  }

  private celTrafienKrecika(): number { return this.wariant === 'krecik-seria' ? 14 : 10; }

  private losujPozycjeKrecika(): void {
    const mozliwe = Array.from({ length: 9 }, (_, i) => i)
      .filter(i => i !== this.poprzedniaPozycjaKrecika);
    const pozycja = mozliwe[Math.floor(Math.random() * mozliwe.length)];
    this.poprzedniaPozycjaKrecika = pozycja;
    this.pozycjaKrecika.set(pozycja);
    const pulapki = mozliwe.filter(i => i !== pozycja);
    this.pozycjaPulapki.set(this.wariant === 'krecik-pulapki'
      ? pulapki[Math.floor(Math.random() * pulapki.length)] : -1);
  }

  kliknijPoleKrecika(indeks: number): void {
    if (this.stan() !== 'gra') return;
    if (indeks === this.pozycjaKrecika()) {
      this.trafionePoleKrecika.set(indeks);
      if (this.efektTrafieniaTimeout !== null) clearTimeout(this.efektTrafieniaTimeout);
      this.efektTrafieniaTimeout = setTimeout(() => {
        this.trafionePoleKrecika.set(-1);
        this.efektTrafieniaTimeout = null;
      }, 420);
      this.trafieniaKrecika.update(v => v + 1);
      this.punkty.update(v => v + 100);
      if (this.trybWyzwania && this.trafieniaKrecika() >= this.celTrafienKrecika()) { this.zakoncz(true); return; }
      if (this.krecikRuchTimeout !== null) clearTimeout(this.krecikRuchTimeout);
      this.krecikRuchTimeout = null;
      this.losujPozycjeKrecika();
      this.zaplanujRuchKrecika();
      return;
    }
    const trafionoPulapke = indeks === this.pozycjaPulapki();
    this.pudla.update(v => v + 1);
    if (this.wariant === 'krecik-seria' || (trafionoPulapke && this.wariant === 'krecik-pulapki') || this.pudla() >= 3) {
      this.zakoncz(false);
    }
  }

  // Próba zręczności na obracającym się pierścieniu
  private rozpocznijSkillCheck(): void {
    this.trafieniaSkill.set(0);
    this.szerokoscStrefySkill.set(this.wariant === 'skillcheck-waski' ? 16 : 16);
    this.gruboscStrefySkill.set(8);
    this.pudlaSkill.set(0);
    this.kierunekWskazowki.set(this.wariant === 'skillcheck-odwrotnie' ? -1 : 1);
    const startowyKat = Math.floor(Math.random() * 360);
    this.skillAngleAt = startowyKat;
    this.skillTimeAt = performance.now();
    this.skillSpeed = 210;
    this.katWskazowki.set(startowyKat);
    this.losujStrefySkillCheck();
    this.stan.set('gra');
    this.uruchomPetleSkillCheck();
  }

  private losujStrefySkillCheck(): void {
    const pierwsza = Math.floor(Math.random() * 300) + 30;
    this.katyCelu.set(this.wariant === 'skillcheck-dwa'
      ? [pierwsza, (pierwsza + 155) % 360] : [pierwsza]);
  }

  private sciezkaLukuSkill(kat: number, szerokosc: number): string {
    const promien = this.promienStrefySkill;
    const punkt = (stopnie: number) => {
      const radiany = stopnie * Math.PI / 180;
      return { x: 140 - promien * Math.sin(radiany), y: 140 + promien * Math.cos(radiany) };
    };
    const start = punkt(kat - szerokosc / 2);
    const koniec = punkt(kat + szerokosc / 2);
    return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${promien} ${promien} 0 0 1 ${koniec.x.toFixed(3)} ${koniec.y.toFixed(3)}`;
  }

  sciezkaStrefySkill(kat: number): string {
    return this.sciezkaLukuSkill(kat, this.szerokoscStrefySkill());
  }



  private aktualnyKatSkill(czas = performance.now()): number {
    const przesuniecie = this.kierunekWskazowki() * this.skillSpeed * (czas - this.skillTimeAt) / 1000;
    return ((this.skillAngleAt + przesuniecie) % 360 + 360) % 360;
  }

  private uruchomPetleSkillCheck(): void {
    const klatka = () => {
      if (this.stan() !== 'gra' || this.slug !== 'skill-check') return;
      this.katWskazowki.set(this.aktualnyKatSkill());
      this.skillFrameId = requestAnimationFrame(klatka);
    };
    this.skillFrameId = requestAnimationFrame(klatka);
  }

  private zakotwiczKatSkill(czas = performance.now()): number {
    const kat = this.aktualnyKatSkill(czas);
    this.skillAngleAt = kat;
    this.skillTimeAt = czas;
    this.katWskazowki.set(kat);
    return kat;
  }

  czyTrafienieSkill(kat: number, cel: number): boolean {
    // Wskazówka przecina łuk na promieniu 90. Trafienie obejmuje wyłącznie
    // grubość widocznej kreski łuku i wskazówki — bez dodatkowej strefy.
    const roznica = Math.abs(((kat - cel + 540) % 360) - 180);
    const polowaHitboxa = (this.gruboscStrefySkill() / 2 + 4.25) / this.promienStrefySkill * 180 / Math.PI;
    return roznica <= this.szerokoscStrefySkill() / 2 + polowaHitboxa;
  }

  @HostListener('window:keydown', ['$event'])
  obsluzKlawiszSkill(event: KeyboardEvent): void {
    if (event.code !== 'Space' || this.slug !== 'skill-check' || this.stan() !== 'gra') return;
    event.preventDefault();
    this.kliknijSkillCheck();
  }

  kliknijSkillCheck(): void {
    if (this.stan() !== 'gra') return;
    const teraz = performance.now();
    const kat = this.zakotwiczKatSkill(teraz);
    const trafienie = this.katyCelu().some(cel => this.czyTrafienieSkill(kat, cel));
    if (trafienie) {
      this.trafieniaSkill.update(v => v + 1);
      this.punkty.update(v => v + (this.wariant === 'skillcheck-waski' ? 200 : 150));
      this.skillSpeed = Math.min(620, this.skillSpeed + 32);
      this.kierunekWskazowki.update(kierunek => kierunek * -1);
      if (this.trybWyzwania && this.trafieniaSkill() >= 5) { this.zakoncz(true); return; }
      this.losujStrefySkillCheck();
    } else {
      this.pudlaSkill.update(v => v + 1);
      if (this.pudlaSkill() >= 3) { this.zakoncz(false); return; }
      this.losujStrefySkillCheck();
    }
  }

  // Szybkość pisania w wyzwaniu
  private rozpocznijPisanie(): void {
    const tekst = this.wariant === 'pisanie-dlugi'
      ? 'Dokładność, rytm i koncentracja pomagają osiągać lepsze wyniki podczas każdego treningu.'
      : 'Spokojny rytm pomaga pisać szybko i dokładnie.';
    this.tekstDoWpisania.set(this.tl.t(tekst));
    this.wpisanyTekst.set('');
    this.bledyPisania.set(0);
    if (this.wariant === 'pisanie-pamiec') {
      this.stan.set('podglad');
      this.timeout = setTimeout(() => { this.timeout = null; this.stan.set('gra'); }, 1800);
    } else this.stan.set('gra');
  }

  aktualizujPisanie(event: Event): void {
    if (this.stan() !== 'gra') return;
    const wartosc = (event.target as HTMLInputElement).value.slice(0, this.tekstDoWpisania().length);
    this.wpisanyTekst.set(wartosc);
    const tekst = [...this.tekstDoWpisania()];
    const bledy = [...wartosc].filter((znak, i) => znak !== tekst[i]).length;
    this.bledyPisania.set(bledy);
    if (wartosc.length === tekst.length) {
      const bezBledow = wartosc === this.tekstDoWpisania();
      const poprawnie = bezBledow || (this.wariant !== 'pisanie-bezbledne' && bledy <= 2);
      this.punkty.set(poprawnie ? Math.max(100, 1000 - bledy * 100) : 0);
      this.zakoncz(poprawnie);
    }
  }

  private zakoncz(sukces: boolean): void {
    if (this.stan() === 'wynik') return;
    this.wyczyscTimery();
    this.sukces.set(sukces);
    this.stan.set('wynik');
    if (!this.trybWyzwania && !this.zapisanoSamodzielnyWynik) {
      this.zapisanoSamodzielnyWynik = true;
      this.wynikiService.dodajWynikMinigry(this.slug, this.punkty(), sukces);
    }
    if (this.trybWyzwania && !this.wyemitowanoWynik) {
      this.wyemitowanoWynik = true;
      if (sukces) this.zaliczono.emit();
      else this.niezaliczono.emit();
    }
  }

  private wyczyscStan(): void {
    this.sukces.set(false); this.punkty.set(0); this.runda.set(0); this.pudla.set(0);
    this.wzorPodgladu.set([]); this.polaKwadratow.set([]); this.zaznaczoneKwadraty.set([]);
    this.ciagLiczb.set(''); this.wpisanyCiag.set('');
    this.polaKolorow.set([]); this.pozycjaKrecika.set(-1); this.pozycjaPulapki.set(-1);
    this.trafieniaKrecika.set(0); this.trafionePoleKrecika.set(-1); this.poprzedniaPozycjaKrecika = -1;
    this.trafieniaSkill.set(0); this.szerokoscStrefySkill.set(16); this.gruboscStrefySkill.set(8); this.pudlaSkill.set(0);
    this.skillAngleAt = 0; this.skillTimeAt = 0; this.skillSpeed = 210;
    this.wpisanyTekst.set(''); this.bledyPisania.set(0); this.czasPozostaly.set(20);
  }

  private uruchomLimitCzasu(sekundy: number): void {
    this.czasPozostaly.set(sekundy);
    this.czasInterval = setInterval(() => this.czasPozostaly.update(v => Math.max(0, v - 1)), 1000);
    this.timeout = setTimeout(() => {
      this.timeout = null;
      this.zakoncz(!this.trybWyzwania && this.punkty() > 0);
    }, sekundy * 1000);
  }

  zablokujWklejanie(event: ClipboardEvent): void { event.preventDefault(); }

  private wyczyscTimery(): void {
    if (this.timeout !== null) clearTimeout(this.timeout);
    if (this.odpowiedzTimeout !== null) clearTimeout(this.odpowiedzTimeout);
    if (this.krecikRuchTimeout !== null) clearTimeout(this.krecikRuchTimeout);
    if (this.efektTrafieniaTimeout !== null) clearTimeout(this.efektTrafieniaTimeout);
    if (this.skillFrameId !== null) cancelAnimationFrame(this.skillFrameId);
    if (this.ruchInterval !== null) clearInterval(this.ruchInterval);
    if (this.czasInterval !== null) clearInterval(this.czasInterval);
    this.timeout = this.odpowiedzTimeout = this.krecikRuchTimeout = this.efektTrafieniaTimeout = null;
    this.skillFrameId = null;
    this.ruchInterval = this.czasInterval = null;
  }
}
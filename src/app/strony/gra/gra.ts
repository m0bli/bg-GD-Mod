import { Component, OnDestroy, OnInit, computed, signal, inject, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Nawigacja } from '../../wspolne/nawigacja/nawigacja';
import { WSZYSTKIE_GRY } from '../../dane/gry';
import { WynikiService } from '../../uslugi/wyniki.service';
import { ObslugaSpacji } from '../../wspolne/dyrektywy/obsluga-spacji.directive';
import { TrenerCelnosci } from './trener-celnosci/trener-celnosci';
import { MinigraRozgrywka } from './minigry/minigra-rozgrywka';
import { UnikajPrzeszkod } from './unikaj-przeszkod/unikaj-przeszkod';
import { JezykService, type KodJezyka } from '../../uslugi/jezyk.service';

type StanReakcji = 'start' | 'czekanie' | 'teraz' | 'zaWczesnie' | 'wynik';
type DlugoscTekstu = 'krotki' | 'sredni' | 'dlugi';

const TEKSTY: Record<DlugoscTekstu, string[]> = {
  krotki: [
    'Szybkość to nie wszystko, liczy się również dokładność.',
    'Każda próba pomaga poprawić tempo i kontrolę nad klawiaturą.',
    'Regularny trening rozwija refleks, pamięć oraz koncentrację.',
    'Spokojny rytm często daje lepszy wynik niż pośpiech.',
    'Najważniejsza jest dokładność, a szybkość przyjdzie z czasem.',
    'Dobra technika pisania zaczyna się od uważności.',
    'Małe kroki prowadzą do dużych postępów.',
    'Skupienie pomaga pisać szybciej i popełniać mniej błędów.',
    'Najpierw zadbaj o rytm, później zwiększaj tempo.',
    'Systematyczny trening przynosi najlepsze rezultaty.',
    'Krótka przerwa pomaga odzyskać skupienie i wrócić do pracy z nową energią.',
    'Najlepszy wynik to taki, który potrafisz później powtórzyć.',
    'Dobrze dobrane tempo pozwala uniknąć niepotrzebnych pomyłek.',
    'Każdy znak ma swoje miejsce, a każdy ruch może być trochę pewniejszy.',
    'Nie ścigaj się z klawiaturą. Znajdź rytm, który działa dla ciebie.',
    'Dokładność buduje dobry nawyk, a dobry nawyk przynosi szybkość.',
    'Zanim przyspieszysz, upewnij się, że nie tracisz kontroli nad tekstem.',
    'Regularne ćwiczenia są skuteczniejsze niż jedna bardzo długa sesja.',
    'Wolniejsze, poprawne słowa są lepszym początkiem niż szybkie literówki.',
    'Skup wzrok na kolejnych wyrazach i pozwól palcom pracować płynnie.',
    'Każda ukończona próba pokazuje, nad czym warto jeszcze popracować.',
    'Równy rytm pomaga utrzymać koncentrację nawet przy dłuższym tekście.'
  ],
  sredni: [
    'Szybkość pisania zależy nie tylko od ruchów palców, ale również od skupienia i znajomości klawiatury. Ćwicząc regularnie, można stopniowo poprawiać swój wynik.',
    'Każda kolejna próba pomaga lepiej kontrolować tempo pisania. Warto zachować równowagę między szybkością a dokładnością, ponieważ nawet drobne pomyłki wpływają na końcowy rezultat.',
    'BenchmarkGames pozwala sprawdzić refleks, pamięć, koncentrację i szybkość. Traktuj każdy wynik jako punkt odniesienia do następnego treningu.',
    'Dobra technika pisania polega na płynności i ograniczaniu niepotrzebnych ruchów. Nie próbuj przyspieszać za wszelką cenę, jeśli prowadzi to do większej liczby błędów.',
    'Podczas przepisywania tekstu staraj się patrzeć kilka słów naprzód. Dzięki temu łatwiej utrzymać płynność i nie zatrzymywać się po każdym wpisanym znaku.',
    'Klawiatura staje się bardziej naturalnym narzędziem, gdy ćwiczysz regularnie. Zwracaj uwagę na poprawność znaków, spacji i interpunkcji.',
    'Podczas treningu nie musisz od razu osiągać rekordowego tempa. Najpierw postaraj się pisać równo, bez przypadkowych przerw i zbędnych poprawek. Kiedy ruchy staną się pewniejsze, szybkość zacznie rosnąć w naturalny sposób.',
    'W dłuższym tekście łatwo zgubić rytm, szczególnie gdy pojawiają się przecinki, liczby albo mniej znane słowa. Zamiast przyspieszać na siłę, zachowaj spokój i skup się na kolejnym fragmencie. Dobra kontrola pomaga utrzymać dokładność do samego końca.',
    'Każdy test jest krótkim pomiarem umiejętności w danym momencie. Na wynik wpływają skupienie, znajomość tekstu i wygoda korzystania z klawiatury. Porównuj kilka prób, obserwuj średnią i szukaj drobnych zmian, które poprawiają płynność pisania.',
    'Warto ćwiczyć na różnych tekstach, ponieważ powtarzanie jednego fragmentu szybko prowadzi do zapamiętania jego treści. Nowe zdania wymagają większej uwagi i lepiej sprawdzają, czy potrafisz utrzymać tempo bez zgadywania kolejnych słów.',
    'Dobre pisanie to połączenie precyzji, rytmu i cierpliwości. Zwracaj uwagę na spacje oraz znaki interpunkcyjne, bo one również są częścią tekstu. Nawet niewielka poprawa dokładności może sprawić, że końcowy wynik będzie bardziej stabilny.',
    'Kiedy ćwiczysz regularnie, łatwiej zauważyć, które fragmenty sprawiają trudność. Niektóre słowa wymagają większej uwagi, a przy innych palce poruszają się niemal automatycznie. Wykorzystaj wyniki, aby świadomie pracować nad swoim tempem.'
  ],
  dlugi: [
    'Szybkie pisanie wymaga połączenia kilku umiejętności. Ważna jest znajomość układu klawiatury, płynność ruchów oraz koncentracja na przepisywanym tekście. Z czasem palce zaczynają poruszać się bardziej automatycznie, a wzrok może skupić się na kolejnych słowach.',
    'Wynik testu zależy od tempa, ale również od dokładności. Każdy błędny znak zostaje policzony, nawet jeśli później poprawisz go klawiszem Backspace. Dzięki temu rezultat lepiej pokazuje rzeczywistą liczbę pomyłek podczas pisania.',
    'Regularne ćwiczenia pomagają budować pewność podczas korzystania z klawiatury. Zacznij od krótkich tekstów, a później przejdź do dłuższych fragmentów. Staraj się utrzymywać równomierne tempo i nie zapominaj o poprawnym wpisywaniu znaków.',
    'Dobra szybkość pisania nie polega wyłącznie na jak najszybszym naciskaniu klawiszy. Równie ważne jest przewidywanie kolejnych wyrazów, zachowanie rytmu i ograniczanie liczby pomyłek. Warto obserwować swoje wyniki z kilku prób, zamiast oceniać umiejętności na podstawie jednego podejścia.',
    'Najlepszy sposób na poprawę tempa to trening, który stopniowo zwiększa trudność. Zacznij od tekstów, w których czujesz się swobodnie, a później wybieraj dłuższe fragmenty z bardziej zróżnicowanym słownictwem. Dzięki temu ćwiczysz nie tylko szybkość ruchów, ale też utrzymywanie uwagi przez dłuższy czas.',
    'Podczas przepisywania ważne jest, aby nie pomijać znaków, nawet gdy wydają się mało istotne. Przecinek, kropka czy pojedyncza spacja wpływają na dokładność tak samo jak litera. Świadome kontrolowanie całego zapisu pomaga wypracować nawyk, który przydaje się także poza samym testem.',
    'Jeżeli popełnisz błąd, nie traktuj go jako powodu do przerywania całej próby. Zwróć uwagę, co go spowodowało, popraw tekst i kontynuuj w równym tempie. Rejestrowanie pomyłek pozwala uczciwiej porównywać podejścia i sprawdzać, czy poprawa szybkości nie odbywa się kosztem dokładności.',
    'Dłuższe ćwiczenia wymagają rozsądnego rozłożenia uwagi. Zamiast skupiać się wyłącznie na aktualnym znaku, staraj się obejmować wzrokiem niewielki fragment tekstu do przodu. Nie chodzi o zgadywanie, lecz o płynne przygotowanie się do kolejnych słów i ograniczenie niepotrzebnych przerw.',
    'Postęp w pisaniu nie zawsze jest widoczny po jednej próbie. Na rezultat wpływa zmęczenie, znajomość fragmentu i chwilowe rozproszenie. Dlatego warto wracać do testu co jakiś czas, sprawdzać średnią prędkość oraz dokładność i porównywać wyniki z dłuższego okresu, a nie tylko pojedyncze rekordy.'
  ]
};

@Component({
  selector: 'app-gra',
  imports: [RouterLink, Nawigacja, ObslugaSpacji, TrenerCelnosci, MinigraRozgrywka, UnikajPrzeszkod],
  templateUrl: './gra.html',
  styleUrls: ['./gra-wspolne.css', './gra-czas-reakcji.css', './gra-szybkosc-pisania.css']
})
export class Gra implements OnInit, OnDestroy {
  readonly tl = inject(JezykService);
  private readonly route = inject(ActivatedRoute);
  private readonly wynikiService = inject(WynikiService);
  readonly nazwa = signal('Nie znaleziono gry');
  readonly opis = signal('Ta gra nie istnieje w katalogu.');
  readonly slug = signal('');
  private readonly unikajPrzeszkod = viewChild(UnikajPrzeszkod);
  readonly czyCzasReakcji = signal(false);
  readonly czySzybkoscPisania = signal(false);
  readonly czyTrenerCelnosci = signal(false);
  readonly stan = signal<StanReakcji>('start');
  readonly ostatniCzas = signal<number | null>(null);
  readonly dlugoscTekstu = signal<DlugoscTekstu>('sredni');
  readonly tekst = signal('');
  readonly wpisanyTekst = signal('');
  readonly czasPisania = signal<number | null>(null);
  readonly zakonczonePisanie = signal(false);
  readonly czyPowiekszony = signal(false);
  readonly startPisania = signal<number | null>(null);
  readonly liczbaBledow = signal(0);
  readonly liczbaWpisanychZnakow = signal(0);
  readonly literyTekstu = computed(() => Array.from(this.tekst()));
  readonly dokladnosc = computed(() => this.liczbaWpisanychZnakow()
    ? Math.max(0, Math.round((this.liczbaWpisanychZnakow() - this.liczbaBledow()) / this.liczbaWpisanychZnakow() * 100)) : 100);
  readonly wpm = computed(() => this.czasPisania() && this.czasPisania()! > 0
    ? Math.max(0, Math.round(((this.liczbaWpisanychZnakow() - this.liczbaBledow()) / 5) / (this.czasPisania()! / 60000))) : 0);
  readonly najlepszyWynik = computed(() => {
    const czasy = this.wynikiService.wyniki().map(wynik => wynik.czas);
    return czasy.length ? Math.min(...czasy) : null;
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  private momentStartu = 0;

  constructor() { this.tekst.set(this.tekstyDlaJezyka('sredni')[0]); }

  private tekstyDlaJezyka(dlugosc: DlugoscTekstu): string[] {
    const lokalne: Partial<Record<KodJezyka, Record<DlugoscTekstu, string[]>>> = {
      en: { krotki: ['Accuracy comes before speed.'], sredni: ['Typing speed depends on rhythm, accuracy and familiarity with the keyboard. Practise regularly to improve your results.'], dlugi: ['Good typing combines a steady rhythm, accurate keystrokes and focus. Look slightly ahead in the sentence, keep your pace comfortable and remember that punctuation and spaces matter just as much as letters.'] },
      es: { krotki: ['La precisión es más importante que la velocidad.'], sredni: ['La velocidad al escribir depende del ritmo, la precisión y el conocimiento del teclado. Practica con regularidad para mejorar tus resultados.'], dlugi: ['Escribir bien combina ritmo, precisión y concentración. Intenta mirar unas palabras por delante, mantén un ritmo cómodo y recuerda que los espacios y los signos de puntuación también cuentan.'] },
      fr: { krotki: ['La précision compte autant que la vitesse.'], sredni: ['La vitesse de frappe dépend du rythme, de la précision et de la connaissance du clavier. Entraînez-vous régulièrement pour progresser.'], dlugi: ['Une bonne frappe associe un rythme régulier, des touches précises et de la concentration. Regardez quelques mots à l’avance, gardez un rythme confortable et n’oubliez pas que les espaces et la ponctuation comptent aussi.'] },
      hi: { krotki: ['गति से अधिक सटीकता ज़रूरी है।'], sredni: ['टाइपिंग की गति लय, सटीकता और कीबोर्ड की जानकारी पर निर्भर करती है। नियमित अभ्यास से आप अपना परिणाम बेहतर कर सकते हैं।'], dlugi: ['अच्छी टाइपिंग के लिए स्थिर लय, सही अक्षर और एकाग्रता ज़रूरी है। वाक्य में कुछ शब्द आगे तक देखें, सहज गति बनाए रखें और याद रखें कि विराम चिह्न व खाली जगह भी उतने ही महत्वपूर्ण हैं।'] },
      zh: { krotki: ['准确比速度更重要。'], sredni: ['打字速度取决于节奏、准确性以及对键盘的熟悉程度。坚持练习可以逐步提高成绩。'], dlugi: ['良好的打字需要稳定的节奏、准确的按键和专注力。试着提前观察后面的几个词，保持舒适的速度，并记住空格和标点同样重要。'] }
    };
    return lokalne[this.tl.jezyk()]?.[dlugosc] ?? TEKSTY[dlugosc];
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    const gra = WSZYSTKIE_GRY.find(element => element.slug === slug);
    if (!gra) return;
    this.slug.set(slug); this.nazwa.set(gra.nazwa); this.opis.set(gra.opis);
    this.czyCzasReakcji.set(gra.slug === 'czas-reakcji');
    this.czySzybkoscPisania.set(gra.slug === 'szybkosc-pisania');
    this.czyTrenerCelnosci.set(gra.slug === 'trener-celnosci');
  }

  ngOnDestroy(): void { if (this.timer) clearTimeout(this.timer); }

  czyMinigraSpecjalna(): boolean {
    return ['pamiec-kwadraty', 'pamiec-liczb', 'test-stroopa', 'roznica-kolorow',
      'uderz-krecika', 'skill-check'].includes(this.slug());
  }

  obsluzSpacje(): void {
    this.unikajPrzeszkod()?.akcja();
    if (!this.czyCzasReakcji()) return;
    if (this.stan() === 'wynik' || this.stan() === 'zaWczesnie') {
      this.rozpocznijTest();
      return;
    }
    this.kliknijPlansze();
  }

  kliknijPlansze(): void {
    const stan = this.stan();
    if (stan === 'start') { this.rozpocznijTest(); return; }
    if (stan === 'czekanie') {
      if (this.timer) clearTimeout(this.timer);
      this.timer = undefined;
      this.stan.set('zaWczesnie');
      return;
    }
    if (stan === 'teraz') {
      // performance.now() jest monotoniczny i dokładniejszy niż Date.now().
      const czas = Math.max(0, performance.now() - this.momentStartu);
      this.ostatniCzas.set(Math.round(czas));
      this.wynikiService.dodajWynik(czas);
      this.stan.set('wynik');
    }
  }

  rozpocznijTest(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.ostatniCzas.set(null);
    this.stan.set('czekanie');
    const opoznienie = 1200 + Math.floor(Math.random() * 2600);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      // Punkt startowy pomiaru to ten sam callback, który natychmiast zmienia stan planszy.
      this.momentStartu = performance.now();
      this.stan.set('teraz');
    }, opoznienie);
  }

  zmienDlugosc(dlugosc: string): void {
    if (dlugosc === 'krotki' || dlugosc === 'sredni' || dlugosc === 'dlugi') {
      this.dlugoscTekstu.set(dlugosc);
      this.nowaProbaPisania();
    }
  }

  przelaczPowiekszenie(): void {
    this.czyPowiekszony.update(wartosc => !wartosc);
  }

  blokujKopiowanie(event: ClipboardEvent): void {
    event.preventDefault();
  }

  blokujWklejanie(event: Event): void {
    event.preventDefault();
  }

  rejestrujWprowadzanie(event: Event): void {
    if (this.zakonczonePisanie()) return;
    const input = event as InputEvent;
    if (/^insertFrom(?:Paste|Drop)/.test(input.inputType)) {
      event.preventDefault();
      return;
    }
    if (!input.inputType.startsWith('insert')) return;
    const pole = event.target as HTMLTextAreaElement;
    const wprowadzane = input.data ?? input.dataTransfer?.getData('text') ?? '';
    if (!wprowadzane) return;

    const pozycja = pole.selectionStart;
    const koniecZaznaczenia = pole.selectionEnd;
    const wolneMiejsca = this.tekst().length - (pole.value.length - (koniecZaznaczenia - pozycja));
    const znaki = Array.from(wprowadzane).slice(0, Math.max(0, wolneMiejsca));
    if (!znaki.length) return;

    if (this.startPisania() === null) this.startPisania.set(performance.now());
    this.liczbaWpisanychZnakow.update(liczba => liczba + znaki.length);
    const bledy = znaki.filter((znak, indeks) => znak !== this.literyTekstu()[pozycja + indeks]).length;
    if (bledy) this.liczbaBledow.update(liczba => liczba + bledy);
  }

  aktualizujPisanie(event: Event): void {
    if (this.zakonczonePisanie()) return;
    const pole = event.target as HTMLTextAreaElement;
    const wartosc = pole.value.slice(0, this.tekst().length);
    this.wpisanyTekst.set(wartosc);
    if (wartosc.length === this.tekst().length) {
      const start = this.startPisania() ?? performance.now();
      const czas = Math.max(1, Math.round(performance.now() - start));
      this.czasPisania.set(czas);
      this.zakonczonePisanie.set(true);
      this.wynikiService.dodajWynikPisania({
        wpm: this.wpm(),
        dokladnosc: this.dokladnosc(),
        bledy: this.liczbaBledow(),
        czasMs: czas,
        dlugosc: this.dlugoscTekstu()
      });
    }
  }

  nowaProbaPisania(): void {
    const pula = this.tekstyDlaJezyka(this.dlugoscTekstu());
    const pozostale = pula.filter(t => t !== this.tekst());
    const nowy = pozostale[Math.floor(Math.random() * pozostale.length)] ?? pula[0];
    this.tekst.set(nowy);
    this.wpisanyTekst.set('');
    this.czasPisania.set(null);
    this.startPisania.set(null);
    this.liczbaBledow.set(0);
    this.liczbaWpisanychZnakow.set(0);
    this.zakonczonePisanie.set(false);
  }
}
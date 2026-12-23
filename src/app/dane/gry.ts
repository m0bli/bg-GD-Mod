export interface MiniGra {
  slug: string;
  nazwa: string;
  opis: string;
  kategoria: string;
  symbol: string;
  kolor: string;
  gotowa: boolean;
}

export const WSZYSTKIE_GRY: MiniGra[] = [
  { slug: 'czas-reakcji', nazwa: 'Czas reakcji', opis: 'Jak szybko reagujesz na zielony sygnał?', kategoria: 'Refleks', symbol: '◉', kolor: '#7252a8', gotowa: true },
  { slug: 'trener-celnosci', nazwa: 'Trener celności', opis: 'Trafiaj w cele, ćwicz precyzję i buduj serie.', kategoria: 'Precyzja', symbol: '⌖', kolor: '#477a9c', gotowa: true },
  { slug: 'pamiec-kwadraty', nazwa: 'Pamięć kwadratów', opis: 'Zapamiętaj układ podświetlonych pól.', kategoria: 'Pamięć', symbol: '▦', kolor: '#bd6581', gotowa: true },
  { slug: 'pamiec-liczb', nazwa: 'Pamięć liczb', opis: 'Ile cyfr zdołasz zapamiętać?', kategoria: 'Pamięć', symbol: '123', kolor: '#c77a36', gotowa: true },
  { slug: 'test-stroopa', nazwa: 'Test Stroopa', opis: 'Nie daj się zmylić kolorom i słowom.', kategoria: 'Koncentracja', symbol: 'Aa', kolor: '#548568', gotowa: true },
  { slug: 'szybkosc-pisania', nazwa: 'Szybkość pisania', opis: 'Przepisz tekst i sprawdź swoje tempo oraz dokładność.', kategoria: 'Pisanie', symbol: '⌨', kolor: '#438d88', gotowa: true },
  { slug: 'roznica-kolorow', nazwa: 'Różnica kolorów', opis: 'Znajdź pole o innym odcieniu.', kategoria: 'Spostrzegawczość', symbol: '◩', kolor: '#b18b35', gotowa: true },
  { slug: 'uderz-krecika', nazwa: 'Uderz krecika', opis: 'Klikaj szybko pojawiające się cele.', kategoria: 'Refleks', symbol: '✳', kolor: '#bc5b4e', gotowa: true },
  { slug: 'skill-check', nazwa: 'Próba zręczności', opis: 'Zatrzymaj obracający się wskaźnik w wyznaczonej strefie.', kategoria: 'Refleks', symbol: '◴', kolor: '#4c86d8', gotowa: true },
  { slug: 'ukladanka-15', nazwa: 'Układanka 15', opis: 'Ułóż ponumerowane kafelki w prawidłowej kolejności.', kategoria: 'Pamięć', symbol: '▤', kolor: '#9b7ac7', gotowa: false },
  { slug: 'sekwencja-rytmu', nazwa: 'Sekwencja rytmu', opis: 'Odtwórz sekwencję dźwięków i kliknięć.', kategoria: 'Koncentracja', symbol: '♫', kolor: '#c17a91', gotowa: false },
  { slug: 'unikaj-przeszkod', nazwa: 'Unikaj przeszkód', opis: 'Przetrwaj serię ruchomych przeszkód i utrzymaj koncentrację.', kategoria: 'Refleks', symbol: '◇', kolor: '#568b9b', gotowa: true }
];

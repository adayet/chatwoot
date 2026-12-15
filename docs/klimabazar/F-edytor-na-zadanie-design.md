# F-edytor-na-żądanie — edytor odpowiedzi pokazywany dopiero po kliknięciu „Odpowiedz"

**Data:** 2026-12-15 · **Marker:** `KLIMABAZAR F-edytor-na-zadanie` · **Warstwa:** fork frontu (Vue) + i18n, bez backendu i migracji

## Cel biznesowy (słowa właściciela)
> „Edytor odpowiedzi jest cały czas widoczny, a np. w klientach pocztowych pojawia się dopiero jak kliknę na odpowiedz."

Pod wątkiem domyślnie widać tylko cienki pasek z przyciskami **Odpowiedz** i **Notatka**. Pełny edytor (`ReplyBox`) rozwija się na żądanie i zwija po wysłaniu. Wątek dostaje prawie całą wysokość ekranu.

## Ustalenia (brainstorming 2026-12-15)
- **Wariant A** (pasek na dole w miejscu edytora). Odrzucony wariant B (przyciski i edytor wewnątrz przewijanego wątku, jak w Gmailu) — przebudowa `MessageList` i przewijania, większe ryzyko konfliktów z upstreamem.
- **Zakres:** wszystkie skrzynki / kanały, desktop i telefon jednakowo.
- **Bez** ustawienia „edytor zawsze / na żądanie" (YAGNI) — nowe zachowanie dla wszystkich.

## Zachowanie

### Stan domyślny po otwarciu rozmowy
- **Zwinięty**: pasek z dwoma przyciskami — „Odpowiedz" (ikona strzałki odpowiedzi) i „Notatka" (ikona kłódki).
- **Wyjątek — szkic:** jeśli w magazynie szkiców (`draftMessages/get`) jest niepusty szkic tej rozmowy dla odpowiedzi **lub** notatki → od razu **rozwinięty** (szkic nie może „zniknąć" z widoku).
- Rozmowa, w której nie da się odpowiedzieć publicznie (np. poza oknem wiadomości) — przycisk „Odpowiedz" rozwija edytor tak jak dziś; `ReplyBox` sam przełącza się na notatkę i pokazuje swój komunikat. Pasek tego nie powiela.

### Rozwinięcie (zwinięty → rozwinięty)
| Wyzwalacz | Tryb edytora | Fokus |
|---|---|---|
| Klik „Odpowiedz" | odpowiedź (`REPLY_EDITOR_MODES.REPLY`) | w polu tekstu |
| Klik „Notatka" | notatka (`REPLY_EDITOR_MODES.NOTE`) | w polu tekstu |
| „Odpowiedz na tę wiadomość" w menu wiadomości (`BUS_EVENTS.TOGGLE_REPLY_TO_MESSAGE`) | odpowiedź z cytatem (obsługuje `ReplyBox`) | w polu tekstu (obsługuje `ReplyBox`) |
| Skrót Alt+L / Alt+P (istniejące, w `ReplyTopPanel`) | odpowiedź / notatka (przełącza `ReplyBox`) | w polu tekstu |

### Zwinięcie (rozwinięty → zwinięty)
- Po wysłaniu wiadomości (`BUS_EVENTS.MESSAGE_SENT`).
- Klik **„Zwiń"** (mały przycisk-ikona w rozwiniętym edytorze). Treść zostaje — `ReplyBox` zapisuje szkic jak dotąd; ponowne „Odpowiedz" pokazuje ją z powrotem.
- Zmiana rozmowy → stan liczony od nowa wg reguł „Stan domyślny".

## Architektura (marker `KLIMABAZAR F-edytor-na-zadanie`)

### 1. Nowy komponent `components-next/Conversation/ReplyLauncher.vue` (własny)
- `<script setup>`, Tailwind, bez własnego CSS.
- Pasek w tym samym tle co dzisiejsza stopka (`bg-n-surface-1`, górna linia), dwa przyciski `components-next` `Button` (wariant drugorzędny, rozmiar `sm`, ikony `i-lucide-reply` / `i-lucide-lock`).
- Emituje `reply` i `note`. Bez stanu.

### 2. `MessagesView.vue` (**upstreamowe**) — stan zwinięty/rozwinięty
- `isReplyBoxOpen` (ref, domyślnie `false`).
- Szablon: obok `ResizableEditorWrapper` renderowany `ReplyLauncher` (`v-if="!isReplyBoxOpen"`); `ResizableEditorWrapper` dostaje `v-show="isReplyBoxOpen"`.
  - **`v-show`, nie `v-if`:** `ReplyBox` zostaje zamontowany, więc dalej zapisuje szkice przy zmianie rozmowy i słucha `TOGGLE_REPLY_TO_MESSAGE` / skrótów. Dzięki temu `ReplyBox.vue` nie wymaga zmian.
- `openReplyBox(mode)`: ustawia `isReplyBoxOpen = true`, po `nextTick` woła przez template ref na `ReplyBox` istniejące metody: przełączenie trybu (`setReplyMode`) i fokus pola edytora.
- Nasłuchy (rejestrowane i zdejmowane razem z istniejącymi w `MessagesView`):
  - `TOGGLE_REPLY_TO_MESSAGE` → `isReplyBoxOpen = true` (resztę robi `ReplyBox`),
  - `MESSAGE_SENT` → `isReplyBoxOpen = false`,
  - `useKeyboardEvents` Alt+KeyL / Alt+KeyP → `isReplyBoxOpen = true` (przełączenie trybu robi `ReplyTopPanel` — oba nasłuchy działają równolegle).
- Watch na id bieżącej rozmowy (`immediate`): `isReplyBoxOpen = hasDraft(id)`, gdzie `hasDraft` sprawdza klucze `draft-<id>-REPLY` i `draft-<id>-NOTE` (wartości `REPLY_EDITOR_MODES`) w `draftMessages/get` (ten sam format klucza co `ReplyBox.getDraftKey`).

### 3. Przycisk „Zwiń"
- Najmniejsza zmiana: w `MessagesView` nad `ResizableEditorWrapper` (w tym samym kontenerze `relative`) mały przycisk-ikona `i-lucide-chevron-down`, pozycjonowany absolutnie w prawym górnym rogu edytora, widoczny tylko gdy `isReplyBoxOpen`. Klik → `isReplyBoxOpen = false`.
- Jeśli na etapie implementacji okaże się, że zasłania kontrolki `ReplyTopPanel` (np. przełącznik CC/BCC z F-mobile) — przenosimy go do slotu `ReplyTopPanel` (F-mobile już dodał tam domyślny `<slot />`), co oznacza 1–2 linie w `ReplyBox.vue`. Decyzja przy implementacji, po zrzucie ekranu.

### 4. i18n
- `en.json` + `pl.json` (`conversation.json`): `CONVERSATION.REPLY_LAUNCHER.REPLY` („Reply" / „Odpowiedz"), `.NOTE` („Private note" / „Notatka"), `.COLLAPSE` („Collapse editor" / „Zwiń edytor" — `aria-label` / tooltip).

### 5. Rejestr
- Wpis w `CUSTOMIZATIONS.md` i wiersz w `docs/klimabazar/BACKLOG.md`.

## Ryzyka i rzeczy do sprawdzenia przy implementacji
- **`ResizableEditorWrapper` mierzy wysokości** (`offsetHeight`) w `onMounted` i przy zmianach. Ukryty przez `v-show` zmierzy 0. Po rozwinięciu trzeba wymusić ponowny pomiar (np. zdarzenie, które już wywołuje `measureSurroundingHeight`) — inaczej edytor może dostać złą wysokość. Sprawdzić na desktopie (stałe 120 px + przeciąganie) i telefonie (`!h-auto` z F-mobile).
- **Skróty przy zwiniętym edytorze:** `useKeyboardEvents` z `allowOnFocusedInput: false` — działa, gdy fokus nie jest w polu tekstowym; tak jak dziś.
- **Konflikty upstream:** niskie — kilka linii w `MessagesView.vue` (szablon stopki i `setup`), reszta w nowym pliku. Grep `KLIMABAZAR F-edytor-na-zadanie`.

## Test (dev Docker, `http://localhost:3002`)
Desktop 1280×800 i telefon 375×812, rozmowa e-mail:
1. Otwarcie rozmowy bez szkicu → pasek „Odpowiedz / Notatka", edytora brak.
2. „Odpowiedz" → edytor w trybie odpowiedzi, kursor w polu; „Notatka" → tryb notatki.
3. Wysłanie odpowiedzi → edytor zwinięty, wiadomość w wątku.
4. Wpisanie tekstu → „Zwiń" → „Odpowiedz": tekst wraca.
5. Wpisanie tekstu → przejście do innej rozmowy → powrót: edytor od razu rozwinięty ze szkicem.
6. Menu wiadomości → „Odpowiedz na tę wiadomość": edytor rozwinięty z cytatem.
7. Alt+L / Alt+P przy zwiniętym edytorze → rozwija w odpowiednim trybie.
8. Desktop: wysokość edytora po rozwinięciu = dzisiejsza (120 px), przeciąganie uchwytu działa. Telefon: puste pole 56 px, przycisk Wyślij w ekranie.

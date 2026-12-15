# F-edytor-na-żądanie — plan implementacji

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pod wątkiem rozmowy domyślnie widać tylko pasek „Odpowiedz / Notatka prywatna"; pełny edytor (`ReplyBox`) rozwija się na żądanie i zwija po wysłaniu.

**Architecture:** Stan `isReplyBoxOpen` żyje w `MessagesView.vue` (upstreamowy, tylko kilka linii). `ResizableEditorWrapper` z `ReplyBox` jest chowany przez `v-show` (nie `v-if`), więc `ReplyBox` dalej zapisuje szkice i słucha zdarzeń. Nowy własny komponent `ReplyLauncher.vue` to pasek z dwoma przyciskami. Przycisk „Zwiń" trafia do istniejącego slotu `ReplyTopPanel` przez jednolinijkowy `<slot />` w `ReplyBox.vue`.

**Tech Stack:** Vue 3 (Options API w `MessagesView`/`ReplyBox`, `<script setup>` w nowym komponencie), Vuex (`draftMessages`), Tailwind, `components-next/button/Button.vue`, `useKeyboardEvents`, mitt (`BUS_EVENTS`).

**Spec:** `docs/klimabazar/F-edytor-na-zadanie-design.md`

**Testy automatyczne:** zgodnie z `CLAUDE.md` („Avoid writing specs unless explicitly asked") — bez nowych speców. Weryfikacja: ESLint + ręczny test w dev Dockerze (Task 5).

**Marker w kodzie:** `KLIMABAZAR F-edytor-na-zadanie`

---

## Mapa plików

| Plik | Rodzaj | Odpowiedzialność |
|---|---|---|
| `app/javascript/dashboard/components-next/Conversation/ReplyLauncher.vue` | **nowy** (własny) | Pasek z przyciskami „Odpowiedz" i „Notatka prywatna"; emituje `reply` / `note`. Bez stanu. |
| `app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue` | upstreamowy, +2 linie | Przekazuje domyślny slot do slotu `ReplyTopPanel` (miejsce na „Zwiń"). |
| `app/javascript/dashboard/components/widgets/conversation/MessagesView.vue` | upstreamowy, ~45 linii | Stan zwinięty/rozwinięty, reguły rozwijania/zwijania, render paska i „Zwiń". |
| `app/javascript/dashboard/i18n/locale/en/conversation.json` | upstreamowy, +1 klucz | `CONVERSATION.REPLYBOX.COLLAPSE_EDITOR` |
| `app/javascript/dashboard/i18n/locale/pl/conversation.json` | +1 klucz | j.w. po polsku |
| `CUSTOMIZATIONS.md`, `docs/klimabazar/BACKLOG.md` | dokumentacja | Wpis w rejestrze i backlogu |

Etykiety przycisków paska używają **istniejących** kluczy `CONVERSATION.REPLYBOX.REPLY` („Odpowiedz") i `CONVERSATION.REPLYBOX.PRIVATE_NOTE` („Notatka prywatna") — tych samych, co przełącznik trybu w edytorze.

---

### Task 1: Klucz i18n „Zwiń edytor"

**Files:**
- Modify: `app/javascript/dashboard/i18n/locale/en/conversation.json` (blok `"REPLYBOX"`, linia ~281)
- Modify: `app/javascript/dashboard/i18n/locale/pl/conversation.json` (blok `"REPLYBOX"`, linia ~287)

- [ ] **Step 1: Dodaj klucz w `en`**

W `en/conversation.json` zamień:

```json
    "REPLYBOX": {
      "REPLY": "Reply",
      "PRIVATE_NOTE": "Private Note",
```

na:

```json
    "REPLYBOX": {
      "REPLY": "Reply",
      "PRIVATE_NOTE": "Private Note",
      "COLLAPSE_EDITOR": "Collapse editor",
```

- [ ] **Step 2: Dodaj klucz w `pl`**

W `pl/conversation.json` zamień:

```json
    "REPLYBOX": {
      "REPLY": "Odpowiedz",
      "PRIVATE_NOTE": "Notatka prywatna",
```

na:

```json
    "REPLYBOX": {
      "REPLY": "Odpowiedz",
      "PRIVATE_NOTE": "Notatka prywatna",
      "COLLAPSE_EDITOR": "Zwiń edytor",
```

- [ ] **Step 3: Sprawdź poprawność JSON**

Run:
```bash
cd /Users/azalenski/dev/chatwoot && for f in en pl; do python3 -c "import json;d=json.load(open('app/javascript/dashboard/i18n/locale/$f/conversation.json'));print('$f', d['CONVERSATION']['REPLYBOX']['COLLAPSE_EDITOR'])"; done
```
Expected:
```
en Collapse editor
pl Zwiń edytor
```

(Commit razem z Task 4 — sam klucz bez użycia nic nie robi.)

---

### Task 2: Komponent `ReplyLauncher.vue`

**Files:**
- Create: `app/javascript/dashboard/components-next/Conversation/ReplyLauncher.vue`

- [ ] **Step 1: Utwórz komponent**

```vue
<script setup>
// KLIMABAZAR F-edytor-na-zadanie: pasek w miejscu edytora odpowiedzi.
// Edytor rozwija się dopiero po kliknięciu, jak w kliencie poczty.
import NextButton from 'dashboard/components-next/button/Button.vue';

defineEmits(['reply', 'note']);
</script>

<template>
  <div
    class="flex items-center gap-2 px-3 py-2 border-t border-n-weak bg-n-surface-1"
  >
    <NextButton
      faded
      slate
      sm
      icon="i-lucide-reply"
      :label="$t('CONVERSATION.REPLYBOX.REPLY')"
      @click="$emit('reply')"
    />
    <NextButton
      faded
      slate
      sm
      icon="i-lucide-lock"
      :label="$t('CONVERSATION.REPLYBOX.PRIVATE_NOTE')"
      @click="$emit('note')"
    />
  </div>
</template>
```

- [ ] **Step 2: Lint**

Run:
```bash
cd /Users/azalenski/dev/chatwoot && pnpm exec eslint app/javascript/dashboard/components-next/Conversation/ReplyLauncher.vue
```
Expected: brak błędów (pusty wynik).

---

### Task 3: Slot na „Zwiń" w `ReplyBox.vue`

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue` (szablon, slot `ReplyTopPanel`, linia ~1331)

- [ ] **Step 1: Przekaż domyślny slot do `ReplyTopPanel`**

Zamień:

```vue
      <!-- KLIMABAZAR F-mobile: przełącznik CC/BCC tylko na telefonie -->
      <NextButton
        v-if="showReplyHead && isDefaultEditorMode"
        class="md:hidden"
        :label="$t('CONVERSATION.REPLYBOX.EMAIL_HEAD.MOBILE_TOGGLE')"
        ghost
        slate
        xs
        @click="showEmailHeadOnMobile = !showEmailHeadOnMobile"
      />
    </ReplyTopPanel>
```

na:

```vue
      <!-- KLIMABAZAR F-mobile: przełącznik CC/BCC tylko na telefonie -->
      <NextButton
        v-if="showReplyHead && isDefaultEditorMode"
        class="md:hidden"
        :label="$t('CONVERSATION.REPLYBOX.EMAIL_HEAD.MOBILE_TOGGLE')"
        ghost
        slate
        xs
        @click="showEmailHeadOnMobile = !showEmailHeadOnMobile"
      />
      <!-- KLIMABAZAR F-edytor-na-zadanie: przycisk „Zwiń" z MessagesView -->
      <slot />
    </ReplyTopPanel>
```

- [ ] **Step 2: Lint**

Run:
```bash
cd /Users/azalenski/dev/chatwoot && pnpm exec eslint app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue
```
Expected: brak błędów.

---

### Task 4: Stan zwinięty/rozwinięty w `MessagesView.vue`

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/MessagesView.vue`

- [ ] **Step 1: Importy**

Zamień pierwszą linię importów:

```js
import { ref, provide, useTemplateRef } from 'vue';
```

na:

```js
import { ref, provide, useTemplateRef, nextTick } from 'vue';
```

Pod linią `import ResizableEditorWrapper from './ResizableEditorWrapper.vue';` dodaj:

```js
// KLIMABAZAR F-edytor-na-zadanie
import ReplyLauncher from 'dashboard/components-next/Conversation/ReplyLauncher.vue';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { REPLY_EDITOR_MODES } from 'dashboard/components/widgets/WootWriter/constants';
```

- [ ] **Step 2: Rejestracja komponentów**

Zamień:

```js
    ResizableEditorWrapper,
    ReferralBubble,
  },
```

na:

```js
    ResizableEditorWrapper,
    ReferralBubble,
    ReplyLauncher,
    NextButton,
  },
```

- [ ] **Step 3: Stan, otwieranie i skróty w `setup()`**

Zamień:

```js
    provide('contextMenuElementTarget', conversationPanelRef);

    return {
```

na:

```js
    provide('contextMenuElementTarget', conversationPanelRef);

    // KLIMABAZAR F-edytor-na-zadanie: edytor odpowiedzi domyślnie zwinięty
    const replyBoxRef = useTemplateRef('replyBoxRef');
    const isReplyBoxOpen = ref(false);
    // mode pominięty = tryb zostaje taki, jak ustawił ReplyBox (skrót, „odpowiedz na wiadomość")
    const openReplyBox = async mode => {
      isReplyBoxOpen.value = true;
      await nextTick();
      if (mode) replyBoxRef.value.setReplyMode(mode);
      replyBoxRef.value.messageEditor?.focusEditorInputField();
    };
    // Tryb przełącza ReplyTopPanel (te same skróty); tu tylko rozwijamy edytor
    useKeyboardEvents({
      'Alt+KeyL': { action: () => openReplyBox(), allowOnFocusedInput: false },
      'Alt+KeyP': { action: () => openReplyBox(), allowOnFocusedInput: false },
    });

    return {
      replyBoxRef,
      isReplyBoxOpen,
      openReplyBox,
      REPLY_EDITOR_MODES,
```

- [ ] **Step 4: Reguła „szkic = rozwinięty" przy zmianie rozmowy**

W `watch.currentChat` zamień:

```js
      this.messageSentSinceOpened = false;
      this.resetReplyEditorHeight();
    },
```

na:

```js
      this.messageSentSinceOpened = false;
      this.resetReplyEditorHeight();
      this.isReplyBoxOpen = this.hasReplyDraft(newChat.id);
    },
```

- [ ] **Step 5: Nasłuchy zdarzeń**

Zamień cały blok `created()`:

```js
  created() {
    emitter.on(BUS_EVENTS.SCROLL_TO_MESSAGE, this.onScrollToMessage);
    // when a message is sent we set the flag to true this hides the label suggestions,
    // until the chat is changed and the flag is reset in the watch for currentChat
    emitter.on(BUS_EVENTS.MESSAGE_SENT, () => {
      this.messageSentSinceOpened = true;
    });
  },
```

na:

```js
  created() {
    emitter.on(BUS_EVENTS.SCROLL_TO_MESSAGE, this.onScrollToMessage);
    // when a message is sent we set the flag to true this hides the label suggestions,
    // until the chat is changed and the flag is reset in the watch for currentChat
    // KLIMABAZAR F-edytor-na-zadanie: nazwany handler, bo dokładamy zwijanie edytora i off
    emitter.on(BUS_EVENTS.MESSAGE_SENT, this.onMessageSent);
    emitter.on(BUS_EVENTS.TOGGLE_REPLY_TO_MESSAGE, this.onReplyToMessage);
  },
```

W `mounted()` zamień:

```js
  mounted() {
    this.addScrollListener();
    this.fetchAllAttachmentsFromCurrentChat();
    this.fetchSuggestions();
  },
```

na:

```js
  mounted() {
    this.addScrollListener();
    this.fetchAllAttachmentsFromCurrentChat();
    this.fetchSuggestions();
    this.isReplyBoxOpen = this.hasReplyDraft(this.currentChat.id);
  },
```

W `methods` zamień:

```js
    removeBusListeners() {
      emitter.off(BUS_EVENTS.SCROLL_TO_MESSAGE, this.onScrollToMessage);
    },
```

na:

```js
    removeBusListeners() {
      emitter.off(BUS_EVENTS.SCROLL_TO_MESSAGE, this.onScrollToMessage);
      emitter.off(BUS_EVENTS.MESSAGE_SENT, this.onMessageSent);
      emitter.off(BUS_EVENTS.TOGGLE_REPLY_TO_MESSAGE, this.onReplyToMessage);
    },
    // KLIMABAZAR F-edytor-na-zadanie
    onMessageSent() {
      this.messageSentSinceOpened = true;
      this.isReplyBoxOpen = false;
    },
    // Cytat ustawia ReplyBox (ten sam event); tu rozwijamy edytor w trybie odpowiedzi,
    // bo w trybie notatki cytat się nie pokazuje
    onReplyToMessage() {
      this.openReplyBox(REPLY_EDITOR_MODES.REPLY);
    },
    hasReplyDraft(conversationId) {
      return Object.values(REPLY_EDITOR_MODES).some(mode =>
        this.$store.getters['draftMessages/get'](
          `draft-${conversationId}-${mode}`
        )?.trim()
      );
    },
```

- [ ] **Step 6: Szablon — pasek, `v-show`, „Zwiń"**

Zamień:

```vue
      <ResizableEditorWrapper
        ref="resizableEditorWrapperRef"
        :container-height="Math.max(0, containerHeight - topBannerHeight)"
      >
        <ReplyBox @toggle-editor-size="toggleReplyEditorSize" />
      </ResizableEditorWrapper>
```

na:

```vue
      <!-- KLIMABAZAR F-edytor-na-zadanie: edytor rozwijany na żądanie -->
      <ReplyLauncher
        v-if="!isReplyBoxOpen"
        @reply="openReplyBox(REPLY_EDITOR_MODES.REPLY)"
        @note="openReplyBox(REPLY_EDITOR_MODES.NOTE)"
      />
      <ResizableEditorWrapper
        v-show="isReplyBoxOpen"
        ref="resizableEditorWrapperRef"
        :container-height="Math.max(0, containerHeight - topBannerHeight)"
      >
        <ReplyBox
          ref="replyBoxRef"
          @toggle-editor-size="toggleReplyEditorSize"
        >
          <NextButton
            v-tooltip.top="$t('CONVERSATION.REPLYBOX.COLLAPSE_EDITOR')"
            :aria-label="$t('CONVERSATION.REPLYBOX.COLLAPSE_EDITOR')"
            ghost
            slate
            xs
            icon="i-lucide-chevron-down"
            @click="isReplyBoxOpen = false"
          />
        </ReplyBox>
      </ResizableEditorWrapper>
```

- [ ] **Step 7: Lint**

Run:
```bash
cd /Users/azalenski/dev/chatwoot && pnpm exec eslint app/javascript/dashboard/components/widgets/conversation/MessagesView.vue app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue app/javascript/dashboard/components-next/Conversation/ReplyLauncher.vue
```
Expected: brak błędów. Jeśli prettier zgłosi formatowanie — `pnpm exec eslint --fix <te same pliki>` i ponów.

- [ ] **Step 8: Commit**

```bash
cd /Users/azalenski/dev/chatwoot && git add \
  app/javascript/dashboard/components-next/Conversation/ReplyLauncher.vue \
  app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue \
  app/javascript/dashboard/components/widgets/conversation/MessagesView.vue \
  app/javascript/dashboard/i18n/locale/en/conversation.json \
  app/javascript/dashboard/i18n/locale/pl/conversation.json
git commit -m "feat(klimabazar): F-edytor-na-zadanie - edytor odpowiedzi rozwijany przyciskiem

Pod watkiem domyslnie pasek Odpowiedz / Notatka prywatna. Edytor rozwija
sie po kliknieciu, skrocie Alt+L/Alt+P, odpowiedzi na wiadomosc lub gdy
rozmowa ma szkic; zwija sie po wyslaniu i przyciskiem Zwin.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Weryfikacja w dev Dockerze

Środowisko: `http://localhost:3002`, login z seeda (`CLAUDE.local.md`). Vite HMR — zmiany Vue widać bez restartu. Jeśli kontenery nie działają: `docker compose up -d` i `curl -s -o /dev/null -w '%{http_code}' http://localhost:3002/` → `200`.

Rozmowa testowa: skrzynka e-mail (np. „Wsparcie e-mail", rozmowa „Klient Testowy"). Każdy punkt sprawdź na **1280×800** i na **375×812** (`resize_window` w przeglądarce). Przed testem usuń ewentualne szkice tej rozmowy (wyczyść pole i wyślij/zwiń albo `localStorage` → klucz szkiców).

- [ ] **Step 1: Stan domyślny** — otwórz rozmowę bez szkicu → pod wątkiem pasek „Odpowiedz" + „Notatka prywatna", brak edytora i uchwytu zmiany wysokości.
- [ ] **Step 2: „Odpowiedz"** → edytor w trybie odpowiedzi, kursor w polu (można od razu pisać). „Zwiń" widoczny w górnym pasku edytora.
- [ ] **Step 3: „Notatka prywatna"** (po zwinięciu) → edytor w trybie notatki, kursor w polu.
- [ ] **Step 4: Wysłanie** → odpowiedź pojawia się w wątku, edytor zwinięty do paska.
- [ ] **Step 5: Zwiń zachowuje tekst** — wpisz „test szkicu" → „Zwiń" → „Odpowiedz": tekst jest w polu.
- [ ] **Step 6: Szkic przy zmianie rozmowy** — z tekstem w polu przejdź do innej rozmowy (tam: pasek) → wróć: edytor od razu rozwinięty ze szkicem. Wyczyść pole, przejdź i wróć: pasek.
- [ ] **Step 7: Odpowiedz na wiadomość** — menu kontekstowe wiadomości → „Odpowiedz" (reply-to): edytor rozwinięty, nad polem cytowana wiadomość, kursor w polu. Uwaga: opcja jest tylko w kanałach z `REPLY_TO` — jeśli w skrzynce e-mail jej nie ma, sprawdź w skrzynce typu Website/API z seeda.
- [ ] **Step 8: Skróty** — przy zwiniętym edytorze i fokusie poza polem tekstowym: Alt+L → rozwija w trybie odpowiedzi; zwiń; Alt+P → rozwija w trybie notatki.
- [ ] **Step 9: Wysokość** — desktop: edytor po rozwinięciu ~120 px jak dotąd, przeciąganie uchwytu działa, przycisk powiększenia (jeśli widoczny) działa. Telefon: puste pole ~56 px (F-mobile), przycisk Wyślij w ekranie, „Zwiń" nie nachodzi na „CC / BCC".
- [ ] **Step 10: Konsola** — `read_console_messages` z `onlyErrors: true` → brak nowych błędów (szczególnie `Cannot read properties of null (reading 'setReplyMode')`).

Jeśli któryś krok zawiedzie — `superpowers:systematic-debugging`, poprawka, ponowny lint i commit `fix(klimabazar): F-edytor-na-zadanie - ...`.

---

### Task 6: Rejestr customizacji i backlog

**Files:**
- Modify: `CUSTOMIZATIONS.md` (tabela „Rejestr zmian", nowy wiersz na końcu tabeli, po wierszu F-podpis-podglad)
- Modify: `docs/klimabazar/BACKLOG.md` (tabela, nowy wiersz na końcu)

- [ ] **Step 1: Wiersz w `CUSTOMIZATIONS.md`**

Dodaj na końcu tabeli rejestru:

```markdown
| `components-next/Conversation/ReplyLauncher.vue` (nowy, własny) + `MessagesView.vue`, `ReplyBox.vue` (**upstreamowe**) + `i18n/locale/{en,pl}/conversation.json` (`REPLYBOX.COLLAPSE_EDITOR`) (F-edytor-na-zadanie) | edytor odpowiedzi domyślnie zwinięty do paska „Odpowiedz / Notatka prywatna"; rozwija się po kliknięciu, Alt+L/Alt+P, „odpowiedz na wiadomość" (`TOGGLE_REPLY_TO_MESSAGE`) albo gdy rozmowa ma szkic (`draftMessages`, klucze `draft-<id>-REPLY/NOTE`); zwija się po `MESSAGE_SENT` i przyciskiem „Zwiń" (slot `ReplyTopPanel` przekazany z `ReplyBox` jednym `<slot />`). `ReplyBox` chowany `v-show`, nie odmontowywany — szkice i nasłuchy działają bez zmian. Wszystkie kanały, desktop i telefon | właściciel: „edytor jest cały czas widoczny, a w klientach pocztowych pojawia się dopiero po kliknięciu odpowiedz" — więcej miejsca na wątek | niska (kilka linii w `MessagesView.vue` — szablon stopki, `setup`, `created`/`mounted`, watch `currentChat`; 2 linie w `ReplyBox.vue`; grep `KLIMABAZAR F-edytor-na-zadanie`) | dev Docker 1280×800 i 375×812, rozmowa e-mail: pasek po otwarciu; Odpowiedz/Notatka rozwija z fokusem; wysłanie zwija; Zwiń zachowuje tekst; szkic rozwija po powrocie; reply-to rozwija z cytatem; Alt+L/Alt+P; wysokość 120 px / 56 px bez zmian |
```

- [ ] **Step 2: Wiersz w `BACKLOG.md`**

Dodaj na końcu tabeli:

```markdown
| **F-edytor** | ✅ **ZROBIONE (czeka na deploy)** — Edytor odpowiedzi rozwijany przyciskiem „Odpowiedz"/„Notatka prywatna" (jak w kliencie poczty), zwijany po wysłaniu i przyciskiem „Zwiń"; szkic = rozwinięty | Fork — front (Vue) + i18n, bez backendu | Niskie (`MessagesView`, 2 linie `ReplyBox`) | Spec/plan: `F-edytor-na-zadanie-*.md`. Bez migracji |
```

- [ ] **Step 3: Commit**

```bash
cd /Users/azalenski/dev/chatwoot && git add CUSTOMIZATIONS.md docs/klimabazar/BACKLOG.md
git commit -m "docs(klimabazar): F-edytor-na-zadanie - wpis w rejestrze i backlogu

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Poza planem (wymaga osobnej zgody właściciela)
- `git push` → build CI → backup bazy → deploy wg pętli z `CLAUDE.local.md`. Zmiana bez migracji i bez merge upstreamu, więc twarde reguły nie wymagają `pg_dump` — robimy go i tak, bo jest tani.

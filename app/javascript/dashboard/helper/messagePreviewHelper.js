// KLIMABAZAR F-podpis-podglad: podgląd ostatniej wiadomości bez stopki agenta.
//
// Backend (`app/builders/messages/agent_signature.rb`) dokleja stopkę do treści
// po separatorze "\n\n--\n\n" (a za nią ewentualny cytat poprzedniego maila).
// Stopka to HTML, który w podglądzie listy (markdown z `html: false`) wychodzi
// jako surowe tagi — dlatego do podglądu bierzemy tylko tekst przed separatorem.
// Treść wysyłanej wiadomości się nie zmienia.
// `\r?` — modal nowej rozmowy zapisuje treść z końcami linii CRLF.
const SIGNATURE_SEPARATOR = /\r?\n\r?\n--\r?\n\r?\n/;

export const stripAgentSignature = (content = '') =>
  content.split(SIGNATURE_SEPARATOR)[0];

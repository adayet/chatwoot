// KLIMABAZAR F-podpis-podglad: podgląd ostatniej wiadomości bez stopki agenta.
//
// Backend (`app/builders/messages/agent_signature.rb`) dokleja stopkę do treści
// po separatorze "\n\n--\n\n" (a za nią ewentualny cytat poprzedniego maila).
// Stopka to HTML, który w podglądzie listy (markdown z `html: false`) wychodzi
// jako surowe tagi — dlatego do podglądu bierzemy tylko tekst przed separatorem.
// Treść wysyłanej wiadomości się nie zmienia.
const SIGNATURE_SEPARATOR = '\n\n--\n\n';

export const stripAgentSignature = (content = '') =>
  content.split(SIGNATURE_SEPARATOR)[0];

// KLIMABAZAR F-i18n: w chunku startowym tylko EN (fallback). PL to osobny chunk,
// pozostałe języki doczytywane plik po pliku. Lista języków = ta sama co w upstreamie.
// Patrz docs/klimabazar/F-i18n-lazy-locale-design.md.
const enFiles = import.meta.glob('./locale/en/*.json', {
  eager: true,
  import: 'default',
});
const otherFiles = import.meta.glob(
  [
    './locale/ar/*.json',
    './locale/bg/*.json',
    './locale/ca/*.json',
    './locale/cs/*.json',
    './locale/da/*.json',
    './locale/de/*.json',
    './locale/el/*.json',
    './locale/es/*.json',
    './locale/et/*.json',
    './locale/fa/*.json',
    './locale/fi/*.json',
    './locale/fr/*.json',
    './locale/he/*.json',
    './locale/hr/*.json',
    './locale/hu/*.json',
    './locale/id/*.json',
    './locale/is/*.json',
    './locale/it/*.json',
    './locale/ja/*.json',
    './locale/ko/*.json',
    './locale/lt/*.json',
    './locale/lv/*.json',
    './locale/ml/*.json',
    './locale/nl/*.json',
    './locale/no/*.json',
    './locale/pt/*.json',
    './locale/pt_BR/*.json',
    './locale/ro/*.json',
    './locale/ru/*.json',
    './locale/sk/*.json',
    './locale/sl/*.json',
    './locale/sr/*.json',
    './locale/sv/*.json',
    './locale/ta/*.json',
    './locale/th/*.json',
    './locale/tr/*.json',
    './locale/uk/*.json',
    './locale/uz/*.json',
    './locale/vi/*.json',
    './locale/zh_CN/*.json',
    './locale/zh_TW/*.json',
  ],
  { import: 'default' }
);

const en = Object.assign({}, ...Object.values(enFiles));

const loadLocale = async locale => {
  if (locale === 'pl') return (await import('./pl')).default;
  const files = Object.entries(otherFiles)
    .filter(([path]) => path.split('/')[2] === locale)
    .map(([, load]) => load());
  if (!files.length) return null;
  return Object.assign({}, ...(await Promise.all(files)));
};

export const supportedLocales = [
  ...new Set([
    'en',
    'pl',
    ...Object.keys(otherFiles).map(p => p.split('/')[2]),
  ]),
];

// Doczytuje wiadomości danego locale do instancji vue-i18n (i18n.global / Composer).
// No-op dla EN (już w bundlu), już-załadowanego lub nieznanego języka (zostaje fallback EN).
export async function loadLocaleMessages(i18nGlobal, locale) {
  if (!locale || locale === 'en') return;
  if (i18nGlobal.availableLocales.includes(locale)) return;
  const messages = await loadLocale(locale);
  if (messages) i18nGlobal.setLocaleMessage(locale, messages);
}

// Ten sam kształt co w upstreamie ({ locale: messages }), tylko z samym EN.
export default { en };

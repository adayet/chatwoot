// KLIMABAZAR F-i18n: polskie tłumaczenia jako jeden chunk doczytywany na żądanie.
const files = import.meta.glob('./locale/pl/*.json', {
  eager: true,
  import: 'default',
});

export default Object.assign({}, ...Object.values(files));

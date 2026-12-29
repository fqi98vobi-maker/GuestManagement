export const LANGUAGES = [
  { code: "en", name: "English", locale: "en" },
];

export const LANGUAGE_CODES = LANGUAGES.map(({ code }) => code);
export const isLanguage = (value) => LANGUAGE_CODES.includes(value);
export const languageLocale = (code) =>
  LANGUAGES.find((language) => language.code === code)?.locale || "en";

export const LANGUAGES = [
  { code: 'en', name: 'English', locale: 'en' },
  { code: 'ru', name: 'Russian', locale: 'ru' },
  { code: 'zh', name: 'Chinese', locale: 'zh-Hans' },
  { code: 'es', name: 'Spanish', locale: 'es' },
  { code: 'fr', name: 'French', locale: 'fr' },
  { code: 'ja', name: 'Japanese', locale: 'ja' },
  { code: 'de', name: 'German', locale: 'de' },
  { code: 'it', name: 'Italian', locale: 'it' },
  { code: 'pt', name: 'Portuguese', locale: 'pt-BR' },
  { code: 'th', name: 'Thai', locale: 'th' },
  { code: 'vi', name: 'Vietnamese', locale: 'vi' },
  { code: 'ar', name: 'Arabic', locale: 'ar' },
  { code: 'hi', name: 'Hindi', locale: 'hi' },
];

export const LANGUAGE_CODES = LANGUAGES.map(({ code }) => code);
export const isLanguage = (value) => LANGUAGE_CODES.includes(value);
export const languageLocale = (code) => LANGUAGES.find((language) => language.code === code)?.locale || 'en';

export const LANGUAGE_CODES = LANGUAGES.map(({ code }) => code);
export const isLanguage = (value) => LANGUAGE_CODES.includes(value);
export const languageLocale = (code) => LANGUAGES.find((language) => language.code === code)?.locale || 'en';

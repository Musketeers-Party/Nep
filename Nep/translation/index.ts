import { init18n } from '../core/i18n/init';
import en from './en.json';
import fr from './fr.json';
import vi from './vi.json';

export const resources = {
  en: {
    translation: en,
  },
  fr: {
    translation: fr,
  },
  vi: {
    translation: vi,
  },
};

export const fallbackLng = 'en';

export type LanguageCode = keyof typeof resources;

const i18n = init18n({ resources, fallbackLng });

export default i18n;

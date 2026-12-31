import { languages, useLanguage, type Language } from './i18n.tsx';
import { Segmented } from './ui/segmented.tsx';

// Each language is named in itself, so it can be found from either one.
const NAMES: Record<Language, string> = { 'pt-BR': 'Português', en: 'English' };
const OPTIONS = languages.map((value) => ({ value, label: NAMES[value], lang: value }));

type Props = {
  legend: string;
  onChange: (language: Language) => void;
};

export function LanguageSwitch({ legend, onChange }: Props) {
  const { language } = useLanguage();
  return <Segmented legend={legend} options={OPTIONS} value={language} onChange={onChange} />;
}

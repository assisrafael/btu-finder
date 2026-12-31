import { useLayoutEffect } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { BackupCard } from './backup.tsx';
import { useMessages, type Language } from './i18n.tsx';
import { LanguageSwitch } from './language-switch.tsx';
import { focusTitle } from './ui/top-bar.tsx';

/** The choices kept for the whole app. */
export function Settings({ onLanguage }: { onLanguage: (language: Language) => void }) {
  const text = useMessages(appMessages);
  useLayoutEffect(focusTitle, []);

  return (
    <>
      <LanguageSwitch legend={text.language} onChange={onLanguage} />
      <BackupCard />
    </>
  );
}

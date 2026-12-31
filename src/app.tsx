import { useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { LanguageSwitch } from './language-switch.tsx';
import { translateNumber } from './numbers.ts';
import { Actions, Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Header } from './ui/header.tsx';
import { Segmented } from './ui/segmented.tsx';
import { UpdateNotice } from './update-notice.tsx';

// A preview of the controls: the quick estimate replaces it.
export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const [area, setArea] = useState('');
  const [strongSun, setStrongSun] = useState<'no' | 'yes'>('no');
  const [asked, setAsked] = useState(false);

  // What was typed is rewritten for the new language, so it keeps meaning the same number.
  function changeLanguage(next: Language) {
    setArea(translateNumber(area, language, next));
    setLanguage(next);
  }

  function clear() {
    setArea('');
    setStrongSun('no');
    setAsked(false);
  }

  return (
    <main class="screen">
      <UpdateNotice />
      <LanguageSwitch legend={text.language} onChange={changeLanguage} />
      <Header kicker={text.kicker} title="BTU Finder" />
      <Card>
        <Field label={text.area} value={area} onInput={setArea} inputMode="decimal" />
        <Segmented
          legend={text.strongSun}
          options={[
            { value: 'no', label: text.no },
            { value: 'yes', label: text.yes },
          ]}
          value={strongSun}
          onChange={setStrongSun}
        />
      </Card>
      <Actions>
        <p class="status" role="status">
          {asked && text.unavailable}
        </p>
        <Button onClick={() => setAsked(true)}>{text.calculate}</Button>
        <Button variant="secondary" onClick={clear}>
          {text.clear}
        </Button>
      </Actions>
    </main>
  );
}

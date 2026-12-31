import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { LanguageSwitch } from './language-switch.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, quickResult, translateRoom } from './room.ts';
import { RoomForm } from './room.tsx';
import { Header } from './ui/header.tsx';
import { UpdateNotice } from './update-notice.tsx';

// Marks the history entry of the result, so the device's back button returns to the form.
const onResultEntry = () => Boolean((history.state as { result?: boolean } | null)?.result);

export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const [room, setRoom] = useState(NEW_ROOM);
  const [asked, setAsked] = useState(false);
  const [showing, setShowing] = useState(false);
  // Counts presses of the main button, to move to the first refused field on each.
  const [refusals, setRefusals] = useState(0);
  const result = quickResult(room, language);

  useEffect(() => {
    // A reload empties the form, so a result entry left from before no longer has a result.
    history.replaceState(null, '');
    const follow = () => setShowing(onResultEntry());
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  useLayoutEffect(() => {
    document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus();
  }, [refusals]);

  function changeLanguage(next: Language) {
    setRoom(translateRoom(room, language, next));
    setLanguage(next);
  }

  function submit() {
    setAsked(true);
    if (!result.ok) {
      setRefusals(refusals + 1);
      return;
    }
    history.pushState({ result: true }, '');
    setShowing(true);
  }

  function back() {
    setShowing(false);
    if (onResultEntry()) history.back();
  }

  function clear() {
    setRoom(NEW_ROOM);
    setAsked(false);
  }

  return (
    <main class="screen">
      <UpdateNotice />
      <LanguageSwitch legend={text.language} onChange={changeLanguage} />
      <Header kicker={text.kicker} title="BTU Finder" />
      {showing && result.ok ? (
        <Result total={result.total} size={result.size} onBack={back} />
      ) : (
        <RoomForm
          room={room}
          onChange={setRoom}
          invalid={asked && !result.ok ? result.invalid : []}
          onSubmit={submit}
          onClear={clear}
        />
      )}
    </main>
  );
}

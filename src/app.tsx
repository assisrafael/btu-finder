import { useState } from 'preact/hooks';
import { Actions, Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Header } from './ui/header.tsx';
import { Segmented } from './ui/segmented.tsx';

const YES_NO = [
  { value: 'no', label: 'Não' },
  { value: 'yes', label: 'Sim' },
] as const;

// A preview of the controls: the quick estimate replaces it.
export function App() {
  const [area, setArea] = useState('');
  const [strongSun, setStrongSun] = useState<'no' | 'yes'>('no');
  const [asked, setAsked] = useState(false);

  function clear() {
    setArea('');
    setStrongSun('no');
    setAsked(false);
  }

  return (
    <main class="screen">
      <Header
        kicker="Descubra a capacidade de ar-condicionado, em BTU/h, para o seu ambiente."
        title="BTU Finder"
      />
      <Card>
        <Field label="Área do ambiente (m²)" value={area} onInput={setArea} inputMode="decimal" />
        <Segmented
          legend="Bate sol forte no ambiente?"
          options={YES_NO}
          value={strongSun}
          onChange={setStrongSun}
        />
      </Card>
      <Actions>
        <p class="status" role="status">
          {asked && 'O cálculo ainda não está disponível.'}
        </p>
        <Button onClick={() => setAsked(true)}>Calcular</Button>
        <Button variant="secondary" onClick={clear}>
          Limpar
        </Button>
      </Actions>
    </main>
  );
}

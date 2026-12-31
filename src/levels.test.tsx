import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import type { Room } from './room.ts';
import { ROOMS_KEY } from './rooms.storage.ts';

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const clean = (text: string | null) => text!.replaceAll('\u00a0', ' ');
const texts = (selector: string, root: ParentNode = document) =>
  [...root.querySelectorAll(selector)].map((node) => clean(node.textContent));
const rows = (section: Element) =>
  [...section.querySelectorAll('.report-rows div')].map((row) => texts('dt, dd', row));
const section = (heading: string, root: ParentNode = document) =>
  [...root.querySelectorAll('section')].find(
    (node) => node.querySelector('h3, h4')!.textContent === heading,
  )!;

const quick: Room = { level: 'quick', area: '16,9', people: '2', devices: '2', strongSun: false };
const detailed: Room = { ...quick, level: 'detailed' };
// Example F2 of docs/THERMAL_LOAD.md: 23,642 BTU/h, so 24,000.
const full: Room = {
  level: 'full',
  area: '20',
  people: '3',
  devices: '3',
  strongSun: true,
  windows: [
    { area: '1,8', protection: 'internal' },
    { area: '1,8', protection: 'internal' },
  ],
  otherWall: '9',
  innerWall: '9',
  wallType: 'heavy',
  roof: 'exposedSlab',
  floorType: 'ground',
  roomUse: 'office',
  climate: 'veryHot',
  wallDirections: ['W', 'NW'],
  wallColour: 'dark',
};

/** Opens a job holding the rooms. */
function openJob(...list: [name: string, room: Room][]) {
  localStorage.setItem(
    ROOMS_KEY,
    JSON.stringify({
      version: 1,
      jobs: [{ id: 'j', name: 'Casa' }],
      rooms: list.map(([name, room]) => ({
        id: name,
        name,
        jobId: 'j',
        language: 'pt-BR',
        room,
      })),
    }),
  );
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  press(/^(Obras|Jobs)$/);
  press(/^(Abrir|Open) Casa$/);
}

/** As on a device where the language was chosen before. The rooms were typed in Portuguese. */
const chosen = (language: string) =>
  localStorage.setItem(LANGUAGE_KEY, language === 'English' ? 'en' : 'pt-BR');

const languages = [
  {
    language: 'Português',
    open: 'Compartilhar ou imprimir',
    levels: ['Rápido', 'Detalhado', 'Completo'],
    small: '12.000 BTU/h',
    capacity: '48.000 BTU/h',
    size: '24.000 BTU/h',
    headings: { inputs: 'Dados informados', why: 'Por que este número' },
    inputs: [
      ['Área do ambiente (m²)', '20'],
      ['Quantas pessoas costumam ficar no ambiente?', '3'],
      ['Quantos aparelhos eletrônicos são usados com frequência (TV, computador, videogame)?', '3'],
      ['Bate sol forte no ambiente, geralmente à tarde?', 'Sim'],
      ['Janela 1: Área da janela, largura × altura (m²)', '1,8'],
      ['Janela 1: Para qual direção ela está voltada?', 'Oeste'],
      ['Janela 1: Proteção contra o sol', 'Interna (cortina, persiana)'],
      ['Janela 2: Área da janela, largura × altura (m²)', '1,8'],
      ['Janela 2: Para qual direção ela está voltada?', 'Oeste'],
      ['Janela 2: Proteção contra o sol', 'Interna (cortina, persiana)'],
      ['Material das janelas', 'Vidro comum'],
      ['Altura do teto (m)', '2,7'],
      ['Comprimento das paredes externas voltadas para o sul ou sempre sombreadas (m)', '0'],
      ['Comprimento das outras paredes externas (m)', '9'],
      ['Comprimento das paredes divididas com ambientes sem ar-condicionado (m)', '9'],
      ['O que há acima do ambiente?', 'Laje exposta, sem isolamento'],
      ['O que há abaixo do ambiente?', 'O solo'],
      ['O que as pessoas mais fazem?', 'Ficam sentadas'],
      ['Uso do ambiente', 'Escritório'],
      ['Potência total das lâmpadas, se souber (W)', expect.any(String)],
      ['Potência total dos equipamentos, se souber (W)', expect.any(String)],
      ['Cidade mais próxima', 'Teresina'],
      ['Para quais direções ficam as outras paredes externas?', 'Oeste, Noroeste'],
      ['De que são feitas as paredes?', 'Bloco cerâmico de 14 cm'],
      ['Cor das paredes externas', 'Escura'],
      ['Cor do telhado ou da laje exposta', 'Cerâmica ou cinza'],
      ['O ambiente é aberto com frequência ou tem frestas?', 'Não'],
    ],
    factors: [
      'Sol pelas janelas',
      'Calor pelas janelas',
      'Paredes externas',
      'Paredes internas',
      'Teto ou telhado',
      'Piso',
      'Pessoas',
      'Iluminação',
      'Equipamentos',
      'Renovação de ar',
    ],
  },
  {
    language: 'English',
    open: 'Share or print',
    levels: ['Quick', 'Detailed', 'Full'],
    small: '12,000 BTU/h',
    capacity: '48,000 BTU/h',
    size: '24,000 BTU/h',
    headings: { inputs: 'Inputs used', why: 'Why this number' },
    inputs: [
      ['Room area (m²)', '20'],
      ['How many people are usually in the room?', '3'],
      ['How many electronic devices are in frequent use (TV, computer, video game)?', '3'],
      ['Does strong sun reach the room, typically in the afternoon?', 'Yes'],
      ['Window 1: Window area, width × height (m²)', '1.8'],
      ['Window 1: Which direction does it face?', 'West'],
      ['Window 1: Sun protection', 'Internal (curtain, blind)'],
      ['Window 2: Window area, width × height (m²)', '1.8'],
      ['Window 2: Which direction does it face?', 'West'],
      ['Window 2: Sun protection', 'Internal (curtain, blind)'],
      ['Window material', 'Common glass'],
      ['Ceiling height (m)', '2.7'],
      ['Length of outside walls facing south or always shaded (m)', '0'],
      ['Length of other outside walls (m)', '9'],
      ['Length of walls shared with rooms that are not air conditioned (m)', '9'],
      ['What is above the room?', 'Exposed concrete slab, no insulation'],
      ['What is below the room?', 'The ground'],
      ['What do people mostly do?', 'Stay seated'],
      ['Use of the room', 'Office'],
      ['Total lamp power, if known (W)', expect.any(String)],
      ['Total equipment power, if known (W)', expect.any(String)],
      ['Nearest city', 'Teresina'],
      ['Which way do the other outside walls face?', 'West, Northwest'],
      ['What are the walls made of?', 'Ceramic block, 14 cm'],
      ['Outside wall colour', 'Dark'],
      ['Colour of the roof or exposed slab', 'Clay or grey'],
      ['Is the room often opened or draughty?', 'No'],
    ],
    factors: [
      'Sun through windows',
      'Heat through windows',
      'Outside walls',
      'Inner walls',
      'Ceiling or roof',
      'Floor',
      'People',
      'Lighting',
      'Equipment',
      'Air renewal',
    ],
  },
];

test.each(languages)('shows a job mixing all three levels in $language', (expected) => {
  chosen(expected.language);
  openJob(['A', quick], ['B', detailed], ['C', full]);

  const [first, second, third] = expected.levels;
  expect(texts('.job-room .room-details')).toEqual([
    `16${expected.language === 'English' ? '.' : ','}9 m² · ${first}`,
    `16${expected.language === 'English' ? '.' : ','}9 m² · ${second}`,
    `20 m² · ${third}`,
  ]);
  const sizes = texts('.job-room-size');
  expect(sizes).toEqual([expected.small, expected.small, expected.size]);
  expect(texts('.summary dd')).toEqual(['3', expected.capacity]);

  press(expected.open);
  const rooms = [...document.querySelectorAll('.report-room')];
  expect(rooms.map((room) => rows(room)[0]![1])).toEqual(expected.levels);
  expect(document.querySelector('.report')!.textContent).toContain(expected.capacity);
  const last = rooms[2]!;
  expect(rows(section(expected.headings.inputs, last))).toEqual(expected.inputs);
  expect(rows(section(expected.headings.why, last)).map(([label]) => label)).toEqual(
    expected.factors,
  );
});

test.each(languages)('reports a full-load room on its own in $language', (expected) => {
  chosen(expected.language);
  openJob(['C', full]);
  press(/^(Abrir|Open) C$/);
  press(/^(Ver o tamanho|See the size)$/);
  press(expected.open);

  expect(rows(section(expected.headings.inputs))).toEqual(expected.inputs);
  expect(rows(section(expected.headings.why)).map(([label]) => label)).toEqual(expected.factors);
});

test.each([
  ['Português', 'O que há embaixo das telhas?', 'Forro de gesso'],
  ['English', 'What is under the tiles?', 'Plaster ceiling'],
])('lists what is under the tiles of a roof in %s', (language, label, answer) => {
  chosen(language);
  openJob(['C', { ...full, roof: 'uninsulatedRoof', underRoof: 'plaster' }]);
  press(language === 'English' ? 'Share or print' : 'Compartilhar ou imprimir');
  expect(rows(document.querySelector('.report-room')!)).toContainEqual([label, answer]);
});

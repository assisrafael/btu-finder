import { defineMessages } from './i18n.tsx';

export const resultMessages = defineMessages({
  'pt-BR': {
    buy: 'Compre este tamanho',
    need: 'Necessidade calculada',
    tooLarge: 'Acima do maior tamanho',
    tooLargeExplanation:
      'A necessidade está acima do maior aparelho individual que este app cobre. O ambiente precisa de um projeto feito por um profissional qualificado.',
    estimate:
      'Este resultado é uma estimativa. Ele não substitui um cálculo de carga térmica nem um projeto assinado por um profissional qualificado.',
    back: 'Voltar',
    refine: 'Refinar com mais detalhes',
    why: 'Por que este número',
    factors: {
      area: 'Área do ambiente',
      sun: 'Sol forte',
      people: 'Pessoas',
      devices: 'Aparelhos eletrônicos',
      windowSun: 'Sol pelas janelas',
      windowGlass: 'Calor pelas janelas',
      externalWalls: 'Paredes externas',
      internalWalls: 'Paredes internas',
      roof: 'Teto ou telhado',
      floor: 'Piso',
      lighting: 'Iluminação',
      equipment: 'Equipamentos',
      climate: 'Clima',
      airRenewal: 'Renovação de ar',
    },
  },
  en: {
    buy: 'Buy this size',
    need: 'Calculated need',
    tooLarge: 'Above the largest size',
    tooLargeExplanation:
      'The need is above the largest single unit this app covers. The room needs a design by a qualified professional.',
    estimate:
      'This result is an estimate. It does not replace a thermal load calculation or a design signed by a qualified professional.',
    back: 'Back',
    refine: 'Refine with more details',
    why: 'Why this number',
    factors: {
      area: 'Room area',
      sun: 'Strong sun',
      people: 'People',
      devices: 'Electronic devices',
      windowSun: 'Sun through windows',
      windowGlass: 'Heat through windows',
      externalWalls: 'Outside walls',
      internalWalls: 'Inner walls',
      roof: 'Ceiling or roof',
      floor: 'Floor',
      lighting: 'Lighting',
      equipment: 'Equipment',
      climate: 'Climate',
      airRenewal: 'Air renewal',
    },
  },
});

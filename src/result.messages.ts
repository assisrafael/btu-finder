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
  },
});

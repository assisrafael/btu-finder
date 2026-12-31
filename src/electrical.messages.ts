import { defineMessages } from './i18n.tsx';

// The warning and the text for a missing figure are those of docs/CALCULATIONS.md section 6.
export const electricalMessages = defineMessages({
  'pt-BR': {
    title: 'Instalação elétrica',
    voltage: 'Tensão',
    phases: {
      127: '127 V é monofásico.',
      220: '220 V é monofásico ou bifásico, conforme a rede local.',
      380: '380 V é trifásico.',
    },
    breaker: 'Disjuntor',
    wire: 'Fio de cobre (seção)',
    ownCircuit: 'Cada aparelho precisa de circuito e disjuntor próprios.',
    noFigure: 'Sem valor confiável',
    notAvailable:
      'Não há valor confiável para este tamanho nesta tensão. Consulte um eletricista e veja o manual do fabricante.',
    warning:
      'Apenas valores típicos. Confirme a tensão, o disjuntor e o fio com um eletricista qualificado e no manual de instalação do aparelho que você comprar. Eles dependem do modelo, da distância até o quadro elétrico e da forma como a fiação é instalada.',
  },
  en: {
    title: 'Electrical installation',
    voltage: 'Voltage',
    phases: {
      127: '127 V is single phase.',
      220: '220 V is single or two phase, depending on the local grid.',
      380: '380 V is three phase.',
    },
    breaker: 'Circuit breaker',
    wire: 'Copper wire (cross-section)',
    ownCircuit: 'Each unit needs its own circuit and breaker.',
    noFigure: 'No reliable figure',
    notAvailable:
      "No reliable figure for this size at this voltage. Ask an electrician and check the maker's manual.",
    warning:
      'Typical values only. Confirm voltage, breaker and wire with a qualified electrician and in the installation manual of the unit you buy. They depend on the model, the distance to the electrical panel and how the wiring is run.',
  },
});

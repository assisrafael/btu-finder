import { defineMessages } from './i18n.tsx';

export const costMessages = defineMessages({
  'pt-BR': {
    title: 'Consumo e custo por mês',
    price: 'Preço da energia, com impostos (R$/kWh)',
    priceInvalid: 'Use um preço de 0,01 a 10, com no máximo duas casas decimais.',
    hoursPerDay: 'Horas de uso por dia',
    hoursPerDayInvalid: 'Use um número inteiro de 1 a 24.',
    daysPerMonth: 'Dias de uso por mês',
    daysPerMonthInvalid: 'Use um número inteiro de 1 a 31.',
    inverter: 'Inverter',
    conventional: 'Convencional',
    use: 'Consumo (kWh)',
    cost: 'Custo',
    from: 'a partir de {cost} por mês',
    checkEntries: 'Confira os valores informados',
    estimate:
      'Estes valores são estimativas para comparar os dois tipos, não uma previsão da sua conta. O consumo real muda com o clima, a temperatura escolhida, o isolamento, a instalação e a manutenção.',
  },
  en: {
    title: 'Monthly use and cost',
    price: 'Electricity price, with taxes (R$/kWh)',
    priceInvalid: 'Use a price from 0.01 to 10, with at most two decimals.',
    hoursPerDay: 'Hours of use per day',
    hoursPerDayInvalid: 'Use a whole number from 1 to 24.',
    daysPerMonth: 'Days of use per month',
    daysPerMonthInvalid: 'Use a whole number from 1 to 31.',
    inverter: 'Inverter',
    conventional: 'Conventional',
    use: 'Use (kWh)',
    cost: 'Cost',
    from: 'from {cost} a month',
    checkEntries: 'Check the entries',
    estimate:
      'These figures are estimates to compare the two types, not a forecast of your bill. Real use changes with the weather, the temperature set, insulation, installation and maintenance.',
  },
});

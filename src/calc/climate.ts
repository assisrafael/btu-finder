// Climate of each city for the full thermal load: docs/THERMAL_LOAD.md (sections 4.5 and 5) and
// docs/CLIMATE.md (source and terms). Design conditions are copied from the source, never estimated.
import type { Orientation } from './capacity.ts';

// Name, state, WMO station, latitude, air pressure (Pa), design month, daily temperature range (K),
// dry-bulb and coincident wet-bulb temperature (°C), optical depths taub and taud.
// oxfmt-ignore
const ROWS = [
  ['Rio Branco', 'AC', '829170', -9.8690, 99025, 9, 12.2, 35.3, 24.9, 0.592, 1.875],
  ['Maceió', 'AL', '829930', -9.5110, 99915, 3, 7.8, 32.3, 25.0, 0.391, 2.473],
  ['Macapá', 'AP', '820980', -0.0452, 101120, 10, 9.5, 35.2, 26.5, 0.506, 2.130],
  ['Manaus', 'AM', '821110', -3.0390, 100362, 10, 9.4, 34.7, 24.6, 0.525, 2.093],
  ['Salvador', 'BA', '832480', -12.9110, 101091, 2, 5.4, 31.3, 26.1, 0.399, 2.453],
  ['Feira de Santana', 'BA', '866580', -12.1830, 98563, 3, 10.3, 34.1, 21.9, 0.387, 2.457],
  ['Ilhéus', 'BA', '833490', -14.8160, 101270, 2, 6.0, 30.6, 25.9, 0.395, 2.518],
  ['Fortaleza', 'CE', '823980', -3.7760, 101025, 12, 4.9, 31.5, 24.4, 0.446, 2.297],
  ['Sobral', 'CE', '817540', -3.7000, 100541, 11, 13.1, 36.8, 21.9, 0.439, 2.298],
  ['Brasília', 'DF', '833780', -15.8630, 89218, 10, 11.3, 31.7, 17.6, 0.409, 2.328],
  ['Vitória', 'ES', '836490', -20.2580, 101284, 2, 7.7, 33.3, 25.2, 0.401, 2.488],
  ['Goiânia', 'GO', '834240', -16.6320, 92669, 9, 13.8, 34.7, 18.9, 0.394, 2.308],
  ['Anápolis', 'GO', '834190', -16.2290, 88399, 9, 12.0, 31.7, 18.3, 0.368, 2.341],
  ['Rio Verde', 'GO', '867530', -17.7857, 92260, 9, 13.7, 33.7, 18.1, 0.408, 2.274],
  ['São Luís', 'MA', '822810', -2.5850, 100674, 11, 6.2, 32.8, 25.0, 0.536, 2.003],
  ['Imperatriz', 'MA', '825640', -5.5310, 99756, 9, 13.1, 36.7, 24.2, 0.465, 2.202],
  ['Cuiabá', 'MT', '833620', -15.6530, 99086, 9, 12.8, 37.9, 21.8, 0.575, 1.889],
  ['Rondonópolis', 'MT', '867280', -16.4500, 97942, 9, 15.5, 37.4, 20.9, 0.507, 2.058],
  ['Sinop', 'MT', '866260', -11.9830, 96929, 9, 14.5, 35.8, 20.5, 0.568, 1.877],
  ['Campo Grande', 'MS', '836120', -20.4690, 94791, 12, 9.4, 34.4, 20.8, 0.405, 2.378],
  ['Dourados', 'MS', '868580', -22.2000, 95799, 12, 9.7, 34.5, 21.5, 0.405, 2.376],
  ['Belo Horizonte', 'MG', '835830', -19.8510, 92198, 2, 9.6, 32.0, 19.3, 0.375, 2.477],
  ['Governador Valadares', 'MG', '867830', -18.7830, 98188, 2, 10.5, 34.4, 22.1, 0.391, 2.436],
  ['Montes Claros', 'MG', '867400', -16.7070, 93781, 10, 11.9, 34.4, 19.0, 0.397, 2.367],
  ['Uberaba', 'MG', '835760', -19.7650, 91974, 10, 10.4, 33.0, 18.6, 0.409, 2.324],
  ['Uberlândia', 'MG', '835250', -18.8830, 90498, 10, 10.4, 31.5, 17.9, 0.400, 2.342],
  ['Belém', 'PA', '821930', -1.3790, 101127, 11, 7.8, 33.0, 25.5, 0.524, 2.087],
  ['Santarém', 'PA', '822440', -2.4220, 100602, 10, 8.2, 33.7, 25.4, 0.507, 2.168],
  ['João Pessoa', 'PB', '827980', -7.1000, 101241, 3, 7.0, 31.5, 24.5, 0.410, 2.476],
  ['Campina Grande', 'PB', '827950', -7.2700, 95441, 2, 9.2, 32.1, 21.7, 0.387, 2.430],
  ['Curitiba', 'PR', '838400', -25.5280, 90852, 2, 9.3, 29.9, 20.4, 0.370, 2.467],
  ['Foz do Iguaçu', 'PR', '838270', -25.5960, 98476, 1, 10.8, 34.7, 22.9, 0.399, 2.423],
  ['Londrina', 'PR', '837680', -23.3340, 94672, 12, 9.5, 33.7, 22.0, 0.388, 2.419],
  ['Maringá', 'PR', '837670', -23.4760, 94947, 2, 9.8, 34.1, 22.1, 0.383, 2.437],
  ['Recife', 'PE', '828990', -8.1260, 101204, 2, 4.9, 32.3, 26.0, 0.415, 2.421],
  ['Caruaru', 'PE', '819560', -8.2357, 94873, 3, 10.3, 31.8, 20.1, 0.373, 2.484],
  ['Petrolina', 'PE', '829840', -9.3620, 96785, 11, 10.8, 36.4, 21.4, 0.401, 2.386],
  ['Teresina', 'PI', '825790', -5.0600, 100525, 10, 12.7, 38.2, 22.5, 0.465, 2.233],
  ['Rio de Janeiro', 'RJ', '837460', -22.8090, 101223, 2, 8.4, 34.8, 24.4, 0.427, 2.400],
  ['Natal', 'RN', '825990', -5.9110, 100708, 2, 6.6, 32.1, 25.1, 0.429, 2.355],
  ['Porto Alegre', 'RS', '839710', -29.9940, 101284, 1, 9.5, 33.4, 24.0, 0.408, 2.406],
  ['Porto Velho', 'RO', '828240', -8.7090, 100253, 9, 10.9, 35.2, 24.0, 0.638, 1.786],
  ['Boa Vista', 'RR', '820220', 2.8460, 100319, 10, 9.3, 35.2, 24.0, 0.455, 2.284],
  ['Florianópolis', 'SC', '838990', -27.6700, 101252, 2, 6.9, 31.1, 25.1, 0.414, 2.469],
  ['São Paulo', 'SP', '837800', -23.6270, 92055, 2, 8.1, 31.4, 20.0, 0.397, 2.412],
  ['Bauru', 'SP', '837220', -22.3450, 94127, 2, 9.4, 34.0, 22.9, 0.392, 2.415],
  ['Campinas', 'SP', '837210', -23.0070, 93628, 2, 9.8, 32.7, 20.3, 0.401, 2.381],
  ['Franca', 'SP', '868180', -20.5845, 89575, 10, 10.0, 31.0, 17.7, 0.396, 2.343],
  ['Guarulhos', 'SP', '830750', -23.4320, 92639, 2, 9.4, 31.5, 21.2, 0.399, 2.401],
  ['Piracicaba', 'SP', '868680', -22.7000, 94634, 2, 10.1, 33.0, 20.8, 0.402, 2.381],
  ['Presidente Prudente', 'SP', '837160', -22.1750, 96032, 12, 10.7, 35.2, 20.9, 0.399, 2.380],
  ['Ribeirão Preto', 'SP', '836520', -21.1340, 94899, 10, 12.6, 35.2, 21.0, 0.432, 2.294],
  ['São José dos Campos', 'SP', '838290', -23.2167, 93801, 2, 10.2, 32.8, 20.4, 0.395, 2.410],
  ['Sorocaba', 'SP', '869070', -23.4257, 94203, 2, 10.1, 32.1, 20.7, 0.402, 2.383],
  ['Aracaju', 'SE', '830950', -10.9840, 101241, 3, 5.2, 30.9, 25.4, 0.393, 2.521],
  ['Palmas', 'TO', '830650', -10.2880, 98522, 9, 12.0, 36.3, 21.2, 0.450, 2.238],
] as const;

export const CITIES = ROWS.map(
  ([name, state, station, latitude, pressure, month, range, dryBulb, wetBulb, taub, taud]) => ({
    name,
    state,
    station,
    latitude,
    pressure,
    month,
    range,
    dryBulb,
    wetBulb,
    taub,
    taud,
  }),
);

export type City = (typeof CITIES)[number];

// Extraterrestrial irradiance (W/m²) and declination (°) on the 21st of each month, January first.
const E0 = [1416, 1401, 1381, 1356, 1336, 1336, 1336, 1338, 1359, 1380, 1405, 1417];
const DECLINATION = [-20, -10.8, 0, 11.6, 20, 23.45, 20.6, 12.3, 0, -10.5, -19.8, -23.45];

// Solar time, and the share of the daily range that is taken from the dry-bulb temperature.
const HOURS = [
  { hour: 9, rangeShare: 0.55 },
  { hour: 12, rangeShare: 0.13 },
  { hour: 15, rangeShare: 0 },
  { hour: 17, rangeShare: 0.14 },
] as const;

// Degrees from north, clockwise.
const AZIMUTH: Record<Orientation, number> = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
};

const INDOOR_TEMPERATURE = 24;
const INDOOR_RELATIVE_HUMIDITY = 0.5;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Half up to `digits` decimals. The tolerance keeps an exact half from falling short. */
const round = (value: number, digits = 0) =>
  Math.floor(value * 10 ** digits + 0.5 + 1e-7) / 10 ** digits;

/** Saturation pressure over water, in Pa (ASHRAE formula, above 0 °C). */
function saturationPressure(temperature: number) {
  const t = temperature + 273.15;
  return Math.exp(
    -5.8002206e3 / t +
      1.3914993 -
      4.8640239e-2 * t +
      4.1764768e-5 * t ** 2 -
      1.4452093e-8 * t ** 3 +
      6.5459673 * Math.log(t),
  );
}

/** kg of water per kg of dry air. */
const humidityRatio = (vapourPressure: number, pressure: number) =>
  (0.621945 * vapourPressure) / (pressure - vapourPressure);

/** Irradiance in W/m² on each wall direction and on a horizontal surface, under a clear sky. */
function sun(city: City, hour: number) {
  const { taub, taud } = city;
  const latitude = radians(city.latitude);
  // The month is always 1 to 12 (tested), so both tables have the value.
  const declination = radians(DECLINATION[city.month - 1]!);
  const e0 = E0[city.month - 1]!;
  const hourAngle = radians(15 * (hour - 12));
  const sinHeight =
    Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle) +
    Math.sin(latitude) * Math.sin(declination);
  const height = (Math.asin(sinHeight) * 180) / Math.PI;
  const airMass = 1 / (sinHeight + 0.50572 * (6.07995 + height) ** -1.6364);
  const beamExponent = 1.454 - 0.406 * taub - 0.268 * taud + 0.021 * taub * taud;
  const diffuseExponent = 0.507 + 0.205 * taub - 0.08 * taud - 0.19 * taub * taud;
  const beam = e0 * Math.exp(-taub * airMass ** beamExponent);
  const diffuse = e0 * Math.exp(-taud * airMass ** diffuseExponent);
  const horizontal = beam * sinHeight + diffuse;

  const wall = (orientation: Orientation) => {
    const azimuth = radians(AZIMUTH[orientation]);
    const cosIncidence =
      Math.sin(azimuth) * (-Math.cos(declination) * Math.sin(hourAngle)) +
      Math.cos(azimuth) *
        (Math.cos(latitude) * Math.sin(declination) -
          Math.sin(latitude) * Math.cos(declination) * Math.cos(hourAngle));
    // Direct sun, half of the sky and half of the ground, which reflects 0.2.
    return round(beam * Math.max(0, cosIncidence) + 0.5 * diffuse + 0.5 * 0.2 * horizontal);
  };

  return {
    N: wall('N'),
    NE: wall('NE'),
    E: wall('E'),
    SE: wall('SE'),
    S: wall('S'),
    SW: wall('SW'),
    W: wall('W'),
    NW: wall('NW'),
    horizontal: round(horizontal),
  };
}

/** The values of docs/THERMAL_LOAD.md section 5 for a city, rounded as printed there. */
export function climateOf(city: City) {
  const { pressure, dryBulb, wetBulb } = city;

  const saturated = humidityRatio(saturationPressure(wetBulb), pressure);
  const outdoor =
    ((2501 - 2.326 * wetBulb) * saturated - 1.006 * (dryBulb - wetBulb)) /
    (2501 + 1.86 * dryBulb - 4.186 * wetBulb);
  const indoor = humidityRatio(
    INDOOR_RELATIVE_HUMIDITY * saturationPressure(INDOOR_TEMPERATURE),
    pressure,
  );

  return {
    /** g of water per kg of dry air. */
    outdoorHumidity: round(outdoor * 1000, 1),
    indoorHumidity: round(indoor * 1000, 1),
    hours: HOURS.map(({ hour, rangeShare }) => ({
      hour,
      temperature: round(dryBulb - city.range * rangeShare, 1),
      sun: sun(city, hour),
    })),
  };
}

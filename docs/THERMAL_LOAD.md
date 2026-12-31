# Calculation rules: full thermal load

**Every result is an estimate. It does not replace a thermal load calculation or a design signed by a qualified professional.**

This is the third level, after the quick and detailed levels of [CALCULATIONS.md](CALCULATIONS.md). Scope: one room in a home or small office in Brazil, cooled by one single-split unit. Heat flows are computed in W and reported in BTU/h; areas are in m², lengths in m, temperatures in °C.

Not covered: duct design, commercial or industrial buildings, multi-split, and replacing a signed engineering design.

## 1. Sources and marks

Every figure carries one of these marks. A mark on a table's heading or column covers every figure in it.

| Mark | Source (read on 2026-12-31) |
|---|---|
| [UFP] | Universidade Federal de Pelotas, [Planilha de carga térmica](https://wp.ufpel.edu.br/proben/planilha-de-carga-termica/) ([spreadsheet](https://docs.google.com/spreadsheets/d/1xJ4dStYswu2sdtnZldPMfwOBr52h6lTuWTHRaV5Ua9E/copy)) |
| [N2] | ABNT, [draft 02:135.07-001/2, September 2003](https://labeee.ufsc.br/sites/default/files/projetos/normalizacao/Termica_parte2_SET2004.pdf), the public draft that preceded NBR 15220-2 (transmittance, solar heat factor, material properties), hosted by LabEEE/UFSC. A draft, not the standard in force |
| [CAT] | LabEEE/UFSC, [Catálogo de propriedades térmicas de paredes e coberturas, v.4](https://labeee.ufsc.br/sites/default/files/disciplinas/catalogo_caixa_v4.PDF) |
| [INI] | LabEEE/UFSC, [INI-R, draft V1, 2020](https://labeee.ufsc.br/sites/default/files/documents/2020.11.09-INI-R_V1.pdf), table C.9 (reference glazing) |
| [ETB] | Engineering ToolBox, [Persons heat gain](https://www.engineeringtoolbox.com/persons-heat-gain-d_242.html), at 25.6 °C |
| [RE9] | ANVISA, [Resolução RE nº 9 of 2003](https://www.normasbrasil.com.br/norma/resolucao-9-2003_99493.html), items 3.1 and 3.4. Written for public and collective buildings, and since replaced by ABNT NBR 17037, which was not read |
| [OBL] | Climate.OneBuilding.Org, [Brazil weather files](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/index.html), TMYx 2009–2023; the `.stat` file of each station gives the 2025 ASHRAE Handbook design conditions |
| [EPR] | EnergyPlus, [Engineering Reference 9.6, Climate calculations](https://bigladdersoftware.com/epx/docs/9-6/engineering-reference/climate-calculations.html) (clear-sky model, solar data by month) |
| [EPS] | EnergyPlus source, [WeatherManager.cc](https://raw.githubusercontent.com/NatLabRockies/EnergyPlus/develop/src/EnergyPlus/WeatherManager.cc), `DefaultTempRangeMult` (temperature over the day) |
| [PSY] | PsychroLib, [source code](https://raw.githubusercontent.com/psychrometrics/psychrolib/master/src/python/psychrolib/__init__.py) (humidity of air, ASHRAE formulas) |
| [A] | Author's figure or choice: no public source was used. Treat it as a judgement to be reviewed. |

The paid ABNT and ASHRAE documents themselves were not read. Numbers in the worked examples are illustrative inputs [A] or the result of the rules.

## 2. Method

A steady-state calculation at four moments of a hot design day [A]. The heat entering the room is computed at 9, 12, 15 and 17 h (solar time) [A]; the hour with the **largest total** is the design hour (the earliest on a tie), and its ten parts are the result [A]. All parts are from the same hour, so they add up.

### 2.1 Conditions

- Indoors: 24 °C, inside the 23 to 26 °C summer range of [RE9]; 50 % relative humidity [A].
- Outdoors: the city's table in section 5.
- ΔT = outdoor temperature − 24.
- A space next to the room that is not air conditioned (another room, another floor) is 3 K cooler than outdoors: ΔTi = ΔT − 3 [A].

### 2.2 The parts

`max(0, x)` means a negative value counts as 0: heat leaving the room never reduces the load [A].

| Part | Heat in W | Source |
|---|---|---|
| `windowSun` | for each window: area × SF × shade × I(its direction); add all windows | SF [INI]; shade 4.3; adding every window at one hour [A] |
| `windowGlass` | total window area × Ug × max(0, ΔT) | conduction U·A·ΔT [N2] |
| `externalWalls` | for each outside wall: area × U × max(0, ΔT + α × I(its direction) × 0.04) | U × (ΔT + α·I·Rse), with Rse = 0.04 m²·K/W [N2], solar part as its solar factor 4·U·α |
| `internalWalls` | length × height × U × max(0, ΔTi) | [N2], ΔTi [A] |
| `roof` | area × U × max(0, ΔT + α × I(horizontal) × 0.04); under another floor: area × U × max(0, ΔTi) | as for walls |
| `floor` | over another floor: area × 2.95 × max(0, ΔTi); on the ground: 0 | U [CAT] (precast slab); using it for heat going up and 0 on the ground [A] |
| `people` | people × (sensible + latent), already in BTU/h | [ETB] |
| `lighting` | lamp power | [UFP] |
| `equipment` | equipment power | [UFP] |
| `airRenewal` | V = people × flow (m³/h). 1.2 × V ÷ 3600 × (1000 × max(0, ΔT) + 2501 × max(0, wo − wi)) | air density 1.2 kg/m³ and heat 1000 J/(kg·K) [UFP]; latent heat 2501 J/g [PSY]; wo, wi in g/kg from section 5 |

Conversion [UFP]: BTU/h = W ÷ 1.163 × 3.9683.

The method ignores the delay and damping that heavy walls and slabs give (thermal mass), so it tends to overstate the load of heavy construction [A].

### 2.3 Rounding and size

As in CALCULATIONS.md 2.1 and 2.2 [A]: each part is computed without intermediate rounding (the climate table's values are used as printed), rounded half up to a whole BTU/h, and the total is the sum of the rounded parts. A part's bar is part ÷ total. The size is the smallest of **9,000 · 12,000 · 18,000 · 22,000 · 24,000 · 30,000 · 36,000 · 48,000 · 55,000 · 60,000** BTU/h that is greater than or equal to the total. No safety margin. Above 60,000, no size is recommended and the app says the room needs a design by a qualified professional.

Missing or impossible answers are refused as in CALCULATIONS.md 2.3 [A].

## 3. Questions

### 3.1 Answers reused from the quick and detailed levels

Allowed values and defaults are those of CALCULATIONS.md 3.1 and 4.2.

| Identifier | Use here |
|---|---|
| `area` | roof, floor, default wall lengths and lamp power |
| `people` | people and air renewal; every person counts |
| `devices` | default equipment power, devices × 135 W |
| `strongSun` | default window direction: yes → west, no → southeast |
| `ceilingHeight` | wall areas |
| `windows` (`area`, `orientation`, `protection`) | `windowSun`, `windowGlass`, taken from the walls |
| `glass` | glass values (4.3) |
| `southWall` | outside wall that receives the south values |
| `otherWall` | outside wall in the directions of `wallDirections` |
| `innerWall` | `internalWalls` |
| `wallType` | default `wallMaterial` |
| `roof`, `floorType` | roof and floor |
| `activity` | heat per person |
| `roomUse` | default lamp power: 11.9 W/m² bedroom or living room, 10.5 W/m² office [UFP] |
| `lampPower`, `equipmentPower` | `lighting`, `equipment` |
| `climate` | only preselects the city (below); the city then replaces it |

Wall area = length × ceiling height, minus windows: south-facing windows come out of the south wall, all others out of the other wall; a result below zero counts as 0. The other wall's area is divided equally among its directions [A].

### 3.2 New questions, with defaults for what a homeowner may not know

All choices and defaults are [A]; the values behind them are in section 4.

| Identifier | Question | Choices | Default |
|---|---|---|---|
| `city` | Nearest city | the cities of [CLIMATE.md](CLIMATE.md) | from `climate`: mild → Curitiba; slightly hot → São Paulo; hot → Rio de Janeiro; very hot → Teresina |
| `wallDirections` | Which way do the other outside walls face? | 1 to 3 of the 8 directions | direction of the first window; with no window, as `strongSun` |
| `wallMaterial` | What are the walls made of? | ceramic block 9 cm or 14 cm, concrete block 9 cm or 14 cm, solid brick 10 cm | light walls → ceramic 9 cm; heavy → ceramic 14 cm |
| `wallColour` | Outside wall colour | light, medium, dark | medium |
| `underRoof` | Only for an uninsulated roof: what is under the tiles? | precast slab, solid slab, PVC, wood or plaster ceiling | precast slab |
| `roofColour` | Roof colour | light, clay or grey, dark | clay or grey |
| `airRenewal` | Is the room often opened or draughty? | no, yes | no |

A person who does not know the city's direction of a wall or window can read it from the phone's compass [A].

## 4. Material and orientation values

### 4.1 Walls and roofs

U in W/(m²·K).

| Outside and inner walls, plastered both sides unless said | U | Source |
|---|---:|---|
| Ceramic block 9 cm | 2.59 | [CAT] |
| Ceramic block 14 cm | 1.98 | [CAT] |
| Concrete block 9 cm | 2.86 | [CAT] |
| Concrete block 14 cm | 2.76 | [CAT] |
| Solid brick 10 cm, not plastered | 3.70 | [CAT] |

Inner walls use the same U as the outside walls [A].

| Above the room (`roof`, `underRoof`) | U | Source |
|---|---:|---|
| Exposed slab (solid, 10 cm, no tiles) | 3.73 | [CAT] |
| Slab with 2.5 cm insulation | 1.12 | [A], computed with [N2]: 1 ÷ (0.17 + 0.10 ÷ 1.75 + 0.025 ÷ 0.040 + 0.04) |
| Another floor (precast slab) | 2.95 | [CAT] |
| Insulated roof (ceramic tile, air space, precast slab with EPS) | 1.52 | [CAT] |
| Uninsulated: tile and precast slab | 1.79 | [CAT] |
| Uninsulated: tile and solid slab | 2.05 | [CAT] |
| Uninsulated: tile and PVC ceiling | 1.75 | [CAT] |
| Uninsulated: tile and wood ceiling | 2.02 | [CAT] |
| Uninsulated: tile and plaster ceiling | 1.93 | [CAT] |

The terms in the slab formula [N2]: inner and outer surface resistances 0.17 (heat going down) and 0.04; concrete conductivity 1.75 W/(m·K); expanded polystyrene 0.040 W/(m·K).

### 4.2 Sun absorptance (α)

| Choice | α | Basis [N2], table B.2 |
|---|---:|---|
| Wall, light | 0.3 | yellow paint; choosing it for "light" [A] |
| Wall, medium | 0.5 | upper value of light plaster (0.30/0.50) [A] |
| Wall, dark | 0.7 | dark green paint [A] |
| Roof, light | 0.3 | [A] |
| Roof, clay or grey | 0.75 | clay tile (0.75/0.80) |
| Roof, dark | 0.9 | dark surfaces, between dark paint and black [A] |

### 4.3 Windows

| Glass | Ug, W/(m²·K) | SF (share of sun that enters) | Source |
|---|---:|---:|---|
| Common glass | 5.70 | 0.87 | [INI] |
| Glass block | 3.00 | 0.44 | [A]; SF is about half of common glass, the ratio [UFP] uses between them |

| Protection (`protection`) | shade | Source |
|---|---:|---|
| None | 1.00 | |
| Internal (curtain, blind) | 0.43 | [A] from [UFP]: median over the directions of protected ÷ unprotected values |
| External (shutter, awning, louvre) | 0.29 | [A] from [UFP], same way |

### 4.4 People and air

| `activity` | Sensible, BTU/h | Latent, BTU/h | [ETB] row used [A] |
|---|---:|---:|---|
| Seated | 215 | 185 | offices, hotels, apartments |
| Moderate work | 220 | 280 | bank |
| Light work standing | 240 | 310 | restaurant (includes a food allowance) |

These replace the watts per person of the detailed level, which do not split sensible from latent heat.

Outdoor air flow per person: **27 m³/h**, the minimum of [RE9] for conditioned spaces; applying it to homes is [A]. Open or draughty room: 54 m³/h [A].

### 4.5 Orientation values

The sun on each wall direction differs by city and hour, so the values are in the table of section 5.2 (W/m²). How they were computed:

1. Clear sky, 21st of the city's design month [EPR], with optical depths `taub`, `taud` [OBL] and extraterrestrial irradiance E0 and declination δ from the [EPR] table by month:
   - sun height β: sin β = cos L cos δ cos H + sin L sin δ, with L the latitude and H = 15° × (hour − 12);
   - air mass m = 1 ÷ (sin β + 0.50572 × (6.07995 + β°)^−1.6364);
   - ab = 1.454 − 0.406 taub − 0.268 taud + 0.021 taub taud; ad = 0.507 + 0.205 taub − 0.080 taud − 0.190 taub taud;
   - beam Eb = E0 × exp(−taub × m^ab); diffuse Ed = E0 × exp(−taud × m^ad).
2. Horizontal = Eb sin β + Ed.
3. Vertical wall facing azimuth A (from north, clockwise) = Eb × max(0, cos θ) + 0.5 Ed + 0.5 × 0.2 × Horizontal, where cos θ = sin A × (−cos δ sin H) + cos A × (cos L sin δ − sin L cos δ cos H). An evenly bright sky and a ground that reflects 0.2 are [A].
4. Rounded half up to a whole W/m².

These are computed by the author from the sources above, not measured. As a check, at solar noon the beam and diffuse formulas come within 1.3 % of the values each station's `.stat` file publishes for the design month.

## 5. Climate values by city

The tables below give the 27 state capitals. [CLIMATE.md](CLIMATE.md) lists the other cities of the app, whose values follow the same rules.

Each city needs: latitude, air pressure, design month, daily temperature range, design dry-bulb and coincident wet-bulb temperature, `taub` and `taud`; from them come the temperature and sun at each hour and the humidity of the air.

### 5.1 Design conditions

[OBL], for the hottest month of each station: the **1 %** cooling dry-bulb temperature, its coincident wet bulb and the daily range. Latitude is shown to two decimals; the sun values of 5.2 use the station's full latitude. Choosing 1 % (not 0.4 %) and the station for each capital (its airport where there is one) is [A]. Humidity ratios are computed with [PSY] from dry bulb, wet bulb and pressure (indoors: 24 °C, 50 %).

| City (state) | Station (WMO) | Latitude | Pressure (Pa) | Month | Range (K) | Dry bulb (°C) | Wet bulb (°C) | taub | taud | Outdoor humidity (g/kg) | Indoor humidity (g/kg) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rio Branco (AC) | [829170](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AC_Acre/BRA_AC_Rio.Branco-Medici.Intl.AP.829170_TMYx.2009-2023.zip) | -9.87 | 99025 | 9 | 12.2 | 35.3 | 24.9 | 0.592 | 1.875 | 16.0 | 9.5 |
| Maceió (AL) | [829930](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AL_Alagoas/BRA_AL_Maceio-Palmares.Intl.AP.829930_TMYx.2009-2023.zip) | -9.51 | 99915 | 3 | 7.8 | 32.3 | 25.0 | 0.391 | 2.473 | 17.3 | 9.4 |
| Macapá (AP) | [820980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AP_Amapa/BRA_AP_Macapa.820980_TMYx.2009-2023.zip) | -0.05 | 101120 | 10 | 9.5 | 35.2 | 26.5 | 0.506 | 2.130 | 18.4 | 9.3 |
| Manaus (AM) | [821110](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AM_Amazonas/BRA_AM_Manaus-Gomes.Intl.AP.821110_TMYx.2009-2023.zip) | -3.04 | 100362 | 10 | 9.4 | 34.7 | 24.6 | 0.525 | 2.093 | 15.5 | 9.4 |
| Salvador (BA) | [832480](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/BA_Bahia/BRA_BA_Salvador-Magalhaes.Intl.AP.832480_TMYx.2009-2023.zip) | -12.91 | 101091 | 2 | 5.4 | 31.3 | 26.1 | 0.399 | 2.453 | 19.3 | 9.3 |
| Fortaleza (CE) | [823980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/CE_Ceara/BRA_CE_Fortaleza-Pinto.Martins.Intl.AP.823980_TMYx.2009-2023.zip) | -3.78 | 101025 | 12 | 4.9 | 31.5 | 24.4 | 0.446 | 2.297 | 16.4 | 9.3 |
| Brasília (DF) | [833780](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/DF_Distrito_Federal/BRA_DF_Brasilia-Kubitschek.Intl.AP.833780_TMYx.2009-2023.zip) | -15.86 | 89218 | 10 | 11.3 | 31.7 | 17.6 | 0.409 | 2.328 | 8.5 | 10.6 |
| Vitória (ES) | [836490](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/ES_Espirito_Santo/BRA_ES_Vitoria-Aguiar.Salles.AP.836490_TMYx.2009-2023.zip) | -20.26 | 101284 | 2 | 7.7 | 33.3 | 25.2 | 0.401 | 2.488 | 16.9 | 9.3 |
| Goiânia (GO) | [834240](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/GO_Goias/BRA_GO_Goiania-Santa.Genoveva.AP.834240_TMYx.2009-2023.zip) | -16.63 | 92669 | 9 | 13.8 | 34.7 | 18.9 | 0.394 | 2.308 | 8.4 | 10.2 |
| São Luís (MA) | [822810](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MA_Maranhao/BRA_MA_Sao.Luis-Machado.Intl.AP.822810_TMYx.2009-2023.zip) | -2.58 | 100674 | 11 | 6.2 | 32.8 | 25.0 | 0.536 | 2.003 | 16.9 | 9.4 |
| Cuiabá (MT) | [833620](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MT_Mato_Grosso/BRA_MT_Cuiaba-Rondon.Intl.AP.833620_TMYx.2009-2023.zip) | -15.65 | 99086 | 9 | 12.8 | 37.9 | 21.8 | 0.575 | 1.889 | 10.1 | 9.5 |
| Campo Grande (MS) | [836120](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MS_Mato_Grosso_do_Sul/BRA_MS_Campo.Grande.Intl.AP.836120_TMYx.2009-2023.zip) | -20.47 | 94791 | 12 | 9.4 | 34.4 | 20.8 | 0.405 | 2.378 | 10.9 | 9.9 |
| Belo Horizonte (MG) | [835830](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Belo.Horizonte-Pampulha-Andrade.AP.835830_TMYx.2009-2023.zip) | -19.85 | 92198 | 2 | 9.6 | 32.0 | 19.3 | 0.375 | 2.477 | 10.2 | 10.2 |
| Belém (PA) | [821930](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PA_Para/BRA_PA_Belem-Val.de.Cans.Intl.AP.821930_TMYx.2009-2023.zip) | -1.38 | 101127 | 11 | 7.8 | 33.0 | 25.5 | 0.524 | 2.087 | 17.6 | 9.3 |
| João Pessoa (PB) | [827980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PB_Paraiba/BRA_PB_Joao.Pessoa.827980_TMYx.2009-2023.zip) | -7.10 | 101241 | 3 | 7.0 | 31.5 | 24.5 | 0.410 | 2.476 | 16.5 | 9.3 |
| Curitiba (PR) | [838400](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PR_Parana/BRA_PR_Curitiba-Pena.Intl.AP.838400_TMYx.2009-2023.zip) | -25.53 | 90852 | 2 | 9.3 | 29.9 | 20.4 | 0.370 | 2.467 | 12.9 | 10.4 |
| Recife (PE) | [828990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PE_Pernambuco/BRA_PE_Recife-Guararapes-Freyre.Intl.AP.828990_TMYx.2009-2023.zip) | -8.13 | 101204 | 2 | 4.9 | 32.3 | 26.0 | 0.415 | 2.421 | 18.7 | 9.3 |
| Teresina (PI) | [825790](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PI_Piaui/BRA_PI_Teresina-Portella.AP.825790_TMYx.2009-2023.zip) | -5.06 | 100525 | 10 | 12.7 | 38.2 | 22.5 | 0.465 | 2.233 | 10.8 | 9.4 |
| Rio de Janeiro (RJ) | [837460](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RJ_Rio_de_Janeiro/BRA_RJ_Rio.de.Janeiro-Galeao-Jobim.Intl.AP.837460_TMYx.2009-2023.zip) | -22.81 | 101223 | 2 | 8.4 | 34.8 | 24.4 | 0.427 | 2.400 | 15.0 | 9.3 |
| Natal (RN) | [825990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RN_Rio_Grande_do_Norte/BRA_RN_Natal.Intl.AP.825990_TMYx.2009-2023.zip) | -5.91 | 100708 | 2 | 6.6 | 32.1 | 25.1 | 0.429 | 2.355 | 17.4 | 9.4 |
| Porto Alegre (RS) | [839710](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RS_Rio_Grande_do_Sul/BRA_RS_Porto.Alegre-Salgado.Filho.Intl.AP.839710_TMYx.2009-2023.zip) | -29.99 | 101284 | 1 | 9.5 | 33.4 | 24.0 | 0.408 | 2.406 | 14.9 | 9.3 |
| Porto Velho (RO) | [828240](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RO_Rondonia/BRA_RO_Porto.Velho-Oliveira.Intl.AP.828240_TMYx.2009-2023.zip) | -8.71 | 100253 | 9 | 10.9 | 35.2 | 24.0 | 0.638 | 1.786 | 14.4 | 9.4 |
| Boa Vista (RR) | [820220](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RR_Roraima/BRA_RR_Boa.Vista.Intl.AP.820220_TMYx.2009-2023.zip) | 2.85 | 100319 | 10 | 9.3 | 35.2 | 24.0 | 0.455 | 2.284 | 14.3 | 9.4 |
| Florianópolis (SC) | [838990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SC_Santa_Catarina/BRA_SC_Florianopolis-Luz.Intl.AP.838990_TMYx.2009-2023.zip) | -27.67 | 101252 | 2 | 6.9 | 31.1 | 25.1 | 0.414 | 2.469 | 17.7 | 9.3 |
| São Paulo (SP) | [837800](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Sao.Paulo-Congonhas.AP.837800_TMYx.2009-2023.zip) | -23.63 | 92055 | 2 | 8.1 | 31.4 | 20.0 | 0.397 | 2.412 | 11.4 | 10.3 |
| Aracaju (SE) | [830950](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SE_Sergipe/BRA_SE_Aracaju-Santa.Maria.Intl.AP.830950_TMYx.2009-2023.zip) | -10.98 | 101241 | 3 | 5.2 | 30.9 | 25.4 | 0.393 | 2.521 | 18.3 | 9.3 |
| Palmas (TO) | [830650](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/TO_Tocantins/BRA_TO_Palmas-Rodrigues.AP.830650_TMYx.2009-2023.zip) | -10.29 | 98522 | 9 | 12.0 | 36.3 | 21.2 | 0.450 | 2.238 | 10.0 | 9.6 |

### 5.2 Temperature and sun by hour

Temperature at an hour = dry bulb − range × multiplier, rounded to 0.1 °C; multipliers: 9 h 0.55, 12 h 0.13, 15 h 0.00, 17 h 0.14 [EPS]. Irradiance in W/m² on a surface facing each direction (4.5).

| City | Hour | T (°C) | N | NE | E | SE | S | SW | W | NW | Horizontal |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rio Branco | 9 | 28.6 | 223 | 515 | 592 | 408 | 147 | 147 | 147 | 147 | 610 |
| Rio Branco | 12 | 33.7 | 326 | 288 | 198 | 198 | 198 | 198 | 198 | 288 | 943 |
| Rio Branco | 15 | 35.3 | 223 | 147 | 147 | 147 | 147 | 408 | 592 | 515 | 610 |
| Rio Branco | 17 | 33.6 | 74 | 62 | 62 | 62 | 62 | 241 | 328 | 258 | 162 |
| Maceió | 9 | 28.0 | 215 | 607 | 712 | 468 | 117 | 117 | 117 | 117 | 684 |
| Maceió | 12 | 31.3 | 315 | 270 | 161 | 161 | 161 | 161 | 161 | 270 | 1034 |
| Maceió | 15 | 32.3 | 215 | 117 | 117 | 117 | 117 | 468 | 712 | 607 | 684 |
| Maceió | 17 | 31.2 | 68 | 45 | 45 | 45 | 45 | 396 | 564 | 428 | 190 |
| Macapá | 9 | 30.0 | 131 | 392 | 631 | 577 | 262 | 131 | 131 | 131 | 636 |
| Macapá | 12 | 34.0 | 179 | 179 | 179 | 285 | 329 | 285 | 179 | 179 | 976 |
| Macapá | 15 | 35.2 | 131 | 131 | 131 | 131 | 262 | 577 | 631 | 392 | 636 |
| Macapá | 17 | 33.9 | 54 | 54 | 54 | 54 | 122 | 353 | 409 | 257 | 169 |
| Manaus | 9 | 29.5 | 135 | 409 | 625 | 554 | 237 | 135 | 135 | 135 | 638 |
| Manaus | 12 | 33.5 | 182 | 182 | 182 | 257 | 288 | 257 | 182 | 182 | 976 |
| Manaus | 15 | 34.7 | 135 | 135 | 135 | 135 | 237 | 554 | 625 | 409 | 638 |
| Manaus | 17 | 33.4 | 57 | 57 | 57 | 57 | 118 | 346 | 404 | 259 | 175 |
| Salvador | 9 | 28.3 | 122 | 525 | 715 | 558 | 146 | 122 | 122 | 122 | 715 |
| Salvador | 12 | 30.6 | 201 | 191 | 166 | 166 | 166 | 166 | 166 | 191 | 1060 |
| Salvador | 15 | 31.3 | 122 | 122 | 122 | 122 | 146 | 558 | 715 | 525 | 715 |
| Salvador | 17 | 30.5 | 52 | 52 | 52 | 52 | 124 | 488 | 597 | 386 | 226 |
| Fortaleza | 9 | 28.8 | 123 | 287 | 636 | 684 | 403 | 123 | 123 | 123 | 649 |
| Fortaleza | 12 | 30.9 | 167 | 167 | 167 | 379 | 467 | 379 | 167 | 167 | 977 |
| Fortaleza | 15 | 31.5 | 123 | 123 | 123 | 123 | 403 | 684 | 636 | 287 | 649 |
| Fortaleza | 17 | 30.8 | 52 | 52 | 52 | 52 | 233 | 477 | 472 | 221 | 190 |
| Brasília | 9 | 25.5 | 139 | 542 | 702 | 525 | 127 | 127 | 127 | 127 | 707 |
| Brasília | 12 | 30.2 | 257 | 232 | 172 | 172 | 172 | 172 | 172 | 232 | 1046 |
| Brasília | 15 | 31.7 | 139 | 127 | 127 | 127 | 127 | 525 | 702 | 542 | 707 |
| Brasília | 17 | 30.1 | 55 | 55 | 55 | 55 | 112 | 458 | 568 | 378 | 224 |
| Vitória | 9 | 29.1 | 175 | 578 | 712 | 500 | 120 | 120 | 120 | 120 | 709 |
| Vitória | 12 | 32.3 | 315 | 270 | 162 | 162 | 162 | 162 | 162 | 270 | 1038 |
| Vitória | 15 | 33.3 | 175 | 120 | 120 | 120 | 120 | 500 | 712 | 578 | 709 |
| Vitória | 17 | 32.2 | 54 | 54 | 54 | 54 | 106 | 488 | 616 | 415 | 240 |
| Goiânia | 9 | 27.1 | 285 | 642 | 694 | 410 | 120 | 120 | 120 | 120 | 659 |
| Goiânia | 12 | 32.9 | 425 | 349 | 166 | 166 | 166 | 166 | 166 | 349 | 1000 |
| Goiânia | 15 | 34.7 | 285 | 120 | 120 | 120 | 120 | 410 | 694 | 642 | 659 |
| Goiânia | 17 | 32.8 | 82 | 46 | 46 | 46 | 46 | 353 | 516 | 404 | 178 |
| São Luís | 9 | 29.4 | 140 | 315 | 600 | 617 | 353 | 140 | 140 | 140 | 625 |
| São Luís | 12 | 32.0 | 188 | 188 | 188 | 357 | 427 | 357 | 188 | 188 | 957 |
| São Luís | 15 | 32.8 | 140 | 140 | 140 | 140 | 353 | 617 | 600 | 315 | 625 |
| São Luís | 17 | 31.9 | 60 | 60 | 60 | 60 | 172 | 359 | 371 | 201 | 173 |
| Cuiabá | 9 | 30.9 | 265 | 546 | 592 | 375 | 144 | 144 | 144 | 144 | 599 |
| Cuiabá | 12 | 36.2 | 396 | 337 | 193 | 193 | 193 | 193 | 193 | 337 | 926 |
| Cuiabá | 15 | 37.9 | 265 | 144 | 144 | 144 | 144 | 375 | 592 | 546 | 599 |
| Cuiabá | 17 | 36.1 | 80 | 60 | 60 | 60 | 60 | 237 | 329 | 264 | 158 |
| Campo Grande | 9 | 29.2 | 132 | 440 | 694 | 619 | 259 | 132 | 132 | 132 | 759 |
| Campo Grande | 12 | 33.2 | 173 | 173 | 173 | 208 | 222 | 208 | 173 | 173 | 1075 |
| Campo Grande | 15 | 34.4 | 132 | 132 | 132 | 132 | 259 | 619 | 694 | 440 | 759 |
| Campo Grande | 17 | 33.1 | 67 | 67 | 67 | 67 | 252 | 597 | 632 | 336 | 304 |
| Belo Horizonte | 9 | 26.7 | 174 | 591 | 733 | 517 | 122 | 122 | 122 | 122 | 729 |
| Belo Horizonte | 12 | 30.8 | 316 | 272 | 165 | 165 | 165 | 165 | 165 | 272 | 1065 |
| Belo Horizonte | 15 | 32.0 | 174 | 122 | 122 | 122 | 122 | 517 | 733 | 591 | 729 |
| Belo Horizonte | 17 | 30.7 | 54 | 54 | 54 | 54 | 110 | 508 | 641 | 430 | 246 |
| Belém | 9 | 28.7 | 132 | 303 | 600 | 624 | 359 | 132 | 132 | 132 | 615 |
| Belém | 12 | 32.0 | 179 | 179 | 179 | 362 | 437 | 362 | 179 | 179 | 944 |
| Belém | 15 | 33.0 | 132 | 132 | 132 | 132 | 359 | 624 | 600 | 303 | 615 |
| Belém | 17 | 31.9 | 56 | 56 | 56 | 56 | 174 | 368 | 379 | 201 | 167 |
| João Pessoa | 9 | 27.7 | 188 | 580 | 700 | 478 | 116 | 116 | 116 | 116 | 676 |
| João Pessoa | 12 | 30.6 | 273 | 240 | 160 | 160 | 160 | 160 | 160 | 240 | 1023 |
| João Pessoa | 15 | 31.5 | 188 | 116 | 116 | 116 | 116 | 478 | 700 | 580 | 676 |
| João Pessoa | 17 | 30.5 | 62 | 46 | 46 | 46 | 46 | 389 | 548 | 413 | 188 |
| Curitiba | 9 | 24.8 | 236 | 635 | 733 | 473 | 121 | 121 | 121 | 121 | 721 |
| Curitiba | 12 | 28.7 | 407 | 335 | 163 | 163 | 163 | 163 | 163 | 335 | 1045 |
| Curitiba | 15 | 29.9 | 236 | 121 | 121 | 121 | 121 | 473 | 733 | 635 | 721 |
| Curitiba | 17 | 28.6 | 55 | 55 | 55 | 55 | 93 | 505 | 654 | 452 | 255 |
| Recife | 9 | 29.6 | 122 | 481 | 702 | 584 | 195 | 122 | 122 | 122 | 701 |
| Recife | 12 | 31.7 | 167 | 167 | 167 | 198 | 210 | 198 | 167 | 167 | 1048 |
| Recife | 15 | 32.3 | 122 | 122 | 122 | 122 | 195 | 584 | 702 | 481 | 701 |
| Recife | 17 | 31.6 | 51 | 51 | 51 | 51 | 132 | 469 | 562 | 355 | 210 |
| Teresina | 9 | 31.2 | 128 | 440 | 661 | 570 | 220 | 128 | 128 | 128 | 666 |
| Teresina | 12 | 36.5 | 175 | 175 | 175 | 233 | 257 | 233 | 175 | 175 | 1009 |
| Teresina | 15 | 38.2 | 128 | 128 | 128 | 128 | 220 | 570 | 661 | 440 | 666 |
| Teresina | 17 | 36.4 | 53 | 53 | 53 | 53 | 124 | 400 | 474 | 301 | 188 |
| Rio de Janeiro | 9 | 30.2 | 202 | 582 | 694 | 470 | 123 | 123 | 123 | 123 | 693 |
| Rio de Janeiro | 12 | 33.7 | 353 | 298 | 164 | 164 | 164 | 164 | 164 | 298 | 1014 |
| Rio de Janeiro | 15 | 34.8 | 202 | 123 | 123 | 123 | 123 | 470 | 694 | 582 | 693 |
| Rio de Janeiro | 17 | 33.6 | 56 | 56 | 56 | 56 | 98 | 459 | 584 | 400 | 236 |
| Natal | 9 | 28.5 | 125 | 460 | 692 | 592 | 219 | 125 | 125 | 125 | 691 |
| Natal | 12 | 31.2 | 170 | 170 | 170 | 225 | 248 | 225 | 170 | 170 | 1041 |
| Natal | 15 | 32.1 | 125 | 125 | 125 | 125 | 219 | 592 | 692 | 460 | 691 |
| Natal | 17 | 31.2 | 51 | 51 | 51 | 51 | 133 | 449 | 532 | 334 | 201 |
| Porto Alegre | 9 | 28.2 | 161 | 558 | 704 | 514 | 130 | 130 | 130 | 130 | 754 |
| Porto Alegre | 12 | 32.2 | 331 | 283 | 168 | 168 | 168 | 168 | 168 | 283 | 1050 |
| Porto Alegre | 15 | 33.4 | 161 | 130 | 130 | 130 | 130 | 514 | 704 | 558 | 754 |
| Porto Alegre | 17 | 32.1 | 70 | 70 | 70 | 70 | 184 | 571 | 664 | 409 | 324 |
| Porto Velho | 9 | 29.2 | 218 | 496 | 573 | 406 | 155 | 155 | 155 | 155 | 603 |
| Porto Velho | 12 | 33.8 | 315 | 283 | 207 | 207 | 207 | 207 | 207 | 283 | 933 |
| Porto Velho | 15 | 35.2 | 218 | 155 | 155 | 155 | 155 | 406 | 573 | 496 | 603 |
| Porto Velho | 17 | 33.7 | 76 | 67 | 67 | 67 | 67 | 224 | 299 | 237 | 162 |
| Boa Vista | 9 | 30.1 | 122 | 381 | 655 | 616 | 288 | 122 | 122 | 122 | 641 |
| Boa Vista | 12 | 34.0 | 168 | 168 | 168 | 309 | 368 | 309 | 168 | 168 | 983 |
| Boa Vista | 15 | 35.2 | 122 | 122 | 122 | 122 | 288 | 616 | 655 | 381 | 641 |
| Boa Vista | 17 | 33.9 | 48 | 48 | 48 | 48 | 131 | 394 | 454 | 276 | 167 |
| Florianópolis | 9 | 27.3 | 248 | 619 | 697 | 435 | 118 | 118 | 118 | 118 | 684 |
| Florianópolis | 12 | 30.2 | 423 | 345 | 157 | 157 | 157 | 157 | 157 | 345 | 992 |
| Florianópolis | 15 | 31.1 | 248 | 118 | 118 | 118 | 118 | 435 | 697 | 619 | 684 |
| Florianópolis | 17 | 30.1 | 56 | 56 | 56 | 56 | 84 | 468 | 611 | 429 | 245 |
| São Paulo | 9 | 26.9 | 214 | 606 | 715 | 477 | 123 | 123 | 123 | 123 | 711 |
| São Paulo | 12 | 30.3 | 373 | 313 | 166 | 166 | 166 | 166 | 166 | 313 | 1036 |
| São Paulo | 15 | 31.4 | 214 | 123 | 123 | 123 | 123 | 477 | 715 | 606 | 711 |
| São Paulo | 17 | 30.3 | 56 | 56 | 56 | 56 | 97 | 481 | 616 | 423 | 245 |
| Aracaju | 9 | 28.0 | 227 | 614 | 708 | 454 | 114 | 114 | 114 | 114 | 676 |
| Aracaju | 12 | 30.2 | 334 | 282 | 157 | 157 | 157 | 157 | 157 | 282 | 1021 |
| Aracaju | 15 | 30.9 | 227 | 114 | 114 | 114 | 114 | 454 | 708 | 614 | 676 |
| Aracaju | 17 | 30.2 | 71 | 44 | 44 | 44 | 44 | 396 | 568 | 433 | 189 |
| Palmas | 9 | 29.7 | 221 | 574 | 664 | 438 | 125 | 125 | 125 | 125 | 650 |
| Palmas | 12 | 34.7 | 325 | 280 | 171 | 171 | 171 | 171 | 171 | 280 | 992 |
| Palmas | 15 | 36.3 | 221 | 125 | 125 | 125 | 125 | 438 | 664 | 574 | 650 |
| Palmas | 17 | 34.6 | 69 | 50 | 50 | 50 | 50 | 329 | 465 | 358 | 174 |

## 6. Worked examples

In all of them the ceiling is 2.7 m. The calculation column is in W (people in BTU/h); the BTU/h column is converted and rounded as in 2.2 and 2.3. The total at each hour is shown to make the choice of design hour visible.

#### F1, small bedroom, São Paulo, window facing southeast

Inputs: area 12 m², people 2, devices 1, strong sun no; city São Paulo. Everything else keeps its default: one 1.5 m² common-glass window facing southeast without protection; south wall 0 m; other wall 3.5 m facing southeast; inner walls 7 m; light 9 cm ceramic block, medium colour; uninsulated tile roof over a precast slab; floor below; seated; bedroom; usual air renewal.

Totals by hour: 9 h: 6,954 · 12 h: 7,593 · 15 h: 7,200 · 17 h: 5,208. **Design hour: 12 h** (30.3 °C).

| Factor | Calculation at 12 h | BTU/h |
|---|---|---:|
| `windowSun` | 1.5 × 0.87 × 1 × 166 | 739 |
| `windowGlass` | 1.5 × 5.7 × max(0, 6.3) | 184 |
| `externalWalls` | 7.95 × 2.59 × max(0, 6.3 + 0.5 × 166 × 0.04) | 676 |
| `internalWalls` | 7 × 2.7 × 2.59 × max(0, 6.3 − 3) | 551 |
| `roof` | 12 × 1.79 × max(0, 6.3 + 0.75 × 1036 × 0.04) | 2,740 |
| `floor` | 12 × 2.95 × max(0, 6.3 − 3) | 399 |
| `people` | 2 × (215 + 185) BTU/h | 800 |
| `lighting` | 142.8 | 487 |
| `equipment` | 135 | 461 |
| `airRenewal` | 1.2 × 54 ÷ 3600 × (1000 × max(0, 6.3) + 2501 × max(0, 1.1)) | 556 |
| **Total** | | **7,593** |

Recommended size: **9,000 BTU/h**.

#### F2, office, Teresina, facing west

Inputs: area 20 m², people 3, devices 3, strong sun yes; city Teresina. Two 1.8 m² windows facing west with a curtain; other wall 9 m, split between west and northwest; inner walls 9 m; heavy 14 cm ceramic block, dark colour; exposed slab, clay-colour; on the ground; office.

Totals by hour: 9 h: 14,494 · 12 h: 21,332 · 15 h: 23,642 · 17 h: 17,196. **Design hour: 15 h** (38.2 °C).

| Factor | Calculation at 15 h | BTU/h |
|---|---|---:|
| `windowSun` | 1.8 × 0.87 × 0.43 × 661 + 1.8 × 0.87 × 0.43 × 661 | 3,038 |
| `windowGlass` | 3.6 × 5.7 × max(0, 14.2) | 994 |
| `externalWalls` | 20.7 ÷ 2 × 1.98 × max(0, 14.2 + 0.7 × 661 × 0.04) + 20.7 ÷ 2 × 1.98 × max(0, 14.2 + 0.7 × 440 × 0.04) | 4,141 |
| `internalWalls` | 9 × 2.7 × 1.98 × max(0, 14.2 − 3) | 1,839 |
| `roof` | 20 × 3.73 × max(0, 14.2 + 0.75 × 666 × 0.04) | 8,700 |
| `floor` | 0 (on the ground) | 0 |
| `people` | 3 × (215 + 185) BTU/h | 1,200 |
| `lighting` | 210 | 717 |
| `equipment` | 405 | 1,382 |
| `airRenewal` | 1.2 × 81 ÷ 3600 × (1000 × max(0, 14.2) + 2501 × max(0, 1.4)) | 1,631 |
| **Total** | | **23,642** |

Recommended size: **24,000 BTU/h**.

#### F3, living room, Porto Alegre, facing north, apartment

Inputs: area 24 m², people 4, devices 2, strong sun no; city Porto Alegre. One 3 m² window facing north with an external shutter; south wall 4 m; other wall 6 m facing north; inner walls 8 m; light walls, light colour; another floor above and below.

Totals by hour: 9 h: 8,467 · 12 h: 13,457 · 15 h: 14,017 · 17 h: 12,330. **Design hour: 15 h** (33.4 °C).

| Factor | Calculation at 15 h | BTU/h |
|---|---|---:|
| `windowSun` | 3 × 0.87 × 0.29 × 161 | 416 |
| `windowGlass` | 3 × 5.7 × max(0, 9.4) | 548 |
| `externalWalls` | 10.8 × 2.59 × max(0, 9.4 + 0.3 × 130 × 0.04) + 13.2 × 2.59 × max(0, 9.4 + 0.3 × 161 × 0.04) | 2,368 |
| `internalWalls` | 8 × 2.7 × 2.59 × max(0, 9.4 − 3) | 1,222 |
| `roof` | 24 × 2.95 × max(0, 9.4 − 3) | 1,546 |
| `floor` | 24 × 2.95 × max(0, 9.4 − 3) | 1,546 |
| `people` | 4 × (215 + 185) BTU/h | 1,600 |
| `lighting` | 285.6 | 975 |
| `equipment` | 270 | 921 |
| `airRenewal` | 1.2 × 108 ÷ 3600 × (1000 × max(0, 9.4) + 2501 × max(0, 5.6)) | 2,875 |
| **Total** | | **14,017** |

Recommended size: **18,000 BTU/h**.

#### F4, study, Curitiba, facing east

Inputs: area 9 m², people 1, devices 2, strong sun no; city Curitiba. One 1.2 m² window facing east without protection; other wall 3 m facing east; inner walls 6 m; insulated roof; on the ground; office.

Totals by hour: 9 h: 6,480 · 12 h: 5,081 · 15 h: 4,792 · 17 h: 3,428. **Design hour: 9 h** (24.8 °C).

| Factor | Calculation at 9 h | BTU/h |
|---|---|---:|
| `windowSun` | 1.2 × 0.87 × 1 × 733 | 2,611 |
| `windowGlass` | 1.2 × 5.7 × max(0, 0.8) | 19 |
| `externalWalls` | 6.9 × 2.59 × max(0, 0.8 + 0.5 × 733 × 0.04) | 943 |
| `internalWalls` | 6 × 2.7 × 2.59 × max(0, 0.8 − 3) | 0 |
| `roof` | 9 × 1.52 × max(0, 0.8 + 0.75 × 721 × 0.04) | 1,047 |
| `floor` | 0 (on the ground) | 0 |
| `people` | 1 × (215 + 185) BTU/h | 400 |
| `lighting` | 94.5 | 322 |
| `equipment` | 270 | 921 |
| `airRenewal` | 1.2 × 27 ÷ 3600 × (1000 × max(0, 0.8) + 2501 × max(0, 2.5)) | 217 |
| **Total** | | **6,480** |

Recommended size: **9,000 BTU/h**.

## 7. What this method leaves out

- Thermal mass (heat stored and released later), for walls, slabs and furniture.
- Shade from neighbours, eaves, balconies or trees, beyond choosing "south or shaded" for a wall and a window protection.
- Sun in other months. The design month is the hottest one, when a north-facing window gets little sun; in autumn and winter it gets much more, on cooler days [A].
- Cities not listed in [CLIMATE.md](CLIMATE.md), and places whose climate differs from their nearest listed city (for example highlands).
- Heat through the ground, kitchen appliances' steam, doors left open (beyond `airRenewal`), and longwave exchange with the sky.
- The results are not checked against a full hour-by-hour simulation or an engineer's calculation [A].

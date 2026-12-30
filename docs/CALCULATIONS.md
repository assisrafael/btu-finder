# Calculation rules: capacity, running cost and electrical guidance

**Every result is an estimate. It does not replace a thermal load calculation or a design signed by a qualified professional.**

Scope: one room in a home or small office in Brazil, cooled by one single-split unit. Capacities are in BTU/h, areas in m², lengths in m.
Also covered: monthly electricity use and cost (section 5) and electrical guidance (section 6).
Not covered: the full thermal load, multi-split, commercial or industrial buildings, equipment prices.

## 1. Sources and marks

Every figure carries one of these marks. A mark on a table's heading or column covers every figure in it.

| Mark | Source (read on 2026-12-30) |
|---|---|
| [MID] | Midea Brasil, [Calculadora de BTU](https://www.midea.com.br/calculadora-de-btu) |
| [WAC] | WebArCondicionado, [Calculadora de BTUs](https://webarcondicionado.com.br/calculo-de-btu) |
| [UFP] | Universidade Federal de Pelotas, [Planilha de carga térmica](https://wp.ufpel.edu.br/proben/planilha-de-carga-termica/) ([spreadsheet](https://docs.google.com/spreadsheets/d/1xJ4dStYswu2sdtnZldPMfwOBr52h6lTuWTHRaV5Ua9E/copy)); it states that it follows ABNT NBR 16401 and NBR 15220-3 |
| [INA] | Inácio and Erthal, [Vértices v.19 n.3, 2017](https://editoraessentia.iff.edu.br/index.php/vertices/article/download/9261/9036/29311), describing the form of ABNT NBR 5858:1983 |
| [IFP] | IFPI undergraduate thesis, 2023, [section 2.8 on ABNT NBR 5858](https://bia.ifpi.edu.br/jspui/bitstream/123456789/2125/1/2023_tcc_drssousa.pdf) |
| [UFE] | UFERSA undergraduate thesis, [equipment table](https://repositorio.ufersa.edu.br/server/api/core/bitstreams/e913ea87-c069-410e-b34b-19539dfbb895/content) |
| [INM] | Inmetro, [Brazilian labelling programme table of air conditioners, 2025](https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/condicionadores-de-ar/condicionadores-de-ar-2025.pdf/@@download/file) |
| [FLU] | Flurxo, [Etiqueta do ar-condicionado: IDRS e as 2.080 horas por ano](https://flurxo.com/etiqueta-do-ar-condicionado-e-idrs/), reporting the note on the [INM] table |
| [ANE] | Leouve, [Tarifas de energia elétrica sobem 9,3% no Brasil em 2026](https://leouve.com.br/geral/tarifas-de-energia-eletrica-sobem-93-no-brasil-em-2026/), reporting ANEEL's figures (ANEEL's own publication was not read) |
| [EL2] | Elgin, [installation manual, Eco Inverter II high wall](https://cdn2.centralar.com.br/centralar/mds/manuais/elgin/HW%20-%20R32/3433%20a%203441%20HW%20com%20WiFi/INSTALA%C3%87%C3%83O%20ECO%20INVERTER%20II.pdf), p. 28 |
| [EL3] | Elgin, [installation manual, Eco Inverter III high wall](https://www.leverosintegra.com.br/download/manuais/Elgin/manual-instalacao-hw-inverter-eco-iii-wifi-elgin-hj.pdf), pp. 29–30 |
| [ELC] | Elgin, [installation manual, Inverter Care high wall](https://gazin-marketplace.s3.amazonaws.com/midias/manuais/ar-condicionado-split-high-wall-care-12000-btus-inverter-elgin-frio-102212362640.pdf), p. 28 |
| [ELP] | Elgin, [installation manual, Inverter cassette and floor/ceiling](https://www.leverosintegra.com.br/download/manuais/elgin/Manual-de-Instalacao-Elgin-Cassete-Inverter.pdf), p. 26 |
| [CON] | Consul, [manual, split high wall, 9,000 to 22,000 BTU/h](https://cdn2.centralar.com.br/centralar/mds/manuais/consul/split/2155/ar-condicionado-split-hw-onoff-consul-22000-btus-frio-220v-monofasico-cbn22cbbna-2155-manual.pdf) |
| [GRE] | Gree, [manual, on/off floor/ceiling](https://cdn2.centralar.com.br/centralar/mds/manuais/gree/piso-teto/2565/ar-condicionado-split-piso-teto-onoff-gree-56000-btus-frio-380v-trifasico-gu60zda-db-2565-manual.pdf), p. 38 |
| [PRY] | Prysmian, [Guia de dimensionamento, baixa tensão](https://br.prysmian.com/sites/default/files/atoms/files/Guia_de_Dimensionamento-Baixa_Tensao_Rev9.pdf), table 2, quoting ABNT NBR 5410:2004, 6.2.6 |
| [A] | Author's figure or choice: no public source was used. Treat it as a judgement to be reviewed. |

The paid ABNT standards themselves were not read. NBR 5858 has since been cancelled; it is cited only through [INA] and [IFP], for two measuring conventions. Factors attributed to NBR 16401 are cited as [UFP] publishes them.

Numbers inside the worked examples are either illustrative inputs [A] or the result of applying the rules above them.

## 2. Common rules

### 2.1 Factor rows and rounding [A]

1. Each level produces a list of factors, each with an identifier and a whole number of BTU/h. A factor that does not apply is 0.
2. Each factor is computed without intermediate rounding, then rounded half up to a whole BTU/h.
3. The total is the sum of the rounded factors, so the rows always add up to it. All factors are additive; none is negative.
4. A factor's share, for its bar, is factor ÷ total.

### 2.2 Size to buy

Recommended size = the smallest size in the list that is **greater than or equal to** the total [A]. A total exactly equal to a size takes that size; 1 BTU/h more takes the next one [A]. No safety margin is added [A].

Sizes, in BTU/h: **9,000 · 12,000 · 18,000 · 22,000 · 24,000 · 30,000 · 36,000 · 48,000 · 55,000 · 60,000**

They are the nominal cooling capacities with at least 25 listed models [A] in [INM]. Rarer capacities in that table (for example 7,000 or 56,000) are left out [A]. Not every size exists in every maker's range or installation type.

**Above 60,000 BTU/h** [A]: no size is recommended. Show the total and say that it is above the largest single unit this app covers, and that the room needs a design by a qualified professional. Do not suggest a number of units.

### 2.3 Missing or impossible answers [A]

A required answer that is missing, not a number, outside its allowed range, or fractional where a whole number is asked, is refused: no result is produced. Answers with a default use it only when left untouched.

## 3. Quick level

### 3.1 Questions

| Identifier | Question | Unit | Allowed [A] | Default [A] |
|---|---|---|---|---|
| `area` | Floor area of the room | m² | 2 to 200, up to one decimal | none, required |
| `people` | People usually in the room | count | whole, 1 to 30 | 2 |
| `devices` | Electronic devices in frequent use (TV, computer, video game) | count | whole, 0 to 20 | 1 |
| `strongSun` | Does strong sun reach the room, typically in the afternoon? | yes/no | yes, no | no |

### 3.2 Formula

total = `area` + `sun` + `people` + `devices`

| Factor | BTU/h | Source |
|---|---|---|
| `area` | area × 600 | [MID] [WAC] |
| `sun` | area × 200 if strong sun (600 becomes 800 per m²), else 0 | [MID] [WAC] |
| `people` | (people − 1) × 600: the first person is included in the area figure | [WAC]; [MID] says "each additional person" |
| `devices` | devices × 600 | [MID] [WAC] |

### 3.3 Worked examples

#### Q1, just below a size

Inputs: area 16.9 m², people 2, devices 2, strong sun no.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `area` | 16.9 × 600 | 10,140 |
| `sun` | no strong sun | 0 |
| `people` | (2 − 1) × 600 | 600 |
| `devices` | 2 × 600 | 1,200 |
| **Total** | | **11,940** |

Recommended size: **12,000 BTU/h**.

#### Q2, exactly at a size

Inputs: area 17 m², people 2, devices 2, strong sun no.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `area` | 17 × 600 | 10,200 |
| `sun` | no strong sun | 0 |
| `people` | (2 − 1) × 600 | 600 |
| `devices` | 2 × 600 | 1,200 |
| **Total** | | **12,000** |

Recommended size: **12,000 BTU/h**.

#### Q3, just above a size

Inputs: area 17.1 m², people 2, devices 2, strong sun no.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `area` | 17.1 × 600 | 10,260 |
| `sun` | no strong sun | 0 |
| `people` | (2 − 1) × 600 | 600 |
| `devices` | 2 × 600 | 1,200 |
| **Total** | | **12,060** |

Recommended size: **18,000 BTU/h**.

#### Q4, strong sun

Inputs: area 20 m², people 3, devices 2, strong sun yes.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `area` | 20 × 600 | 12,000 |
| `sun` | 20 × 200 | 4,000 |
| `people` | (3 − 1) × 600 | 1,200 |
| `devices` | 2 × 600 | 1,200 |
| **Total** | | **18,400** |

Recommended size: **22,000 BTU/h**.

#### Q5, above the largest size

Inputs: area 80 m², people 10, devices 5, strong sun yes.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `area` | 80 × 600 | 48,000 |
| `sun` | 80 × 200 | 16,000 |
| `people` | (10 − 1) × 600 | 5,400 |
| `devices` | 5 × 600 | 3,000 |
| **Total** | | **72,400** |

Recommended size: **none: above the largest size**.

## 4. Detailed level

Starts from the four quick answers and adds facts about windows, walls, roof, floor, activity, lamps, equipment and climate. It is a separate method [UFP], not the quick total plus corrections, so it can come out **higher or lower** than the quick result.

### 4.1 Quick answers reused

| Quick answer | Use at the detailed level |
|---|---|
| `area` | roof, floor, lighting, and the default wall lengths |
| `people` | people factor (here every person counts) [UFP] |
| `devices` | default equipment power: devices × 135 W. The 135 W is [UFE]'s figure for one computer; applying it to every device is [A] |
| `strongSun` | default window orientation: yes → west, no → southeast [A] |

### 4.2 Extra questions

Defaults and ranges are [A]. √area means the square root of the area, rounded to one decimal.

| Identifier | Question | Unit | Allowed | Default |
|---|---|---|---|---|
| `ceilingHeight` | Ceiling height | m | 2.0 to 6.0 | 2.7 |
| `windows` | Up to 4 windows, each with the three answers below | | 0 to 4 | one window |
| — `area` | Window area (width × height) | m² | 0.1 to 50 | 1.5 |
| — `orientation` | Direction it faces | | N, NE, E, SE, S, SW, W, NW | from `strongSun` |
| — `protection` | Sun protection | | none; internal (curtain, blind); external (shutter, awning, louvre) | none |
| `glass` | Window material | | common glass, glass block | common glass |
| `southWall` | Length of outside walls facing south or always shaded | m | 0 to 100 | 0 |
| `otherWall` | Length of other outside walls | m | 0 to 100 | √area |
| `innerWall` | Length of walls shared with rooms that are not air conditioned | m | 0 to 100 | 2 × √area |
| `wallType` | Outside wall construction | | light (under 15 cm thick), heavy (15 cm or more) | light |
| `roof` | What is above the room | | see 4.3 | uninsulated roof |
| `floorType` | What is below the room | | another floor, the ground | another floor |
| `activity` | What people mostly do | | seated, moderate work, light work standing | seated |
| `roomUse` | Use of the room | | bedroom or living room, office | bedroom or living room |
| `lampPower` | Total lamp power, if known | W | 0 to 5,000 | from `roomUse` |
| `equipmentPower` | Total equipment power, if known | W | 0 to 20,000 | devices × 135 |
| `climate` | Local climate | | see 4.4 | hot |

The light/heavy limit of 15 cm is from [INA]; counting exactly 15 cm as heavy is [A].

### 4.3 Factors

The spreadsheet [UFP] works in kcal/h and watts and converts with:

- BTU/h = kcal/h × 3.9683 [UFP]
- kcal/h = W ÷ 1.163 [UFP], so BTU/h = W ÷ 1.163 × 3.9683

**`windowSun`** [UFP]: for each orientation add up (window area × value below); take **only the largest orientation**, then × 3.9683. kcal/h per m²:

| Orientation | None | Internal | External |
|---|---:|---:|---:|
| North | 240 | 115 | 70 |
| Northeast | 240 | 95 | 70 |
| East | 270 | 130 | 85 |
| Southeast | 200 | 85 | 70 |
| South | 0 | 0 | 0 |
| Southwest | 400 | 160 | 115 |
| West | 500 | 220 | 150 |
| Northwest | 350 | 150 | 95 |

**`windowGlass`** [UFP]: total window area × 50 (common glass) or × 25 (glass block), × 3.9683.

**`externalWalls`** [UFP]: (south area × south value + other area × other value) × 3.9683, with kcal/h per m²:

| Wall | Light | Heavy |
|---|---:|---:|
| South or shaded | 13 | 10 |
| Other | 20 | 12 |

Wall area = length × ceiling height, minus its windows; doors stay part of the wall [IFP]. South-facing windows come out of the south wall and all others out of the other wall; a result below zero counts as 0 [A].

**`internalWalls`** [UFP]: inner wall length × ceiling height × 13 × 3.9683. The value is 13 for light and heavy walls.

**`roof`** [UFP]: area × value × 3.9683.

| Above the room | kcal/h per m² |
|---|---:|
| Exposed concrete slab, no insulation | 75 |
| Concrete slab with 2.5 cm insulation | 30 |
| Another floor | 13 |
| Roof with insulation | 18 |
| Roof without insulation | 50 |

**`floor`**: another floor below: area × 13 × 3.9683 [UFP]. On the ground: 0 [IFP].

**`people`** [UFP]: people × watts, converted as above. Seated 115 W; moderate work 140 W; light work standing 160 W.

**`lighting`** [UFP]: lamp power, converted as above. If not given: area × 11.9 W/m² (bedroom) or × 10.5 W/m² (office). Using the bedroom figure for living rooms is [A].

**`equipment`** [UFP]: equipment power, converted as above. Default power as in 4.1.

### 4.4 Climate

**`climate`** = (sum of the rounded factors above) × extra share [UFP]. The share is the spreadsheet's geographic factor minus 1.

| Choice shown | Bioclimatic zones of NBR 15220-3 | Factor [UFP] | Extra share |
|---|---|---:|---:|
| Mild (cold or mixed) | 1, 2, 3 | 1.00 | 0 % |
| Slightly hot | 4 | 1.05 | 5 % |
| Hot | 5 | 1.10 | 10 % |
| Very hot | 6 | 1.15 | 15 % |

The short names are [A]. The default, hot, is [A]. Finding the zone from a city is not covered here.

total = `windowSun` + `windowGlass` + `externalWalls` + `internalWalls` + `roof` + `floor` + `people` + `lighting` + `equipment` + `climate`

### 4.5 What this level leaves out

- Outdoor air entering the room: [UFP] asks for an air flow calculated by a qualified professional, so it is taken as zero [A].
- Doors or openings kept open, roof colour, outside shading by neighbours (beyond choosing "south or shaded" for a wall).
- The factors are fixed values from the spreadsheet; they do not change with the indoor temperature chosen [A].

### 4.6 Worked examples

Anything not listed under an example's inputs keeps its default. In all of them: ceiling 2.7 m, common glass, light walls.

In these tables the calculation column shows each factor's terms before unit conversion: kcal/h terms for windows, walls, roof and floor, and watts for people, lighting and equipment. The BTU/h column is the result after converting as in 4.3 and rounding as in 2.1. The `climate` row is already in BTU/h.

#### D1, all defaults

**Starts from quick answers:** area 12 m², people 2, devices 1, strong sun no.

Detailed inputs: none changed: one 1.5 m² window facing southeast without protection; south wall 0 m, other wall 3.5 m, inner walls 7 m; uninsulated roof; floor below; seated; bedroom; climate hot.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | 1.5 × 200 | 1,190 |
| `windowGlass` | 1.5 × 50 | 298 |
| `externalWalls` | south: (0 × 2.7 − 0) × 13; other: (3.5 × 2.7 − 1.5) × 20 | 631 |
| `internalWalls` | 7.0 × 2.7 × 13 | 975 |
| `roof` | 12 × 50 | 2,381 |
| `floor` | 12 × 13 | 619 |
| `people` | 2 × 115 W | 785 |
| `lighting` | 142.8 W (12 × 11.9) | 487 |
| `equipment` | 135 W (1 × 135) | 461 |
| `climate` | 7,827 × 10 % | 783 |
| **Total** | | **8,610** |

Recommended size: **9,000 BTU/h**.

#### D2, just below a size

**Starts from quick answers:** area 14 m², people 2, devices 1, strong sun yes.

Detailed inputs: one 1.5 m² window facing west with a curtain; other wall 3.7 m; inner walls 7.4 m; lamps 150 W; equipment 807 W.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | 1.5 × 220 | 1,310 |
| `windowGlass` | 1.5 × 50 | 298 |
| `externalWalls` | south: (0 × 2.7 − 0) × 13; other: (3.7 × 2.7 − 1.5) × 20 | 674 |
| `internalWalls` | 7.4 × 2.7 × 13 | 1,031 |
| `roof` | 14 × 50 | 2,778 |
| `floor` | 14 × 13 | 722 |
| `people` | 2 × 115 W | 785 |
| `lighting` | 150 W | 512 |
| `equipment` | 807 W | 2,754 |
| `climate` | 10,864 × 10 % | 1,086 |
| **Total** | | **11,950** |

Recommended size: **12,000 BTU/h**.

#### D3, exactly at a size

**Starts from quick answers:** area 15 m², people 2, devices 1, strong sun yes.

Detailed inputs: one 1.5 m² window facing west with a curtain; other wall 3.7 m; inner walls 7.4 m; lamps 150 W; equipment 747 W.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | 1.5 × 220 | 1,310 |
| `windowGlass` | 1.5 × 50 | 298 |
| `externalWalls` | south: (0 × 2.7 − 0) × 13; other: (3.7 × 2.7 − 1.5) × 20 | 674 |
| `internalWalls` | 7.4 × 2.7 × 13 | 1,031 |
| `roof` | 15 × 50 | 2,976 |
| `floor` | 15 × 13 | 774 |
| `people` | 2 × 115 W | 785 |
| `lighting` | 150 W | 512 |
| `equipment` | 747 W | 2,549 |
| `climate` | 10,909 × 10 % | 1,091 |
| **Total** | | **12,000** |

Recommended size: **12,000 BTU/h**.

#### D4, just above a size

**Starts from quick answers:** area 14 m², people 2, devices 1, strong sun yes.

Detailed inputs: one 1.5 m² window facing west with a curtain; other wall 3.7 m; inner walls 7.4 m; lamps 150 W; equipment 821 W.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | 1.5 × 220 | 1,310 |
| `windowGlass` | 1.5 × 50 | 298 |
| `externalWalls` | south: (0 × 2.7 − 0) × 13; other: (3.7 × 2.7 − 1.5) × 20 | 674 |
| `internalWalls` | 7.4 × 2.7 × 13 | 1,031 |
| `roof` | 14 × 50 | 2,778 |
| `floor` | 14 × 13 | 722 |
| `people` | 2 × 115 W | 785 |
| `lighting` | 150 W | 512 |
| `equipment` | 821 W | 2,801 |
| `climate` | 10,911 × 10 % | 1,091 |
| **Total** | | **12,002** |

Recommended size: **18,000 BTU/h**.

#### D5, windows on two sides, apartment

**Starts from quick answers:** area 25 m², people 4, devices 3, strong sun yes.

Detailed inputs: windows 3 m² west with external shutter and 2 m² north without protection; south wall 5 m; other wall 5 m; inner walls 5 m; another floor above and below; climate very hot.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | largest of: west 450; north 480 kcal/h | 1,905 |
| `windowGlass` | 5 × 50 | 992 |
| `externalWalls` | south: (5 × 2.7 − 0) × 13; other: (5 × 2.7 − 5) × 20 | 1,371 |
| `internalWalls` | 5 × 2.7 × 13 | 696 |
| `roof` | 25 × 13 | 1,290 |
| `floor` | 25 × 13 | 1,290 |
| `people` | 4 × 115 W | 1,570 |
| `lighting` | 297.5 W (25 × 11.9) | 1,015 |
| `equipment` | 405 W (3 × 135) | 1,382 |
| `climate` | 11,511 × 15 % | 1,727 |
| **Total** | | **13,238** |

Recommended size: **18,000 BTU/h**.

#### D6, above the largest size

**Starts from quick answers:** area 90 m², people 20, devices 15, strong sun yes.

Detailed inputs: windows 12 m² west and 8 m² northwest without protection; other wall 20 m; inner walls 10 m; exposed concrete slab; on the ground; light work standing; office; climate very hot.

| Factor | Calculation | BTU/h |
|---|---|---:|
| `windowSun` | largest of: west 6000; northwest 2800 kcal/h | 23,810 |
| `windowGlass` | 20 × 50 | 3,968 |
| `externalWalls` | south: (0 × 2.7 − 0) × 13; other: (20 × 2.7 − 20) × 20 | 2,698 |
| `internalWalls` | 10 × 2.7 × 13 | 1,393 |
| `roof` | 90 × 75 | 26,786 |
| `floor` | 90 × 0 | 0 |
| `people` | 20 × 160 W | 10,919 |
| `lighting` | 945.0 W (90 × 10.5) | 3,224 |
| `equipment` | 2025 W (15 × 135) | 6,910 |
| `climate` | 79,708 × 15 % | 11,956 |
| **Total** | | **91,664** |

Recommended size: **none: above the largest size**.

## 5. Running cost

Estimates the monthly electricity use and cost of a unit of the **recommended size** (2.2), for an inverter unit and a conventional (fixed-speed) unit side by side. It applies to the result of either level. When no size is recommended (above 60,000 BTU/h), no use or cost is shown [A].

It is a rough comparison, not a bill forecast. Real use changes with the weather, the temperature set, the room's insulation, installation and maintenance.

### 5.1 Inputs

Defaults and ranges are [A]. Missing or impossible values are refused as in 2.3.

| Identifier | Question | Unit | Allowed | Default |
|---|---|---|---|---|
| `hoursPerDay` | Hours of use on a day it is used | h | whole, 1 to 24 | 8 |
| `daysPerMonth` | Days of use in a month | days | whole, 1 to 31 | 30 |
| `price` | Electricity price, with taxes | R$/kWh | 0.01 to 10.00, up to two decimals | 1.00 |

**About the default price (dated 2026-12-30).** ANEEL's average residential tariff for 2026 is reported as R$ 0.849 per kWh [ANE]. The default of R$ 1.00 is the author's rounded allowance for taxes and tariff flags on top of it [A]; it is not an official figure. Prices differ widely between distributors, so the app asks the person to type the price on their bill.

### 5.2 Assumed efficiencies

Efficiency is the Inmetro seasonal cooling index, IDRS, in Wh of cooling per Wh of electricity.

| Unit type | Assumed IDRS | Where it comes from |
|---|---:|---|
| Inverter | 5.8 | median of the variable-speed split models in [INM] (5.81) [A] |
| Conventional | 3.3 | median of the fixed-speed split models in [INM] [A]; only 16 models, so it is much less certain |

The medians are the author's calculation over 1,473 split-model rows read from the table by script (1,457 variable speed, 16 fixed speed; 25 rows could not be read). One value is used for every size [A].

**Load factor: 0.40.** A unit does not run at full capacity all the time. The annual kWh printed in [INM] is based on 2,080 hours of use a year [FLU], and across its rows it equals about 826 hours at full capacity (median of annual kWh × IDRS ÷ capacity in kW). 826 ÷ 2,080 = 0.397, rounded to 0.40 [A]. The same factor is used for both types [A].

### 5.3 Formulas

For each unit type:

- capacity in watts = size ÷ 3.4121 (3.4121 = 3.9683 ÷ 1.163, the conversions of 4.3)
- monthly use (kWh) = capacity in watts ÷ IDRS × 0.40 × `hoursPerDay` × `daysPerMonth` ÷ 1,000
- monthly cost (R$) = monthly use × `price`

Nothing is rounded on the way. The use is shown rounded half up to a whole kWh; the cost is worked from the unrounded use and rounded half up to cents [A]. So cost can differ slightly from the shown kWh × price.

### 5.4 Worked examples

#### C1, defaults

12,000 BTU/h, 8 h a day, 30 days, R$ 1.00.

| Type | Calculation | Use | Cost |
|---|---|---:|---:|
| Inverter | 12,000 ÷ 3.4121 ÷ 5.8 × 0.40 × 8 × 30 ÷ 1,000 | 58 kWh | R$ 58.21 |
| Conventional | 12,000 ÷ 3.4121 ÷ 3.3 × 0.40 × 8 × 30 ÷ 1,000 | 102 kWh | R$ 102.31 |

#### C2, typed values

22,000 BTU/h, 6 h a day, 20 days, R$ 0.95.

| Type | Calculation | Use | Cost |
|---|---|---:|---:|
| Inverter | 22,000 ÷ 3.4121 ÷ 5.8 × 0.40 × 6 × 20 ÷ 1,000 | 53 kWh | R$ 50.69 |
| Conventional | 22,000 ÷ 3.4121 ÷ 3.3 × 0.40 × 6 × 20 ÷ 1,000 | 94 kWh | R$ 89.09 |

#### C3, large unit, long hours

60,000 BTU/h, 10 h a day, 22 days, R$ 1.20.

| Type | Calculation | Use | Cost |
|---|---|---:|---:|
| Inverter | 60,000 ÷ 3.4121 ÷ 5.8 × 0.40 × 10 × 22 ÷ 1,000 | 267 kWh | R$ 320.16 |
| Conventional | 60,000 ÷ 3.4121 ÷ 3.3 × 0.40 × 10 × 22 ÷ 1,000 | 469 kWh | R$ 562.70 |

## 6. Electrical guidance

Suggests a circuit breaker and a copper wire cross-section for the recommended size at a chosen voltage.

**Warning, always visible with the figures:** "Typical values only. Confirm voltage, breaker and wire with a qualified electrician and in the installation manual of the unit you buy. They depend on the model, the distance to the electrical panel and how the wiring is run."

### 6.1 Voltage choices [A]

| Choice | Meaning |
|---|---|
| 127 V | single phase |
| 220 V (default) | single or two phase; which one depends on the local grid |
| 380 V | three phase |

A size existing in this table does not mean a unit is sold at that voltage. Some larger units are three-phase at 220 V; no figures are given for those.

### 6.2 Rule [A]

1. Use only manufacturers' figures for cooling-only units where the manual separates them.
2. First, raise every printed wire below **2.5 mm²** to 2.5 mm², the minimum for power circuits with copper conductors in fixed installations [PRY]. The 1.5 mm² that some manuals list is for their short flexible cable near the unit, not for the circuit from the panel [A].
3. Then, where manuals differ, take the thickest wire after rule 2 and, among manuals with that wire, the largest breaker. The breaker and wire come from the same column.
4. Each unit has its own circuit and breaker [CON].
5. A size and voltage with no sourced figure shows **no number**. The app says: "No reliable figure for this size at this voltage. Ask an electrician and check the maker's manual." [A]
6. When no size is recommended (above 60,000 BTU/h), no electrical guidance is shown.
7. The figures are not scaled, interpolated or borrowed from a neighbouring size or another voltage.

The figures assume a short run. Elgin states its cable sizes for up to 10 m [EL2] [EL3] [ELP]; Consul's 2.5 mm² and 4.0 mm² figures are for up to 40 m [CON]. A long run may need thicker wire, which the app says in the warning above.

### 6.3 Suggestions

Breaker in amperes (A), wire in mm². "Not available" means no sourced figure was found.

| Size (BTU/h) | 127 V | 220 V | 380 V | Source of the figure |
|---:|---|---|---|---|
| 9,000 | not available | 10 A, 2.5 mm² | not available | [EL2] [EL3] [ELC] [CON]; minimum wire [PRY] |
| 12,000 | 16 A, 2.5 mm² | 13 A, 2.5 mm² | not available | 127 V [ELC]; 220 V [EL2]; wire [PRY] |
| 18,000 | not available | 20 A, 2.5 mm² | not available | [EL2] |
| 22,000 | not available | 20 A, 4.0 mm² | not available | [CON] |
| 24,000 | not available | 20 A, 2.5 mm² | not available | [EL2] |
| 30,000 | not available | 25 A, 4.0 mm² | not available | [EL2] |
| 36,000 | not available | 25 A, 4.0 mm² | not available | [GRE] (a unit listed as 36, rated 37,000 BTU/h) |
| 48,000 | not available | 25 A, 6.0 mm² | not available | [ELP] |
| 55,000 | not available | not available | not available | none found |
| 60,000 | not available | 32 A, 6.0 mm² | not available | [ELP] |

22,000 has a thicker wire than 24,000 because the two come from different makers' tables.

**Listed as not available**

- 127 V: every size except 12,000.
- 220 V: 55,000.
- 380 V: every size. A Komeco 55,000 manual gives the current but no breaker or wire, and a Gree figure found is for 56,000, which is not in the size list.

### 6.4 How much makers differ

Cooling-only units at 220 V, as printed (breaker, wire). This is why the figures above are typical values and not a specification.

| Size | [EL2] | [EL3] | [ELC] | [CON] | Other |
|---:|---|---|---|---|---|
| 9,000 | 10 A, 1.5 | 10 A, 1.5 | 10 A, 1.5 | 10 A, 2.5 | |
| 12,000 | 10/13 A, 1.5 | 10 A, 1.5 | 10 A, 1.5 | 10 A, 2.5 | |
| 18,000 | 20 A, 2.5 | 16 A, 2.5 | 13 A, 1.5 | 15 A, 2.5 | |
| 22,000 | | | | 20 A, 4.0 | |
| 24,000 | 20 A, 2.5 | 16 A, 2.5 | 16 A, 2.5 | | |
| 30,000 | 25 A, 4.0 | 20 A, 2.5 | | | |
| 36,000 | | | | | [ELP] 20 A, 4.0; [GRE] 25 A, 4.0 |

[EL2] prints "10/13" for 12,000 and says to check the product label; 13 is used.

### 6.5 Worked examples

| Example | Size | Voltage | Shown |
|---|---:|---|---|
| E1 | 9,000 | 220 V | 10 A, 2.5 mm² (the Elgin manuals list 1.5, raised by rule 2; [CON] lists 2.5) |
| E2 | 12,000 | 127 V | 16 A, 2.5 mm² |
| E3 | 30,000 | 220 V | 25 A, 4.0 mm² ([EL2] chosen over [EL3] by rule 3) |
| E4 | 9,000 | 127 V | not available |
| E5 | 55,000 | 220 V | not available |
| E6 | 48,000 | 380 V | not available |
| E7 | none (total above 60,000) | any | no electrical guidance |

Every example that shows the card also shows the warning.

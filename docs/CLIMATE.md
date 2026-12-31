# Climate data

The climate of each city used by the full thermal load ([THERMAL_LOAD.md](THERMAL_LOAD.md)). The values are in `src/calc/climate.ts`, ship with the app and work offline.

## Source

| | |
|---|---|
| Site | [Climate.OneBuilding.Org, Brazil](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/index.html) |
| Files | TMYx 2009–2023: the `.stat` file inside each station's zip (table below) |
| Design conditions in them | "2025 ASHRAE Handbook -- Fundamentals - Chapter 14 Climatic Design Information" |
| Date of the data | 2025 Handbook edition; each station's period of record for the weather files is in the table below |
| Read on | 2026-12-31 |
| Requested citation | Lawrie, Linda K, Drury B Crawley. 2026. Development of Global Typical Meteorological Years (TMYx). <https://climate.onebuilding.org> (paper in progress). |

## Terms of use

**No licence that allows reuse was found.** The site's home page reads "Copyright © 2014-2026 Climate.OneBuilding. All Rights Reserved." and asks for the citation above. No licence or terms of use page was found on its home, about, FAQ, sources, news, products or contact pages (read on 2026-12-31). The design conditions themselves are attributed by the files to the ASHRAE Handbook, a paid publication whose terms were not read.

The app keeps a few numbers per city, with this attribution. Whether that is enough to publish them has not been checked with either owner.

## What is taken

For each city, from its `.stat` file:

| Value in the app | In the file |
|---|---|
| Latitude, air pressure | Location (degrees and minutes, kept to four decimals); "Standard Pressure at Elevation" |
| Design month | "HottestMonth" of the cooling design conditions |
| Daily temperature range | range of the hottest month, same line |
| Dry-bulb and wet-bulb temperature | 1 % "Cooling DB/MCWB", same line |
| `taub`, `taud` | "Monthly Optical Sky Depth", design month |

Temperature and sun at each hour and the humidity of the air are computed from these, as in [THERMAL_LOAD.md](THERMAL_LOAD.md) sections 4.5 and 5.

## Which cities

- Every state capital and the Federal District, with the stations of THERMAL_LOAD.md section 5.1.
- Other large cities that have a station of their own name with ASHRAE design conditions. The choice of which cities count as large is the author's.
- The airport or air base station is used where it has ASHRAE design conditions.
- Left out because their file has no ASHRAE design conditions (only figures computed from the weather file): Araguaína, Campos dos Goytacazes, Cascavel, Caxias do Sul, Chapecó, Joinville, Juiz de Fora, Marabá, Mossoró, Parauapebas, Passo Fundo, Pelotas, Santa Maria, Santos, Vitória da Conquista. Other cities are not listed either; the list is not every large city.
- São José dos Campos: the source substitutes the design conditions of its other station in the same city (WMO 838093).
- The source files Petrolina's airport station under Paraíba (PB); it is listed here under Pernambuco (PE).

A person whose city is missing picks a nearby listed one. A nearby city at a very different height can have a noticeably different climate.

## Stations

| City | Station (WMO) and file | Period of record |
|---|---|---|
| Rio Branco (AC) | [829170](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AC_Acre/BRA_AC_Rio.Branco-Medici.Intl.AP.829170_TMYx.2009-2023.zip) | 2009-2023 |
| Maceió (AL) | [829930](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AL_Alagoas/BRA_AL_Maceio-Palmares.Intl.AP.829930_TMYx.2009-2023.zip) | 2009-2023 |
| Macapá (AP) | [820980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AP_Amapa/BRA_AP_Macapa.820980_TMYx.2009-2023.zip) | 2009-2023 |
| Manaus (AM) | [821110](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/AM_Amazonas/BRA_AM_Manaus-Gomes.Intl.AP.821110_TMYx.2009-2023.zip) | 2009-2023 |
| Salvador (BA) | [832480](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/BA_Bahia/BRA_BA_Salvador-Magalhaes.Intl.AP.832480_TMYx.2009-2023.zip) | 2009-2023 |
| Feira de Santana (BA) | [866580](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/BA_Bahia/BRA_BA_Feira.de.Santana.866580_TMYx.2009-2023.zip) | 2010-2023 |
| Ilhéus (BA) | [833490](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/BA_Bahia/BRA_BA_Ilheus-Amado.AP.833490_TMYx.2009-2023.zip) | 2009-2023 |
| Fortaleza (CE) | [823980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/CE_Ceara/BRA_CE_Fortaleza-Pinto.Martins.Intl.AP.823980_TMYx.2009-2023.zip) | 2009-2023 |
| Sobral (CE) | [817540](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/CE_Ceara/BRA_CE_Sobral.817540_TMYx.2009-2023.zip) | 2009-2023 |
| Brasília (DF) | [833780](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/DF_Distrito_Federal/BRA_DF_Brasilia-Kubitschek.Intl.AP.833780_TMYx.2009-2023.zip) | 2009-2023 |
| Vitória (ES) | [836490](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/ES_Espirito_Santo/BRA_ES_Vitoria-Aguiar.Salles.AP.836490_TMYx.2009-2023.zip) | 2009-2023 |
| Goiânia (GO) | [834240](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/GO_Goias/BRA_GO_Goiania-Santa.Genoveva.AP.834240_TMYx.2009-2023.zip) | 2009-2023 |
| Anápolis (GO) | [834190](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/GO_Goias/BRA_GO_Anapolis.AB.834190_TMYx.2009-2023.zip) | 2009-2023 |
| Rio Verde (GO) | [867530](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/GO_Goias/BRA_GO_Rio.Verde.867530_TMYx.2009-2023.zip) | 2010-2023 |
| São Luís (MA) | [822810](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MA_Maranhao/BRA_MA_Sao.Luis-Machado.Intl.AP.822810_TMYx.2009-2023.zip) | 2009-2023 |
| Imperatriz (MA) | [825640](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MA_Maranhao/BRA_MA_Imperatriz-Moreira.AP.825640_TMYx.2009-2023.zip) | 2009-2023 |
| Cuiabá (MT) | [833620](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MT_Mato_Grosso/BRA_MT_Cuiaba-Rondon.Intl.AP.833620_TMYx.2009-2023.zip) | 2009-2023 |
| Rondonópolis (MT) | [867280](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MT_Mato_Grosso/BRA_MT_Rondonopolis.867280_TMYx.2009-2023.zip) | 2016-2023 |
| Sinop (MT) | [866260](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MT_Mato_Grosso/BRA_MT_Sinop.866260_TMYx.2009-2023.zip) | 2016-2023 |
| Campo Grande (MS) | [836120](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MS_Mato_Grosso_do_Sul/BRA_MS_Campo.Grande.Intl.AP.836120_TMYx.2009-2023.zip) | 2009-2023 |
| Dourados (MS) | [868580](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MS_Mato_Grosso_do_Sul/BRA_MS_Dourados.AP.868580_TMYx.2009-2023.zip) | 2016-2023 |
| Belo Horizonte (MG) | [835830](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Belo.Horizonte-Pampulha-Andrade.AP.835830_TMYx.2009-2023.zip) | 2009-2023 |
| Governador Valadares (MG) | [867830](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Governador.Valadares.867830_TMYx.2009-2023.zip) | 2016-2023 |
| Montes Claros (MG) | [867400](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Montes.Claros-Ribeiro.AP.867400_TMYx.2009-2023.zip) | 2009-2023 |
| Uberaba (MG) | [835760](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Uberaba-Almeida.Franco.AP.835760_TMYx.2009-2023.zip) | 2009-2023 |
| Uberlândia (MG) | [835250](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/MG_Minas_Gerais/BRA_MG_Uberlandia-Bombonato.AP.835250_TMYx.2009-2023.zip) | 2009-2023 |
| Belém (PA) | [821930](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PA_Para/BRA_PA_Belem-Val.de.Cans.Intl.AP.821930_TMYx.2009-2023.zip) | 2009-2023 |
| Santarém (PA) | [822440](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PA_Para/BRA_PA_Santerem-Fonseca.Intl.AP.822440_TMYx.2009-2023.zip) | 2009-2023 |
| João Pessoa (PB) | [827980](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PB_Paraiba/BRA_PB_Joao.Pessoa.827980_TMYx.2009-2023.zip) | 2009-2023 |
| Campina Grande (PB) | [827950](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PB_Paraiba/BRA_PB_Campina.Grande-Suassuna.AP.827950_TMYx.2009-2023.zip) | 2009-2023 |
| Curitiba (PR) | [838400](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PR_Parana/BRA_PR_Curitiba-Pena.Intl.AP.838400_TMYx.2009-2023.zip) | 2009-2023 |
| Foz do Iguaçu (PR) | [838270](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PR_Parana/BRA_PR_Foz.do.Iguacu-Cataratas.Intl.AP.838270_TMYx.2009-2023.zip) | 2009-2023 |
| Londrina (PR) | [837680](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PR_Parana/BRA_PR_Londrina-Richa.AP.837680_TMYx.2009-2023.zip) | 2009-2023 |
| Maringá (PR) | [837670](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PR_Parana/BRA_PR_Maringa-Name.Junior.AP.837670_TMYx.2009-2023.zip) | 2009-2023 |
| Recife (PE) | [828990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PE_Pernambuco/BRA_PE_Recife-Guararapes-Freyre.Intl.AP.828990_TMYx.2009-2023.zip) | 2009-2023 |
| Caruaru (PE) | [819560](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PE_Pernambuco/BRA_PE_Caruaru.819560_TMYx.2009-2023.zip) | 2016-2023 |
| Petrolina (PE) | [829840](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PB_Paraiba/BRA_PB_Petrolina-Coelho.AP.829840_TMYx.2009-2023.zip) | 2009-2023 |
| Teresina (PI) | [825790](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/PI_Piaui/BRA_PI_Teresina-Portella.AP.825790_TMYx.2009-2023.zip) | 2009-2023 |
| Rio de Janeiro (RJ) | [837460](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RJ_Rio_de_Janeiro/BRA_RJ_Rio.de.Janeiro-Galeao-Jobim.Intl.AP.837460_TMYx.2009-2023.zip) | 2009-2023 |
| Natal (RN) | [825990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RN_Rio_Grande_do_Norte/BRA_RN_Natal.Intl.AP.825990_TMYx.2009-2023.zip) | 2009-2023 |
| Porto Alegre (RS) | [839710](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RS_Rio_Grande_do_Sul/BRA_RS_Porto.Alegre-Salgado.Filho.Intl.AP.839710_TMYx.2009-2023.zip) | 2009-2023 |
| Porto Velho (RO) | [828240](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RO_Rondonia/BRA_RO_Porto.Velho-Oliveira.Intl.AP.828240_TMYx.2009-2023.zip) | 2009-2023 |
| Boa Vista (RR) | [820220](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/RR_Roraima/BRA_RR_Boa.Vista.Intl.AP.820220_TMYx.2009-2023.zip) | 2009-2023 |
| Florianópolis (SC) | [838990](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SC_Santa_Catarina/BRA_SC_Florianopolis-Luz.Intl.AP.838990_TMYx.2009-2023.zip) | 2009-2023 |
| São Paulo (SP) | [837800](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Sao.Paulo-Congonhas.AP.837800_TMYx.2009-2023.zip) | 2009-2023 |
| Bauru (SP) | [837220](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Bauru.AP.837220_TMYx.2009-2023.zip) | 2009-2023 |
| Campinas (SP) | [837210](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Campinas-Viracopos.Intl.AP.837210_TMYx.2009-2023.zip) | 2009-2023 |
| Franca (SP) | [868180](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Franca.AP.868180_TMYx.2009-2023.zip) | 2010-2023 |
| Guarulhos (SP) | [830750](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Sao.Paulo-Guarulhos.Intl.AP.830750_TMYx.2009-2023.zip) | 2009-2023 |
| Piracicaba (SP) | [868680](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Piracicaba.868680_TMYx.2009-2023.zip) | 2016-2023 |
| Presidente Prudente (SP) | [837160](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Presidente.Prudente.AP.837160_TMYx.2009-2023.zip) | 2009-2023 |
| Ribeirão Preto (SP) | [836520](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Ribeirao.Preto-Leite.Lopes.AP.836520_TMYx.2009-2023.zip) | 2009-2023 |
| São José dos Campos (SP) | [838290](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Sao.Jose.dos.Campos-Stumpf.Intl.AP.838290_TMYx.2009-2023.zip) | 2009-2023 |
| Sorocaba (SP) | [869070](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SP_Sao_Paulo/BRA_SP_Sorocaba.869070_TMYx.2009-2023.zip) | 2010-2023 |
| Aracaju (SE) | [830950](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/SE_Sergipe/BRA_SE_Aracaju-Santa.Maria.Intl.AP.830950_TMYx.2009-2023.zip) | 2009-2023 |
| Palmas (TO) | [830650](https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/TO_Tocantins/BRA_TO_Palmas-Rodrigues.AP.830650_TMYx.2009-2023.zip) | 2009-2023 |

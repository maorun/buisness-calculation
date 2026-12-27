import { Steuerjahr } from "../../parameters";
import {
  BenefitConfig,
  EndeState,
  FirmenhandyConfig,
  InvestitionsPosition,
  JahresErgebnis,
  KostenPosition,
} from "../../types";
import {
  EtfLot,
  berechneBenefitsKosten,
  berechneBetriebskosten,
  berechneBetriebskostenPosten,
  berechneDarlehensZinsenSteuer,
  berechneEinkommensteuer,
  berechneEssenszuschussJaehrlich,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneHandyNettoKostenProJahr,
  berechneKonsumNutzenwertProJahr,
  berechneNettoGehalt,
  berechneSoli,
  berechneVorabpauschale,
  fuegeEtfLotHinzu,
  sumEtfWert,
  wachseEtfLots,
} from "../betrieb";
import { berechneKirchensteuer } from "../steuer";
import {
  DEFAULT_ZIELNETTO_BEREICH1,
  REINVESTIERTES_DARLEHEN_ZINSSATZ,
} from "./constants";
import { fortschreibeEndeInvestitionen, loeseEtfVerkaufMitSteuern } from "./etfLiquidation";
import { berechneFlexibleTilgung } from "./steuern";

export interface Bereich1Input {
  state: EndeState;
  darlehenRestschuldAnfang: number;
  aufgelaufeneZinsen: number;
  etfRenditePercent: number;
  kosten: KostenPosition[];
  benefits: BenefitConfig;
  firmenhandy: FirmenhandyConfig;
  gmbhSteuerGesamt: number;
  kstGesamt: number;
  gewerbesteuer: number;
  steuerjahr?: Steuerjahr;
  anzahlKinder?: number;
  investitionen: InvestitionsPosition[];
  simulierterGewinn: number;
  stammkapitalErhoehungEtf: number;
  etfLots: EtfLot[];
  firmenEtfVermoegen: number;
  verlustvortrag: number;
  endePhaseJahr: number;
  kumulierterKonsumwert: number;
  privatvermoegen: number;
  investitionsKapitalWerte: number[];
  investitionsKumulierterGewinnVerlust: number;
  investitionsKreditRestschuldWerte: number[];
  investitionsKumulierterNettoCashflow: number;
}

export interface Bereich1Output {
  ergebnis: JahresErgebnis;
  etfLots: EtfLot[];
  firmenEtfVermoegen: number;
  reinvestiertesDarlehen: number;
  verlustvortrag: number;
  endePhaseJahr: number;
  kumulierterKonsumwert: number;
  privatvermoegen: number;
  investitionsKapitalWerte: number[];
  investitionsKumulierterGewinnVerlust: number;
  investitionsKreditRestschuldWerte: number[];
  investitionsKumulierterNettoCashflow: number;
}

export function berechneBereich1Jahr(input: Bereich1Input): Bereich1Output {
  const {
    state,
    darlehenRestschuldAnfang,
    aufgelaufeneZinsen,
    etfRenditePercent,
    kosten,
    benefits,
    firmenhandy,
    gmbhSteuerGesamt,
    kstGesamt,
    gewerbesteuer,
    steuerjahr,
    anzahlKinder,
    investitionen,
    simulierterGewinn,
    stammkapitalErhoehungEtf,
  } = input;

  let etfLots = input.etfLots;
  let firmenEtfVermoegen = input.firmenEtfVermoegen;
  let endePhaseJahr = input.endePhaseJahr;
  let kumulierterKonsumwert = input.kumulierterKonsumwert;
  let privatvermoegen = input.privatvermoegen;
  let investitionsKumulierterGewinnVerlust = input.investitionsKumulierterGewinnVerlust;
  let investitionsKumulierterNettoCashflow = input.investitionsKumulierterNettoCashflow;

  const aufgelaufeneZinsenNorm = Math.max(0, aufgelaufeneZinsen);
  const darlehensrueckzahlung = Math.max(0, darlehenRestschuldAnfang);
  const firmenEtfVermoegenVorBereich1 = firmenEtfVermoegen;
  const firmenDarlehensverbindlichkeitAlt = darlehensrueckzahlung;
  const bruttoGehalt = Math.max(0, state.gehaltBereich1);

  const etfVorWachstumB1 = sumEtfWert(etfLots);
  const etfLotsNachWachstumB1 = wachseEtfLots(etfLots, etfRenditePercent);
  const etfNachWachstumB1 = sumEtfWert(etfLotsNachWachstumB1);
  const theoretischerEtfErtragB1 = Math.max(0, etfNachWachstumB1 - etfVorWachstumB1);
  const vorabpauschaleBruttoB1 = berechneVorabpauschale(etfVorWachstumB1, etfNachWachstumB1, undefined, steuerjahr);

  const jaehrlicheKostenB1 = berechneBetriebskosten(kosten);
  const handyNettoKostenB1 = berechneHandyNettoKostenProJahr(endePhaseJahr, firmenhandy);
  const benefitsKostenB1 = berechneBenefitsKosten(benefits);
  const essenszuschussNutzenB1 = berechneEssenszuschussJaehrlich(benefits);
  const konsumNutzenwertB1 = berechneKonsumNutzenwertProJahr(endePhaseJahr, benefits, firmenhandy);
  kumulierterKonsumwert += konsumNutzenwertB1;
  const betriebskostenPostenB1 = berechneBetriebskostenPosten(kosten, benefits, handyNettoKostenB1, firmenhandy, 0);
  const betriebsausgabenGesamtB1 = jaehrlicheKostenB1 + handyNettoKostenB1 + benefitsKostenB1;
  endePhaseJahr++;

  const kirchensteuerSatz = state.kirchensteuerSatz ?? 0;
  const einkommensteuer = berechneEinkommensteuer(bruttoGehalt, steuerjahr);
  const soli = berechneSoli(einkommensteuer, steuerjahr);
  const kirchensteuer = berechneKirchensteuer(einkommensteuer, kirchensteuerSatz);
  const nettoGehalt = berechneNettoGehalt(bruttoGehalt, steuerjahr, kirchensteuerSatz);

  const zinsSteuer = berechneDarlehensZinsenSteuer(
    aufgelaufeneZinsenNorm,
    bruttoGehalt,
    steuerjahr,
    kirchensteuerSatz
  );
  const zinsenNetto = aufgelaufeneZinsenNorm - zinsSteuer;
  const darlehenNettoAuszahlung = darlehensrueckzahlung + zinsenNetto;

  const beitragspflichtigeEinnahmenGkv = bruttoGehalt + aufgelaufeneZinsenNorm;
  const gesetzlicheKrankenversicherungBeitrag = berechneGesetzlicheKrankenversicherungBeitrag(
    beitragspflichtigeEinnahmenGkv,
    undefined,
    undefined,
    steuerjahr,
    anzahlKinder
  );
  const zielnettoBereich1 = state.zielnettoBereich1 ?? DEFAULT_ZIELNETTO_BEREICH1;
  const konsumVorAutomatischerTilgungBereich1 =
    nettoGehalt + zinsenNetto + essenszuschussNutzenB1 - gesetzlicheKrankenversicherungBeitrag;
  const teiltilgungBereich1 = berechneFlexibleTilgung(
    zielnettoBereich1,
    konsumVorAutomatischerTilgungBereich1,
    darlehensrueckzahlung
  );
  const reinvestiertesDarlehen = Math.max(0, darlehensrueckzahlung - teiltilgungBereich1);

  const invB1 = fortschreibeEndeInvestitionen(
    investitionen,
    input.investitionsKapitalWerte,
    input.investitionsKreditRestschuldWerte
  );
  investitionsKumulierterGewinnVerlust += invB1.gewinnVerlustProJahr;
  investitionsKumulierterNettoCashflow += invB1.nettoCashflowProJahr;

  const auszahlungenOhneVerkaufssteuernB1 =
    teiltilgungBereich1 +
    aufgelaufeneZinsenNorm +
    bruttoGehalt +
    betriebsausgabenGesamtB1 +
    invB1.cashAbfluss;
  const nettoAbflussOhneVerkaufssteuerB1 = Math.max(
    0,
    auszahlungenOhneVerkaufssteuernB1 - simulierterGewinn - invB1.cashZufluss
  );
  const gewinnBasisOhneEtfB1 =
    simulierterGewinn +
    invB1.gewinnVerlustProJahr -
    invB1.zinsaufwandProJahr -
    betriebsausgabenGesamtB1 -
    bruttoGehalt;

  const verkaufB1 = loeseEtfVerkaufMitSteuern({
    etfLotsNachWachstum: etfLotsNachWachstumB1,
    etfNachWachstum: etfNachWachstumB1,
    nettoAbflussOhneVerkaufssteuer: nettoAbflussOhneVerkaufssteuerB1,
    vorabpauschaleBrutto: vorabpauschaleBruttoB1,
    gewinnBasisOhneEtf: gewinnBasisOhneEtfB1,
    verlustvortrag: input.verlustvortrag,
    gmbhSteuerGesamt,
    kstGesamt,
    gewerbesteuer,
  });

  etfLots = verkaufB1.lots;
  const gewinnNachSteuernEtfZuflussB1 = Math.max(
    0,
    simulierterGewinn +
      invB1.gewinnVerlustProJahr -
      invB1.zinsaufwandProJahr -
      betriebsausgabenGesamtB1 -
      bruttoGehalt -
      verkaufB1.gmbhSteuer -
      verkaufB1.vorabpauschalesteuer -
      invB1.tilgungProJahr
  );
  if (gewinnNachSteuernEtfZuflussB1 > 0) {
    etfLots = fuegeEtfLotHinzu(etfLots, "zuzahlung", gewinnNachSteuernEtfZuflussB1);
  }
  if (reinvestiertesDarlehen > 0) {
    etfLots = fuegeEtfLotHinzu(etfLots, "zuzahlung", reinvestiertesDarlehen);
  }
  firmenEtfVermoegen = sumEtfWert(etfLots);

  const konsumierbaresNettoBereich1VorGkv =
    nettoGehalt + zinsenNetto + teiltilgungBereich1;
  const konsumierbaresNettoBereich1 =
    konsumierbaresNettoBereich1VorGkv - gesetzlicheKrankenversicherungBeitrag;
  const gesamtBrutto = darlehensrueckzahlung + aufgelaufeneZinsenNorm + bruttoGehalt;
  const gesamtSteuer =
    zinsSteuer +
    einkommensteuer +
    soli +
    kirchensteuer +
    verkaufB1.vorabpauschalesteuer +
    verkaufB1.gmbhSteuer +
    verkaufB1.etfVerkaufssteuer;

  const firmenGesamtabfluss =
    teiltilgungBereich1 +
    aufgelaufeneZinsenNorm +
    bruttoGehalt +
    betriebsausgabenGesamtB1 +
    verkaufB1.vorabpauschalesteuer +
    verkaufB1.gmbhSteuer +
    verkaufB1.etfVerkaufssteuer -
    simulierterGewinn;
  const firmenGuVGehaltAufwand = bruttoGehalt;
  const firmenGuVZinsaufwand = aufgelaufeneZinsenNorm;
  const firmenGuVSummeAufwand =
    firmenGuVGehaltAufwand + firmenGuVZinsaufwand + betriebsausgabenGesamtB1;
  const firmenGuVSaldo = theoretischerEtfErtragB1 - firmenGuVSummeAufwand;

  privatvermoegen += konsumierbaresNettoBereich1;
  const firmenNettovermoegenBereich1 =
    firmenEtfVermoegen +
    invB1.kapitalGesamt -
    reinvestiertesDarlehen -
    invB1.kreditRestschuld;

  const ergebnis: JahresErgebnis = {
    jahr: 1,
    gesamtvermoegen: privatvermoegen + firmenEtfVermoegen + invB1.kapitalGesamt,
    gewinn: gesamtBrutto,
    steuer: gesamtSteuer,
    nettogewinn: konsumierbaresNettoBereich1,
    details: {
      bereich: 1,
      investitionsKapitalGesamt: invB1.kapitalGesamt,
      investitionsGewinnVerlustProJahr: invB1.gewinnVerlustProJahr,
      investitionsKumulierterGewinnVerlust,
      investitionsZinsaufwandProJahr: invB1.zinsaufwandProJahr,
      investitionsTilgungProJahr: invB1.tilgungProJahr,
      investitionsNettoCashflowProJahr: invB1.nettoCashflowProJahr,
      investitionsKumulierterNettoCashflow,
      investitionsKreditRestschuld: invB1.kreditRestschuld,
      zielnetto: zielnettoBereich1,
      bruttoGehalt,
      nettoGehalt,
      einkommensteuer,
      soli,
      kirchensteuer,
      aufgelaufeneZinsen: aufgelaufeneZinsenNorm,
      zinsSteuerBereich1: zinsSteuer,
      zinsenNettoBereich1: zinsenNetto,
      gesetzlicheKrankenversicherungBeitrag,
      beitragspflichtigeEinnahmenGkv,
      darlehensrueckzahlung,
      darlehenNettoAuszahlung,
      teiltilgungBereich1,
      darlehenZinsen: aufgelaufeneZinsenNorm,
      darlehenZinsenSteuer: zinsSteuer,
      darlehenZinsenNetto: zinsenNetto,
      darlehenTilgung: darlehensrueckzahlung,
      darlehenGesamtauszahlungBrutto: gesamtBrutto - bruttoGehalt,
      darlehenGesamtauszahlungNetto: darlehenNettoAuszahlung,
      konsumierbaresNettoBereich1VorGkv,
      konsumierbaresNettoBereich1,
      essenszuschussNutzen: essenszuschussNutzenB1,
      restdarlehen: reinvestiertesDarlehen,
      neuesDarlehenStart: reinvestiertesDarlehen,
      neuesDarlehenZinssatz: REINVESTIERTES_DARLEHEN_ZINSSATZ,
      firmenEtfVermoegenVorBereich1,
      firmenDarlehensverbindlichkeitAlt,
      firmenGuVGehaltAufwand,
      firmenGuVZinsaufwand,
      firmenGuVSummeAufwand,
      firmenGuVSaldo,
      firmenGesamtabfluss,
      firmenEtfVermoegen,
      firmenDarlehensverbindlichkeit: reinvestiertesDarlehen,
      firmenNettovermoegen: firmenNettovermoegenBereich1,
      stammkapitalErhoehungEtf,
      gewinnausschuettung: 0,
      nettoAusschuettung: 0,
      kstSteuer: 0,
      ausschuettungsteuer: 0,
      theoretischerEtfErtrag: theoretischerEtfErtragB1,
      vorabpauschale: verkaufB1.vorabpauschale,
      vorabpauschalesteuer: verkaufB1.vorabpauschalesteuer,
      etfVerkaufssteuer: verkaufB1.etfVerkaufssteuer,
      etfGewinn: verkaufB1.realisierterEtfErtrag,
      etfEinstandswertVerkauft: verkaufB1.einstandswertVerkauft,
      etfVerkauf: verkaufB1.etfVerkauf,
      jaehrlicheKosten: jaehrlicheKostenB1,
      betriebsausgabenGesamt: betriebsausgabenGesamtB1,
      gmbhSteuer: verkaufB1.gmbhSteuer,
      gmbhSteuerKst: verkaufB1.gmbhSteuerKst,
      gmbhSteuerGewSt: verkaufB1.gmbhSteuerGewSt,
      gewinnNachBetriebsausgaben: verkaufB1.gewinnNachBetriebsausgaben,
      steuerpflichtigerGewinn: verkaufB1.versteuerterGewinn,
      verlustvortrag: verkaufB1.neuerVerlustvortrag,
      verlustVortragGenutzt: verkaufB1.verlustVortragGenutzt,
      konsumNutzenwert: konsumNutzenwertB1,
      kumulierterKonsumwert,
    },
    betriebskostenPosten: betriebskostenPostenB1,
    etfLots: etfLots.map((lot) => ({ ...lot })),
  };

  return {
    ergebnis,
    etfLots,
    firmenEtfVermoegen,
    reinvestiertesDarlehen,
    verlustvortrag: verkaufB1.neuerVerlustvortrag,
    endePhaseJahr,
    kumulierterKonsumwert,
    privatvermoegen,
    investitionsKapitalWerte: invB1.kapitalWerte,
    investitionsKumulierterGewinnVerlust,
    investitionsKreditRestschuldWerte: invB1.kreditRestschuldWerte,
    investitionsKumulierterNettoCashflow,
  };
}

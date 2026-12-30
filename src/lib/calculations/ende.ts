import {
  BenefitConfig,
  EndeState,
  FirmenhandyConfig,
  InvestitionsPosition,
  JahresErgebnis,
  KostenPosition,
} from "../types";
import { Steuerjahr } from "../parameters";
import {
  DEFAULT_FIRMENHANDY_CONFIG,
  EtfLot,
  GEWERBESTEUER,
  GMBH_STEUER_GESAMT,
  KST_GESAMT,
  berechneDarlehensZinsenSteuer,
  berechneEinkommensteuer,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneNettoGehalt,
  berechneSoli,
  fuegeEtfLotHinzu,
  sumEtfWert,
} from "./betrieb";
import { berechneBereich1Jahr } from "./ende/bereich1";
import { berechneBereich2Jahre } from "./ende/bereich2";

export {
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneEinkommensteuer,
  berechneSoli,
  berechneNettoGehalt,
  berechneDarlehensZinsenSteuer,
};

export {
  DEFAULT_ZIELNETTO_BEREICH1,
  DEFAULT_ZIELNETTO_BEREICH2,
  MIDIJOB_MONAT_MIN,
  MIDIJOB_JAHR_MIN,
  MIDIJOB_JAHR_MAX,
  REINVESTIERTES_DARLEHEN_ZINSSATZ,
  GKV_BEITRAGSSATZ,
  GKV_BEMESSUNG_MONAT_MAX,
  GKV_BEMESSUNG_JAHR_MAX,
  KAPITALERTRAGSTEUER_MIT_SOLI_RATE,
} from "./ende/constants";

export {
  berechneHoldingSzenarioVergleich,
  berechneHoldingReinvestitionsKaskade,
  berechneHoldingDarlehensRecyclingKaskade,
  type HoldingSzenarioVergleich,
  type HoldingReinvestitionsKaskadeErgebnis,
  type HoldingRecyclingErgebnis,
} from "./ende/holdingVergleich";

export {
  berechneGewinnausschuettungsteuer,
  berechneNettoAusschuettung,
  berechneRestlichesMidijobGehalt,
  berechneFlexibleTilgung,
  berechneDarlehensAuszahlung,
  berechneGrundfreibetragZeroTaxPayout,
  berechneMaxSteuerfreieAusschuettungTeileinkuenfte,
  berechneGehaltEffizienzPunkte,
  berechneSabbaticalNullSteuerAusschuettung,
  berechneFreiwilligeGkvAufAusschuettung,
  berechneGuenstigerpruefungAusschuettung,
  type GehaltEffizienzPunkt,
} from "./ende/steuern";

export {
  berechneParagraph17Steuer,
  berechneSteuerfreiesLiquidationsLimit,
  berechneLiquidationsJahr,
  berechneMehrjahresLiquidationsSolver,
  type MehrjahresLiquidationErgebnis,
} from "./ende/liquidation";
import { berechneLiquidationsJahr } from "./ende/liquidation";

/**
 * Calculate yearly Ende results.
 * Orchestrates Bereich 1 (settlement year for endfällig loans) and Bereich 2 (regular payout years).
 */
export function berechneEndeErgebnisse(
  state: EndeState,
  etfWertAnfang: number | EtfLot[] = 0,
  darlehenRestschuldAnfang: number = 0,
  darlehenZinssatzPercent: number = 0,
  aufgelaufeneZinsen: number = 0,
  endfaellig: boolean = false,
  etfRenditePercent: number = 0,
  kosten: KostenPosition[] = [],
  benefits: BenefitConfig = {
    tankgutschein: 0,
    strategieessen: 0,
    essenszuschussProTag: 0,
    essenszuschussTageProJahr: 0,
  },
  firmenhandy: FirmenhandyConfig = DEFAULT_FIRMENHANDY_CONFIG,
  gmbhSteuerGesamt: number = GMBH_STEUER_GESAMT,
  kstGesamt: number = KST_GESAMT,
  gewerbesteuer: number = GEWERBESTEUER,
  steuerjahr?: Steuerjahr,
  initialVerlustvortrag: number = 0,
  anzahlKinder?: number,
  investitionen: InvestitionsPosition[] = [],
  initialInvestitionsKapitalWerte?: number[],
  initialInvestitionsKreditRestschuldWerte?: number[],
  initialEinlagekonto: number = 0
): JahresErgebnis[] {
  const ergebnisse: JahresErgebnis[] = [];
  const stammkapitalErhoehungEtf = Math.max(0, state.stammkapitalErhoehungEtf ?? 0);
  const simulierterGewinn = Math.max(0, state.simulierterGewinn ?? 0);
  let privatvermoegen = 0;

  let etfLots: EtfLot[] = [];
  if (Array.isArray(etfWertAnfang)) {
    etfLots = etfWertAnfang.map((lot) => ({ ...lot }));
  } else if (etfWertAnfang > 0) {
    etfLots = [{ typ: "zuzahlung", wert: etfWertAnfang, einstandswert: etfWertAnfang }];
  }
  if (stammkapitalErhoehungEtf > 0) {
    etfLots = fuegeEtfLotHinzu(etfLots, "zuzahlung", stammkapitalErhoehungEtf);
  }
  let firmenEtfVermoegen = sumEtfWert(etfLots);
  let reinvestiertesDarlehen = 0;
  let verlustvortrag = Math.max(0, initialVerlustvortrag);
  let endePhaseJahr = 1;
  let kumulierterKonsumwert = 0;

  let investitionsKapitalWerte: number[] = initialInvestitionsKapitalWerte
    ? initialInvestitionsKapitalWerte.map((k) => Math.max(0, k))
    : investitionen.map((inv) => Math.max(0, inv.kapital));
  let investitionsKumulierterGewinnVerlust = 0;
  let investitionsKreditRestschuldWerte: number[] = initialInvestitionsKreditRestschuldWerte
    ? initialInvestitionsKreditRestschuldWerte.map((r) => Math.max(0, r))
    : investitionen.map((inv) => Math.max(0, inv.kredit ?? 0));
  let investitionsKumulierterNettoCashflow = 0;

  const hasLoanToSettle = darlehenRestschuldAnfang > 0 || aufgelaufeneZinsen > 0;
  if (endfaellig && hasLoanToSettle) {
    const b1 = berechneBereich1Jahr({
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
      etfLots,
      firmenEtfVermoegen,
      verlustvortrag,
      endePhaseJahr,
      kumulierterKonsumwert,
      privatvermoegen,
      investitionsKapitalWerte,
      investitionsKumulierterGewinnVerlust,
      investitionsKreditRestschuldWerte,
      investitionsKumulierterNettoCashflow,
    });
    ergebnisse.push(b1.ergebnis);
    etfLots = b1.etfLots;
    firmenEtfVermoegen = b1.firmenEtfVermoegen;
    reinvestiertesDarlehen = b1.reinvestiertesDarlehen;
    verlustvortrag = b1.verlustvortrag;
    endePhaseJahr = b1.endePhaseJahr;
    kumulierterKonsumwert = b1.kumulierterKonsumwert;
    privatvermoegen = b1.privatvermoegen;
    investitionsKapitalWerte = b1.investitionsKapitalWerte;
    investitionsKumulierterGewinnVerlust = b1.investitionsKumulierterGewinnVerlust;
    investitionsKreditRestschuldWerte = b1.investitionsKreditRestschuldWerte;
    investitionsKumulierterNettoCashflow = b1.investitionsKumulierterNettoCashflow;
  }

  const b2Ergebnisse = berechneBereich2Jahre({
    state,
    darlehenRestschuldAnfang,
    darlehenZinssatzPercent,
    endfaellig,
    reinvestiertesDarlehen,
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
    etfLots,
    firmenEtfVermoegen,
    verlustvortrag,
    endePhaseJahr,
    kumulierterKonsumwert,
    privatvermoegen,
    initialEinlagekonto: Math.max(0, initialEinlagekonto) + stammkapitalErhoehungEtf,
    investitionsKapitalWerte,
    investitionsKumulierterGewinnVerlust,
    investitionsKreditRestschuldWerte,
    investitionsKumulierterNettoCashflow,
  });

  ergebnisse.push(...b2Ergebnisse);

  if (state.liquidationAktiv) {
    const letztesB2 = b2Ergebnisse.at(-1);
    const letztesErgebnis = ergebnisse.at(-1);
    const restdarlehen = letztesErgebnis?.details.restdarlehen ?? (endfaellig ? reinvestiertesDarlehen : darlehenRestschuldAnfang);
    const privatDarlehenBetrag = Math.max(0, state.privatDarlehenBetrag ?? 0);
    const aktuelleEtfLots: EtfLot[] = letztesB2?.etfLots ?? etfLots;
    const aktuelleKumulierterKonsumwert =
      letztesErgebnis?.details.kumulierterKonsumwert ?? kumulierterKonsumwert;
    const aktuelleJahr = (letztesErgebnis?.jahr ?? 0) + 1;

    ergebnisse.push(
      berechneLiquidationsJahr({
        state,
        endePhaseJahr: aktuelleJahr,
        etfLots: aktuelleEtfLots,
        restdarlehen,
        privatDarlehenBetrag,
        gmbhSteuerGesamt,
        steuerjahr,
        kumulierterKonsumwert: aktuelleKumulierterKonsumwert,
        investitionsKapitalWerte,
        investitionsKreditRestschuldWerte,
      })
    );
  }

  return ergebnisse;
}

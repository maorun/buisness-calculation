import { Steuerjahr } from "../../parameters";
import { EndeState, JahresErgebnis } from "../../types";
import { EtfLot, berechneEtfVerkaufssteuer, sumEtfWert, verkaufeEtfLotsSteueroptimal, sortiereEtfLotIndizesNachSteueroptimierung } from "../etf";
import {
  TEILFREISTELLUNG_AKTIEN_GMBH,
  berechneKirchensteuer,
  berechneSoli,
  getGrundfreibetrag,
} from "../steuer";

/**
 * § 17 Abs. 3 EStG allowance: 9,060 € (for 100% shareholding), reduced by the
 * amount by which the capital gain exceeds 36,100 €.
 */
export const PARAGRAPH_17_FREIBETRAG = 9060;
export const PARAGRAPH_17_FREIBETRAG_GRENZE = 36100;

export function berechneParagraph17Steuer(
  liquidationsGewinn: number,
  persoenlicherSteuersatz: number = 0.42,
  steuerjahr?: Steuerjahr,
  kirchensteuerSatz: number = 0
): number {
  if (liquidationsGewinn <= 0) {
    return 0;
  }
  const abschmelzung = Math.max(0, liquidationsGewinn - PARAGRAPH_17_FREIBETRAG_GRENZE);
  const freibetrag = Math.max(0, PARAGRAPH_17_FREIBETRAG - abschmelzung);
  const gewinnNachFreibetrag = Math.max(0, liquidationsGewinn - freibetrag);
  const teileinkuenfte = gewinnNachFreibetrag * 0.6;
  const est = teileinkuenfte * persoenlicherSteuersatz;
  const soli = berechneSoli(est, steuerjahr);
  const kist = berechneKirchensteuer(est, kirchensteuerSatz);
  return est + soli + kist;
}

/**
 * Computes the maximum liquidation equity (Stammkapital + § 17 Abs. 3 EStG Freibetrag)
 * that can be liquidated with 0 € § 17 EStG exit tax (assuming no other taxable income).
 */
export function berechneSteuerfreiesLiquidationsLimit(
  stammkapital: number = 25000,
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false
): number {
  const baseStammkapital = Math.max(0, stammkapital);
  // Up to PARAGRAPH_17_FREIBETRAG (9,060 €), gewinnNachFreibetrag is 0 € regardless of Grundfreibetrag.
  // Above 9,060 €, 60 % of gain is subject to ESt (0 € up to Grundfreibetrag) as long as gain <= 36,100 €.
  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  const maxGewinnMitGrundfreibetrag = Math.min(
    PARAGRAPH_17_FREIBETRAG_GRENZE,
    PARAGRAPH_17_FREIBETRAG + Math.floor(grundfreibetrag / 0.6)
  );
  // Verify exact boundary where Freibetrag phase-out doesn't push zvE above Grundfreibetrag
  const maxSteuerfreiGewinn = Math.max(PARAGRAPH_17_FREIBETRAG, maxGewinnMitGrundfreibetrag);
  return baseStammkapital + (berechneParagraph17Steuer(maxSteuerfreiGewinn, 0.42, steuerjahr, 0) === 0 ? maxSteuerfreiGewinn : PARAGRAPH_17_FREIBETRAG);
}

export interface LiquidationJahrInput {
  state: EndeState;
  endePhaseJahr: number;
  etfLots: EtfLot[];
  restdarlehen: number;
  privatDarlehenBetrag: number;
  gmbhSteuerGesamt: number;
  steuerjahr?: Steuerjahr;
  kumulierterKonsumwert: number;
  investitionsKapitalWerte: number[];
  investitionsKreditRestschuldWerte: number[];
}

export function berechneLiquidationsJahr(input: LiquidationJahrInput): JahresErgebnis {
  const {
    state,
    endePhaseJahr,
    etfLots,
    restdarlehen,
    privatDarlehenBetrag,
    gmbhSteuerGesamt,
    steuerjahr,
    kumulierterKonsumwert,
    investitionsKapitalWerte,
    investitionsKreditRestschuldWerte,
  } = input;

  const etfBrutto = sumEtfWert(etfLots);
  const sortiert = sortiereEtfLotIndizesNachSteueroptimierung(etfLots);
  const verkauf = verkaufeEtfLotsSteueroptimal(etfLots, etfBrutto, sortiert);
  const holdingSteuerfreibetrag = state.holding?.aktiv
    ? (state.holding.steuerfreibetragProzent ?? 95) / 100
    : 0;
  const etfVerkaufssteuer = berechneEtfVerkaufssteuer(
    verkauf.etfGewinn,
    TEILFREISTELLUNG_AKTIEN_GMBH,
    gmbhSteuerGesamt,
    0,
    holdingSteuerfreibetrag
  );

  const investitionsNetto = investitionsKapitalWerte.reduce(
    (sum, k, idx) => sum + Math.max(0, k - (investitionsKreditRestschuldWerte[idx] ?? 0)),
    0
  );

  const verfuegbareLiquiditaet = Math.max(0, etfBrutto - etfVerkaufssteuer + investitionsNetto);
  const darlehensVerbindlichkeitGesamt = Math.max(0, restdarlehen) + Math.max(0, privatDarlehenBetrag);
  const darlehensTilgung = Math.min(verfuegbareLiquiditaet, darlehensVerbindlichkeitGesamt);
  const restlichesEigenkapital = Math.max(0, verfuegbareLiquiditaet - darlehensTilgung);

  const stammkapital = Math.max(0, state.liquidationStammkapital ?? 25000);
  const liquidationsGewinn = Math.max(0, restlichesEigenkapital - stammkapital);
  const persoenlicherSteuersatz = (state.persoenlicherSteuersatz ?? 42) / 100;
  const kirchensteuerSatz = state.kirchensteuerSatz ?? 0;

  const paragraph17Steuer = berechneParagraph17Steuer(
    liquidationsGewinn,
    persoenlicherSteuersatz,
    steuerjahr,
    kirchensteuerSatz
  );

  const liquidationsNetto = restlichesEigenkapital - paragraph17Steuer + darlehensTilgung;
  const gesamtSteuer = etfVerkaufssteuer + paragraph17Steuer;

  return {
    jahr: endePhaseJahr,
    gesamtvermoegen: 0,
    gewinn: restlichesEigenkapital,
    steuer: gesamtSteuer,
    nettogewinn: liquidationsNetto,
    details: {
      bereich: 2,
      liquidation: 1,
      etfVerkauf: etfBrutto,
      etfVerkaufssteuer,
      darlehenTilgung: darlehensTilgung,
      restlichesEigenkapital,
      liquidationsGewinn,
      paragraph17Steuer,
      liquidationsNetto,
      restdarlehen: 0,
      firmenEtfVermoegen: 0,
      firmenDarlehensverbindlichkeit: 0,
      firmenNettovermoegen: 0,
      investitionsKapitalGesamt: 0,
      investitionsKreditRestschuld: 0,
      kumulierterKonsumwert: kumulierterKonsumwert + liquidationsNetto,
    },
  };
}

export interface MehrjahresLiquidationErgebnis {
  vorabAusschuettungProJahr: number;
  restlicherLiquidationsGewinn: number;
  mehrjahresSteuer: number;
  einjahresSteuer: number;
  steuerersparnis: number;
}

/**
 * Splits accumulated GmbH equity into pre-liquidation Grundfreibetrag TEV payouts (0 € tax)
 * plus a final § 17 EStG liquidation year with § 17 Abs. 3 allowance (up to 9,060 €).
 */
export function berechneMehrjahresLiquidationsSolver(
  eigenkapitalGesamt: number,
  stammkapital: number = 25_000,
  vorabJahre: number = 3,
  persoenlicherSteuersatz: number = 0.42,
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false
): MehrjahresLiquidationErgebnis {
  const ek = Math.max(0, eigenkapitalGesamt);
  const stamm = Math.max(0, stammkapital);
  const gesamtGewinn = Math.max(0, ek - stamm);
  const einjahresSteuer = berechneParagraph17Steuer(
    gesamtGewinn,
    persoenlicherSteuersatz,
    steuerjahr
  );

  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  const maxSteuerfreiProJahr = grundfreibetrag / 0.6;
  const jahre = Math.max(0, Math.floor(vorabJahre));
  const gesamtVorab = Math.min(gesamtGewinn, jahre * maxSteuerfreiProJahr);
  const vorabAusschuettungProJahr = jahre > 0 ? gesamtVorab / jahre : 0;
  const restlicherLiquidationsGewinn = Math.max(0, gesamtGewinn - gesamtVorab);
  const mehrjahresSteuer = berechneParagraph17Steuer(
    restlicherLiquidationsGewinn,
    persoenlicherSteuersatz,
    steuerjahr
  );

  return {
    vorabAusschuettungProJahr,
    restlicherLiquidationsGewinn,
    mehrjahresSteuer,
    einjahresSteuer,
    steuerersparnis: Math.max(0, einjahresSteuer - mehrjahresSteuer),
  };
}


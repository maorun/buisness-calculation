import { Steuerjahr } from "../../parameters";
import { EndeState, JahresErgebnis } from "../../types";
import { EtfLot, berechneEtfVerkaufssteuer, sumEtfWert, verkaufeEtfLotsSteueroptimal, sortiereEtfLotIndizesNachSteueroptimierung } from "../etf";
import {
  TEILFREISTELLUNG_AKTIEN_GMBH,
  berechneKirchensteuer,
  berechneSoli,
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

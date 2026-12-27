import { InvestitionsPosition } from "../../types";
import {
  EtfLot,
  MAX_SALE_CONVERGENCE_ITERATIONS,
  SALE_CONVERGENCE_THRESHOLD,
  TEILFREISTELLUNG_AKTIEN_GMBH,
  berechneEtfVerkaufssteuer,
  berechneVerlustvortragAnrechnung,
  berechneVorabpauschaleNachEtfVerkauf,
  berechneVorabpauschalesteuer,
  sortiereEtfLotIndizesNachSteueroptimierung,
  verkaufeEtfLotsSteueroptimal,
} from "../betrieb";

export interface InvestitionenJahrResult {
  kapitalWerte: number[];
  kreditRestschuldWerte: number[];
  kapitalGesamt: number;
  gewinnVerlustProJahr: number;
  zinsaufwandProJahr: number;
  tilgungProJahr: number;
  kreditRestschuld: number;
  nettoCashflowProJahr: number;
  cashZufluss: number;
  cashAbfluss: number;
}

export function fortschreibeEndeInvestitionen(
  investitionen: InvestitionsPosition[],
  kapitalWerte: number[],
  kreditRestschuldWerte: number[]
): InvestitionenJahrResult {
  const neueKapitalWerte = kapitalWerte.map((kap, idx) =>
    kap * (1 + (investitionen[idx]?.wertsteigerung ?? 0) / 100)
  );
  const kapitalGesamt = neueKapitalWerte.reduce((sum, k) => sum + k, 0);
  const gewinnVerlustProJahr = investitionen.reduce((sum, inv) => sum + inv.gewinnVerlustProJahr, 0);

  let zinsaufwandProJahr = 0;
  let tilgungProJahr = 0;
  const neueKreditRestschuldWerte = kreditRestschuldWerte.map((restschuld, idx) => {
    const inv = investitionen[idx];
    if (!inv || restschuld <= 0) return 0;
    const zinssatz = Math.max(0, inv.zinssatz ?? 0);
    const tilgung = Math.max(0, inv.tilgungsrateJaehrlich ?? 0);
    const zinsaufwand = restschuld * (zinssatz / 100);
    const tatsaechlicheTilgung = Math.min(tilgung, restschuld);
    zinsaufwandProJahr += zinsaufwand;
    tilgungProJahr += tatsaechlicheTilgung;
    return Math.max(0, restschuld - tatsaechlicheTilgung);
  });
  const kreditRestschuld = neueKreditRestschuldWerte.reduce((sum, r) => sum + r, 0);
  const nettoCashflowProJahr = gewinnVerlustProJahr - zinsaufwandProJahr - tilgungProJahr;

  return {
    kapitalWerte: neueKapitalWerte,
    kreditRestschuldWerte: neueKreditRestschuldWerte,
    kapitalGesamt,
    gewinnVerlustProJahr,
    zinsaufwandProJahr,
    tilgungProJahr,
    kreditRestschuld,
    nettoCashflowProJahr,
    cashZufluss: Math.max(0, nettoCashflowProJahr),
    cashAbfluss: Math.max(0, -nettoCashflowProJahr),
  };
}

export interface EtfLiquidationResult {
  etfVerkauf: number;
  lots: EtfLot[];
  einstandswertVerkauft: number;
  realisierterEtfErtrag: number;
  vorabpauschale: number;
  vorabpauschalesteuer: number;
  etfVerkaufssteuer: number;
  gewinnNachBetriebsausgaben: number;
  versteuerterGewinn: number;
  verlustVortragGenutzt: number;
  neuerVerlustvortrag: number;
  gmbhSteuer: number;
  gmbhSteuerKst: number;
  gmbhSteuerGewSt: number;
}

export function loeseEtfVerkaufMitSteuern(params: {
  etfLotsNachWachstum: EtfLot[];
  etfNachWachstum: number;
  nettoAbflussOhneVerkaufssteuer: number;
  vorabpauschaleBrutto: number;
  gewinnBasisOhneEtf: number;
  verlustvortrag: number;
  gmbhSteuerGesamt: number;
  kstGesamt: number;
  gewerbesteuer: number;
  holdingSteuerfreibetrag?: number;
}): EtfLiquidationResult {
  const {
    etfLotsNachWachstum,
    etfNachWachstum,
    nettoAbflussOhneVerkaufssteuer,
    vorabpauschaleBrutto,
    gewinnBasisOhneEtf,
    verlustvortrag,
    gmbhSteuerGesamt,
    kstGesamt,
    gewerbesteuer,
    holdingSteuerfreibetrag,
  } = params;

  const sortierteLotIndizes = sortiereEtfLotIndizesNachSteueroptimierung(etfLotsNachWachstum);
  let etfVerkauf = Math.min(etfNachWachstum, nettoAbflussOhneVerkaufssteuer);

  for (let iter = 0; iter < MAX_SALE_CONVERGENCE_ITERATIONS; iter++) {
    const verkaufIter = verkaufeEtfLotsSteueroptimal(etfLotsNachWachstum, etfVerkauf, sortierteLotIndizes);
    const realisierterEtfErtragIter = verkaufIter.etfGewinn;
    const vorabpauschaleIter = berechneVorabpauschaleNachEtfVerkauf(vorabpauschaleBrutto, realisierterEtfErtragIter);
    const vorabpauschalesteuerIter = berechneVorabpauschalesteuer(
      vorabpauschaleIter,
      TEILFREISTELLUNG_AKTIEN_GMBH,
      gmbhSteuerGesamt,
      0,
      holdingSteuerfreibetrag
    );
    const etfVerkaufssteuerIter = berechneEtfVerkaufssteuer(
      realisierterEtfErtragIter,
      TEILFREISTELLUNG_AKTIEN_GMBH,
      gmbhSteuerGesamt,
      0,
      holdingSteuerfreibetrag
    );

    const gewinnNachBetriebsausgabenIter = gewinnBasisOhneEtf + realisierterEtfErtragIter;
    const { versteuerterGewinn: versteuerterGewinnIter } = berechneVerlustvortragAnrechnung(
      gewinnNachBetriebsausgabenIter,
      verlustvortrag
    );
    const gmbhSteuerIter = versteuerterGewinnIter > 0 ? versteuerterGewinnIter * gmbhSteuerGesamt : 0;

    const benoetigterVerkauf = Math.min(
      etfNachWachstum,
      Math.max(0, nettoAbflussOhneVerkaufssteuer + vorabpauschalesteuerIter + gmbhSteuerIter + etfVerkaufssteuerIter)
    );
    if (Math.abs(benoetigterVerkauf - etfVerkauf) < SALE_CONVERGENCE_THRESHOLD) {
      etfVerkauf = benoetigterVerkauf;
      break;
    }
    etfVerkauf = benoetigterVerkauf;
  }

  const verkauf = verkaufeEtfLotsSteueroptimal(etfLotsNachWachstum, etfVerkauf, sortierteLotIndizes);
  const einstandswertVerkauft = verkauf.etfEinstandswertVerkauft;
  const realisierterEtfErtrag = verkauf.etfGewinn;
  const vorabpauschale = berechneVorabpauschaleNachEtfVerkauf(vorabpauschaleBrutto, realisierterEtfErtrag);
  const vorabpauschalesteuer = berechneVorabpauschalesteuer(
    vorabpauschale,
    TEILFREISTELLUNG_AKTIEN_GMBH,
    gmbhSteuerGesamt,
    0,
    holdingSteuerfreibetrag
  );
  const etfVerkaufssteuer = berechneEtfVerkaufssteuer(
    realisierterEtfErtrag,
    TEILFREISTELLUNG_AKTIEN_GMBH,
    gmbhSteuerGesamt,
    0,
    holdingSteuerfreibetrag
  );

  const gewinnNachBetriebsausgaben = gewinnBasisOhneEtf + realisierterEtfErtrag;
  const {
    versteuerterGewinn,
    verlustVortragGenutzt,
    neuerVerlustvortrag,
  } = berechneVerlustvortragAnrechnung(gewinnNachBetriebsausgaben, verlustvortrag);

  const gmbhSteuer = versteuerterGewinn > 0 ? versteuerterGewinn * gmbhSteuerGesamt : 0;
  const gmbhSteuerKst = versteuerterGewinn > 0 ? versteuerterGewinn * kstGesamt : 0;
  const gmbhSteuerGewSt = versteuerterGewinn > 0 ? versteuerterGewinn * gewerbesteuer : 0;

  return {
    etfVerkauf,
    lots: verkauf.lots,
    einstandswertVerkauft,
    realisierterEtfErtrag,
    vorabpauschale,
    vorabpauschalesteuer,
    etfVerkaufssteuer,
    gewinnNachBetriebsausgaben,
    versteuerterGewinn,
    verlustVortragGenutzt,
    neuerVerlustvortrag,
    gmbhSteuer,
    gmbhSteuerKst,
    gmbhSteuerGewSt,
  };
}

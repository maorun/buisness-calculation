import { Steuerjahr, getSteuerjahrParameter } from "../../parameters";
import { berechneAbgeltungssteuerSatz, berechneKirchensteuer, berechneSoli } from "../steuer";

export type AusschuettungVerfahren = "auto" | "abgeltung" | "teileinkuenfte";

/**
 * Tax on Gewinnausschüttung (profit distribution from GmbH to shareholder).
 */
export function berechneGewinnausschuettungsteuer(
  ausschuettung: number,
  persönlicherSteuersatz: number = 0.42,
  steuerjahr?: Steuerjahr,
  kirchensteuerSatz: number = 0,
  verfahren: AusschuettungVerfahren = "auto"
): { steuer: number; methode: string } {
  const abgeltungssteuer = ausschuettung * berechneAbgeltungssteuerSatz(kirchensteuerSatz);

  const teileinkuenfte = ausschuettung * 0.6 * persönlicherSteuersatz;
  const teileinkuenfteSoli = berechneSoli(teileinkuenfte, steuerjahr);
  const teileinkuenfteKist = berechneKirchensteuer(teileinkuenfte, kirchensteuerSatz);
  const teileinkuenfteGesamt = teileinkuenfte + teileinkuenfteSoli + teileinkuenfteKist;

  if (verfahren === "abgeltung") {
    return { steuer: abgeltungssteuer, methode: "Abgeltungssteuer" };
  }
  if (verfahren === "teileinkuenfte") {
    return { steuer: teileinkuenfteGesamt, methode: "Teileinkünfteverfahren" };
  }

  if (abgeltungssteuer <= teileinkuenfteGesamt) {
    return { steuer: abgeltungssteuer, methode: "Abgeltungssteuer" };
  }
  return { steuer: teileinkuenfteGesamt, methode: "Teileinkünfteverfahren" };
}

/**
 * Net dividend after GmbH has already paid Körperschaftsteuer (KSt) and
 * after shareholder pays dividend tax.
 */
export function berechneNettoAusschuettung(
  gewinnVorKSt: number,
  kstRate: number = 0.15825,
  steuerjahr?: Steuerjahr,
  persönlicherSteuersatz: number = 0.42,
  holdingSteuerfreibetrag: number = 0,
  kirchensteuerSatz: number = 0,
  verfahren: AusschuettungVerfahren = "auto",
  beteiligungsquoteProzent: number = 100
): { nettoAusschuettung: number; kstSteuer: number; ausschuettungsteuer: number } {
  const effektiveHoldingSteuerfreibetrag =
    beteiligungsquoteProzent < 10
      ? 0
      : Math.max(0, Math.min(1, holdingSteuerfreibetrag));
  const effektiveKstRate = kstRate * (1 - effektiveHoldingSteuerfreibetrag);
  const kstSteuer = gewinnVorKSt * effektiveKstRate;
  const ausschuettung = gewinnVorKSt - kstSteuer;
  const { steuer: ausschuettungsteuer } = berechneGewinnausschuettungsteuer(
    ausschuettung,
    persönlicherSteuersatz,
    steuerjahr,
    kirchensteuerSatz,
    verfahren
  );
  const nettoAusschuettung = ausschuettung - ausschuettungsteuer;
  return { nettoAusschuettung, kstSteuer, ausschuettungsteuer };
}

/**
 * Calculates how much annual gross salary can still be paid before the
 * shareholder's taxable salary + interest reaches the Midijob ceiling.
 */
export function berechneRestlichesMidijobGehalt(
  zinsen: number,
  jahreslimit?: number,
  steuerjahr?: Steuerjahr
): number {
  const limit = jahreslimit ?? getSteuerjahrParameter(steuerjahr).midijobJahrMax;
  return Math.max(0, limit - Math.max(0, zinsen));
}

/**
 * Calculates the flexible principal withdrawal needed to close a yearly
 * Zielnetto gap after salary, interest and any distribution have been counted.
 */
export function berechneFlexibleTilgung(
  zielnetto: number,
  konsumVorTilgung: number,
  restdarlehen: number
): number {
  if (zielnetto <= 0 || restdarlehen <= 0) return 0;
  const lueckeZumZielnetto = Math.max(0, zielnetto - konsumVorTilgung);
  return Math.min(lueckeZumZielnetto, restdarlehen);
}

/**
 * Caps the requested gross salary to what the GmbH can actually fund in the current year
 * (after fixed outflows and considering that higher salary reduces corporate taxes).
 */
export function berechneMaxBezahlbaresBruttoGehalt(
  angefordertesBruttoGehalt: number,
  verfuegbaresFirmenkapital: number,
  fixeAuszahlungenOhneGehalt: number,
  steuerpflichtigerGewinnVorGehalt: number,
  gmbhSteuerGesamt: number
): number {
  const bruttoNorm = Math.max(0, angefordertesBruttoGehalt);
  const budgetNachFixkosten = verfuegbaresFirmenkapital - fixeAuszahlungenOhneGehalt;
  if (budgetNachFixkosten <= 0) return 0;

  const steuerRate = Math.max(0, Math.min(1, gmbhSteuerGesamt));
  const gewinnVorGehalt = Math.max(0, steuerpflichtigerGewinnVorGehalt);
  const grenzeOhneGmbhSteuer = gewinnVorGehalt;

  let maxBezahlbar: number;
  if (budgetNachFixkosten >= grenzeOhneGmbhSteuer) {
    maxBezahlbar = budgetNachFixkosten;
  } else {
    const divisor = 1 - steuerRate;
    maxBezahlbar = divisor > 0
      ? (budgetNachFixkosten - (steuerRate * gewinnVorGehalt)) / divisor
      : 0;
    maxBezahlbar = Math.min(maxBezahlbar, grenzeOhneGmbhSteuer);
  }

  return Math.max(0, Math.min(bruttoNorm, maxBezahlbar));
}

export function berechneDarlehensAuszahlung(
  restschuld: number,
  zinssatzPercent: number,
  verbleibendeJahre: number,
  tilgungsrateJaehrlich: number = 0
): { zinsertragBrutto: number; tilgungsanteil: number; gesamtauszahlungBrutto: number } {
  const normalizedRestschuld = Math.max(0, restschuld);
  const normalizedZinssatz = Math.max(0, zinssatzPercent);
  const normalizedVerbleibendeJahre = Math.max(1, verbleibendeJahre);
  const normalizedTilgungsrate = Math.max(0, tilgungsrateJaehrlich);

  if (normalizedRestschuld === 0) {
    return { zinsertragBrutto: 0, tilgungsanteil: 0, gesamtauszahlungBrutto: 0 };
  }

  const zinsertragBrutto = normalizedRestschuld * (normalizedZinssatz / 100);
  const tilgungsanteilLinear = normalizedRestschuld / normalizedVerbleibendeJahre;
  const tilgungsanteil = normalizedTilgungsrate > 0
    ? Math.min(normalizedRestschuld, normalizedTilgungsrate)
    : tilgungsanteilLinear;
  return {
    zinsertragBrutto,
    tilgungsanteil,
    gesamtauszahlungBrutto: zinsertragBrutto + tilgungsanteil,
  };
}

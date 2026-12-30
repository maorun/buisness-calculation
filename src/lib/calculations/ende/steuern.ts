import { Steuerjahr, getSteuerjahrParameter } from "../../parameters";
import {
  berechneAbgeltungssteuerSatz,
  berechneEinkommensteuerMitSplitting,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneKirchensteuer,
  berechneSoliMitSplitting,
  getGrundfreibetrag,
} from "../steuer";

export type AusschuettungVerfahren = "auto" | "abgeltung" | "teileinkuenfte";

/**
 * Tax on Gewinnausschüttung (profit distribution from GmbH to shareholder).
 */
export function berechneGewinnausschuettungsteuer(
  ausschuettung: number,
  persönlicherSteuersatz: number = 0.42,
  steuerjahr?: Steuerjahr,
  kirchensteuerSatz: number = 0,
  verfahren: AusschuettungVerfahren = "auto",
  zusammenveranlagung: boolean = false,
  sonstigeEinkuenfte?: number
): { steuer: number; methode: string } {
  const abgeltungssteuer = ausschuettung * berechneAbgeltungssteuerSatz(kirchensteuerSatz);

  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  const steuerpflichtigTeileinkuenfte = ausschuettung * 0.6;
  let teileinkuenfte: number;
  if (sonstigeEinkuenfte !== undefined) {
    const gesamtZvE = Math.max(0, sonstigeEinkuenfte) + steuerpflichtigTeileinkuenfte;
    if (gesamtZvE <= grundfreibetrag) {
      teileinkuenfte = 0;
    } else {
      const steuerbarerAnteil = Math.max(0, gesamtZvE - Math.max(grundfreibetrag, sonstigeEinkuenfte));
      teileinkuenfte = Math.min(steuerpflichtigTeileinkuenfte, steuerbarerAnteil) * persönlicherSteuersatz;
    }
  } else {
    teileinkuenfte = steuerpflichtigTeileinkuenfte * persönlicherSteuersatz;
  }
  const teileinkuenfteSoli = berechneSoliMitSplitting(teileinkuenfte, steuerjahr, zusammenveranlagung);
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
  beteiligungsquoteProzent: number = 100,
  zusammenveranlagung: boolean = false,
  sonstigeEinkuenfte?: number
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
    verfahren,
    zusammenveranlagung,
    sonstigeEinkuenfte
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

/**
 * Solves for the maximum gross payout mix (GF salary + loan interest + Teileinkünfte dividend)
 * that keeps taxable personal income at or below Grundfreibetrag (0 € ESt and 0 € Soli).
 */
export function berechneGrundfreibetragZeroTaxPayout(
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false,
  andereEinkuenfte: number = 0
): {
  grundfreibetrag: number;
  verbleibenderFreibetrag: number;
  maxBruttoGehaltUndZinsen: number;
  maxTeileinkuenfteAusschuettung: number;
} {
  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  const verbleibenderFreibetrag = Math.max(0, grundfreibetrag - Math.max(0, andereEinkuenfte));
  return {
    grundfreibetrag,
    verbleibenderFreibetrag,
    maxBruttoGehaltUndZinsen: verbleibenderFreibetrag,
    maxTeileinkuenfteAusschuettung: verbleibenderFreibetrag / 0.6,
  };
}

/**
 * Maximum annual gross dividend with 0 € personal tax under Teileinkünfteverfahren
 * (§ 3 Nr. 40 + § 32d Abs. 2 Nr. 3 EStG) given other taxable income.
 */
export function berechneMaxSteuerfreieAusschuettungTeileinkuenfte(
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false,
  sonstigeEinkuenfte: number = 0
): number {
  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  return Math.max(0, grundfreibetrag - Math.max(0, sonstigeEinkuenfte)) / 0.6;
}

export interface GehaltEffizienzPunkt {
  label: string;
  bruttoGehalt: number;
  einkommensteuer: number;
  soli: number;
  gkv: number;
  netto: number;
  gesamtAbgabenQuoteProzent: number;
}

/**
 * Evaluates net-to-gross efficiency points across 0 €, Minijob, Grundfreibetrag,
 * and Midijob limits, identifying the 0 %-tax salary sweet spot.
 */
export function berechneGehaltEffizienzPunkte(
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false,
  anzahlKinder?: number
): {
  punkte: GehaltEffizienzPunkt[];
  sweetSpot: GehaltEffizienzPunkt;
} {
  const params = getSteuerjahrParameter(steuerjahr);
  const grundfreibetrag = getGrundfreibetrag(steuerjahr, zusammenveranlagung);
  const kandidaten: { label: string; brutto: number }[] = [
    { label: "0 € (Kein Gehalt)", brutto: 0 },
    { label: "Minijob-Grenze", brutto: params.midijobJahrMin },
    { label: "Grundfreibetrag (0 % ESt)", brutto: grundfreibetrag },
    { label: "Midijob-Obergrenze", brutto: params.midijobJahrMax },
  ];

  const punkte: GehaltEffizienzPunkt[] = kandidaten.map(({ label, brutto }) => {
    const est = berechneEinkommensteuerMitSplitting(brutto, steuerjahr, zusammenveranlagung);
    const soli = berechneSoliMitSplitting(est, steuerjahr, zusammenveranlagung);
    const gkv = berechneGesetzlicheKrankenversicherungBeitrag(
      brutto,
      undefined,
      undefined,
      steuerjahr,
      anzahlKinder
    );
    const netto = Math.max(0, brutto - est - soli - gkv);
    const quote = brutto > 0 ? ((est + soli + gkv) / brutto) * 100 : 0;
    return {
      label,
      bruttoGehalt: brutto,
      einkommensteuer: est,
      soli,
      gkv,
      netto,
      gesamtAbgabenQuoteProzent: Number(quote.toFixed(2)),
    };
  });

  const positive = punkte.filter((p) => p.bruttoGehalt > 0);
  const sweetSpot = positive.reduce(
    (best, cur) =>
      cur.einkommensteuer === 0 && cur.netto > best.netto ? cur : best,
    positive[0] ?? punkte[0]
  );

  return { punkte, sweetSpot };
}

/**
 * Computes maximum 0-EUR-tax dividend payout during a zero-income sabbatical year
 * using the Teileinkünfteverfahren + Grundfreibetrag.
 */
export function berechneSabbaticalNullSteuerAusschuettung(
  steuerjahr?: Steuerjahr,
  zusammenveranlagung: boolean = false
): {
  bruttoAusschuettung: number;
  steuer: number;
  nettoAuszahlung: number;
} {
  const bruttoAusschuettung = berechneMaxSteuerfreieAusschuettungTeileinkuenfte(
    steuerjahr,
    zusammenveranlagung,
    0
  );
  return {
    bruttoAusschuettung,
    steuer: 0,
    nettoAuszahlung: bruttoAusschuettung,
  };
}

/**
 * Calculates additional voluntary GKV/PV contributions on dividend payouts
 * when the shareholder has zero or minimal salary (minimum assessment base 1,248 €/month).
 */
export function berechneFreiwilligeGkvAufAusschuettung(
  ausschuettung: number,
  gehalt: number = 0,
  steuerjahr?: Steuerjahr,
  anzahlKinder?: number
): number {
  const div = Math.max(0, ausschuettung);
  const sal = Math.max(0, gehalt);
  if (div <= 0 && sal <= 0) return 0;
  const mindestBemessungJahr = 1_248 * 12;
  const gesamtBemessung = Math.max(mindestBemessungJahr, sal + div);
  const gkvGesamt = berechneGesetzlicheKrankenversicherungBeitrag(
    gesamtBemessung,
    undefined,
    undefined,
    steuerjahr,
    anzahlKinder
  );
  const gkvGehalt =
    sal > 0
      ? berechneGesetzlicheKrankenversicherungBeitrag(
          sal,
          undefined,
          undefined,
          steuerjahr,
          anzahlKinder
        )
      : 0;
  return Math.max(0, gkvGesamt - gkvGehalt);
}

/**
 * Per-year § 32d Abs. 2 Nr. 3 EStG Günstigerprüfung: picks the minimum of Abgeltungsteuer and TEV.
 */
export function berechneGuenstigerpruefungAusschuettung(
  ausschuettung: number,
  persönlicherSteuersatz: number = 0.42,
  steuerjahr?: Steuerjahr,
  kirchensteuerSatz: number = 0,
  zusammenveranlagung: boolean = false,
  sonstigeEinkuenfte?: number
): { steuer: number; methode: string } {
  return berechneGewinnausschuettungsteuer(
    ausschuettung,
    persönlicherSteuersatz,
    steuerjahr,
    kirchensteuerSatz,
    "auto",
    zusammenveranlagung,
    sonstigeEinkuenfte
  );
}



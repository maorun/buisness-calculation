import {
  berechneAlleInvestitionsErgebnisse,
  berechneBetriebsErgebnisse,
  berechneGmbhSteuerRaten,
  berechnePrivatVergleichErgebnis,
  berechnePrivatVergleichZeitreihe,
  DEFAULT_FIRMENHANDY_CONFIG,
  DEFAULT_GEWERBESTEUER_SATZ,
  DEFAULT_KOERPERSCHAFTSTEUER_SATZ,
  DEFAULT_SOLIDARITAETSZUSCHLAG_SATZ,
  EtfLot,
  fuegeEtfLotHinzu,
} from "./betrieb";
import { berechneEndeErgebnisse } from "./ende";
import { BetriebState, EndeState, JahresErgebnis } from "../types";

const PERCENT_REFERENCE_EPSILON = 0.01;

export interface GesamtvergleichKpi {
  gmbhGesamtwert: number;
  privatGesamtwert: number;
  vorteil: number;
  vorteilProzent: number | null;
  gewinnerText: string;
  zeitraumJahre: number;
  breakEvenJahr: number | null;
  effektiveSteuerquoteProzent: number;
}

export function berechneEffektiveSteuerquote(
  betriebsErgebnisse: JahresErgebnis[],
  endeErgebnisse: JahresErgebnis[] = []
): { steuerGesamt: number; bruttogewinnGesamt: number; steuerquoteProzent: number } {
  const steuerGesamt =
    betriebsErgebnisse.reduce((s, e) => s + e.steuer, 0) +
    endeErgebnisse.reduce((s, e) => s + e.steuer, 0);
  const bruttogewinnGesamt =
    betriebsErgebnisse.reduce(
      (s, e) => s + Math.max(0, e.details.theoretischerEtfErtrag ?? 0) + Math.max(0, e.gewinn),
      0
    ) +
    endeErgebnisse.reduce(
      (s, e) => s + Math.max(0, e.details.theoretischerEtfErtrag ?? 0) + Math.max(0, e.gewinn),
      0
    );
  const steuerquoteProzent =
    bruttogewinnGesamt > 0.01
      ? Number(((steuerGesamt / bruttogewinnGesamt) * 100).toFixed(2))
      : 0;
  return { steuerGesamt, bruttogewinnGesamt, steuerquoteProzent };
}

export interface GesamtvergleichZeitreihePunkt {
  jahr: number;
  gmbh: number;
  privat: number;
}

export function formatSignedEuro(value: number): string {
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €`;
}

export function formatSignedPercent(value: number | null): string {
  if (value === null) {
    return "Privat-Vergleich = 0 €";
  }

  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} % vs. Privat`;
}

/**
 * Builds per-year override arrays for the private comparison from the Ende results.
 *
 * The loan balance (offeneDarlehenOverride) and the GF-salary withdrawal
 * (gehaltsEntnahmeOverride) are overridden for Ende years:
 * - offeneDarlehenOverride keeps the private comparison in sync with the GmbH's
 *   original bank-loan balance (critical for endfällig loans where Bereich 1
 *   settles the old loan and Bereich 2 starts a smaller one).
 * - gehaltsEntnahmeOverride applies the configured Ende salaries to every Ende
 *   year in the private comparison instead of reusing the Betrieb salary.
 *
 * The entnahmen (withdrawal amount) is intentionally NOT overridden for Ende years.  Forcing
 * the private comparison to withdraw exactly nettogewinn each year created a discontinuity
 * (kink) at the Betrieb→Ende boundary: in Betrieb years the private person reinvests a
 * sparplan surplus, but the override suddenly switches them to a large fixed withdrawal in
 * year 1 of the Ende phase.  Letting the normal sparplan logic run throughout both phases
 * eliminates this kink and gives a smooth, consistent private comparison curve.
 *
 * Note: privatDarlehenRestschuld is intentionally excluded here – the private person never
 * gave that money to a GmbH, so it remains in the private ETF rather than as a liability.
 */
function berechnePrivatVergleichOverrides(
  betriebLaufzeitJahre: number,
  endeErgebnisse: JahresErgebnis[]
): {
  entnahmenOverride: (number | undefined)[];
  offeneDarlehenOverride: (number | undefined)[];
  gehaltsEntnahmeOverride: (number | undefined)[];
} {
  const zeitraumJahre = betriebLaufzeitJahre + endeErgebnisse.length;
  const entnahmenOverride: (number | undefined)[] = new Array(zeitraumJahre).fill(undefined);
  const offeneDarlehenOverride: (number | undefined)[] = new Array(zeitraumJahre).fill(undefined);
  const gehaltsEntnahmeOverride: (number | undefined)[] = new Array(zeitraumJahre).fill(undefined);

  for (let i = 0; i < endeErgebnisse.length; i++) {
    const idx = betriebLaufzeitJahre + i;
    const e = endeErgebnisse[i];
    // Use only the GmbH's original loan (restdarlehen) as the private comparison's outstanding
    // debt. The privatDarlehen is the shareholder's own money given to the GmbH – in the private
    // comparison that capital stays in the private ETF and is not a debt.
    const restdarlehen = e.details.restdarlehen;
    offeneDarlehenOverride[idx] = restdarlehen !== undefined ? Math.max(0, restdarlehen) : 0;
    gehaltsEntnahmeOverride[idx] = Math.max(0, e.details.bruttoGehalt ?? 0);
  }

  return { entnahmenOverride, offeneDarlehenOverride, gehaltsEntnahmeOverride };
}

export function berechneGesamtvergleichKpi(
  betrieb: BetriebState,
  endeLaufzeitJahre: number,
  endeErgebnisse: JahresErgebnis[],
  betriebsErgebnisse: JahresErgebnis[]
): GesamtvergleichKpi {
  const endfaelligkeitsAbwicklungsjahre = endeErgebnisse.length > Math.max(0, endeLaufzeitJahre) ? 1 : 0;
  const zeitraumJahre = Math.max(
    1,
    Math.max(0, betrieb.laufzeitJahre) + Math.max(0, endeLaufzeitJahre) + endfaelligkeitsAbwicklungsjahre
  );
  const { entnahmenOverride, offeneDarlehenOverride, gehaltsEntnahmeOverride } = berechnePrivatVergleichOverrides(
    betrieb.laufzeitJahre,
    endeErgebnisse
  );
  const privatVergleich = berechnePrivatVergleichErgebnis(
    { ...betrieb, laufzeitJahre: zeitraumJahre },
    entnahmenOverride,
    offeneDarlehenOverride,
    gehaltsEntnahmeOverride
  );
  const letzterBetriebsstand = betriebsErgebnisse.length > 0
    ? betriebsErgebnisse[betriebsErgebnisse.length - 1]
    : undefined;
  const letzterEndeStand = endeErgebnisse.length > 0
    ? endeErgebnisse[endeErgebnisse.length - 1]
    : undefined;
  const gmbhBetriebKonsumwert = letzterBetriebsstand?.details.kumulierterKonsumwert ?? 0;
  const gmbhBetriebNettovermoegen = letzterBetriebsstand?.details.nettovermoegen ?? 0;
  const endeFirmenDarlehensverbindlichkeit = Math.max(
    0,
    letzterEndeStand?.details.firmenDarlehensverbindlichkeit ?? 0
  );
  const endeInvestitionsKreditRestschuld = Math.max(
    0,
    letzterEndeStand?.details.investitionsKreditRestschuld ?? 0
  );
  const gmbhEndeNettovermoegen = letzterEndeStand
    ? letzterEndeStand.gesamtvermoegen - endeFirmenDarlehensverbindlichkeit - endeInvestitionsKreditRestschuld
    : gmbhBetriebNettovermoegen;
  const gmbhGesamtwert =
    gmbhEndeNettovermoegen +
    gmbhBetriebKonsumwert +
    (letzterEndeStand?.details.kumulierterKonsumwert ?? 0);
  const privatGesamtwert = privatVergleich.gesamtwertMitKonsum;
  const vorteil = gmbhGesamtwert - privatGesamtwert;
  const vorteilProzent = Math.abs(privatGesamtwert) >= PERCENT_REFERENCE_EPSILON
    ? (vorteil / privatGesamtwert) * 100
    : null;
  const gewinnerText = vorteil > 0 ? "GmbH gewinnt" : vorteil < 0 ? "Privat gewinnt" : "Unentschieden";

  const zeitreihe = berechneGesamtvergleichZeitreihe(
    betrieb,
    endeLaufzeitJahre,
    endeErgebnisse,
    betriebsErgebnisse
  );
  const breakEvenJahr = berechneBreakEvenJahr(zeitreihe);
  const { steuerquoteProzent: effektiveSteuerquoteProzent } = berechneEffektiveSteuerquote(
    betriebsErgebnisse,
    endeErgebnisse
  );

  return {
    gmbhGesamtwert,
    privatGesamtwert,
    vorteil,
    vorteilProzent,
    gewinnerText,
    zeitraumJahre,
    breakEvenJahr,
    effektiveSteuerquoteProzent,
  };
}

/**
 * Returns the first year (1-based) in which total GmbH wealth equals or exceeds
 * private wealth, or `null` if the GmbH never catches up within the horizon.
 */
export function berechneBreakEvenJahr(
  zeitreihe: GesamtvergleichZeitreihePunkt[]
): number | null {
  const punkt = zeitreihe.find((p) => p.gmbh >= p.privat);
  return punkt ? punkt.jahr : null;
}

/**
 * Builds a per-year GmbH-vs-Privat wealth timeline across the full horizon
 * (Betrieb + Ende phase). The GmbH series stitches together the operating-phase
 * net worth incl. accumulated benefit consumption with the Ende-phase total
 * wealth (net of the internal shareholder loan, plus the carried-over Betrieb
 * consumption value and investment net worth). Its final value matches
 * `berechneGesamtvergleichKpi(...).gmbhGesamtwert`; the private series' final
 * value matches `privatGesamtwert`.
 *
 * Returns an empty array when the assembled GmbH series and the private series
 * do not cover the same number of years (so the caller can hide the chart
 * instead of showing misaligned data).
 */
export function berechneGesamtvergleichZeitreihe(
  betrieb: BetriebState,
  endeLaufzeitJahre: number,
  endeErgebnisse: JahresErgebnis[],
  betriebsErgebnisse: JahresErgebnis[]
): GesamtvergleichZeitreihePunkt[] {
  const endfaelligkeitsAbwicklungsjahre = endeErgebnisse.length > Math.max(0, endeLaufzeitJahre) ? 1 : 0;
  const zeitraumJahre = Math.max(
    1,
    Math.max(0, betrieb.laufzeitJahre) + Math.max(0, endeLaufzeitJahre) + endfaelligkeitsAbwicklungsjahre
  );
  const { entnahmenOverride, offeneDarlehenOverride, gehaltsEntnahmeOverride } = berechnePrivatVergleichOverrides(
    betrieb.laufzeitJahre,
    endeErgebnisse
  );
  const privatZeitreihe = berechnePrivatVergleichZeitreihe(
    { ...betrieb, laufzeitJahre: zeitraumJahre },
    entnahmenOverride,
    offeneDarlehenOverride,
    gehaltsEntnahmeOverride
  );
  const gmbhBetriebKonsumwert =
    betriebsErgebnisse.length > 0
      ? betriebsErgebnisse[betriebsErgebnisse.length - 1].details.kumulierterKonsumwert ?? 0
      : 0;

  const gmbhWerte: number[] = [
    ...betriebsErgebnisse.map(
      (e) => (e.details.nettovermoegen ?? 0) + (e.details.kumulierterKonsumwert ?? 0)
    ),
    ...endeErgebnisse.map((e) => {
      const firmenDarlehensverbindlichkeit = Math.max(
        0,
        e.details.firmenDarlehensverbindlichkeit ?? 0
      );
      const investitionsKreditRestschuld = Math.max(
        0,
        e.details.investitionsKreditRestschuld ?? 0
      );
      const gmbhEndeNettovermoegen = e.gesamtvermoegen - firmenDarlehensverbindlichkeit - investitionsKreditRestschuld;
      return gmbhEndeNettovermoegen + gmbhBetriebKonsumwert + (e.details.kumulierterKonsumwert ?? 0);
    }),
  ];

  if (gmbhWerte.length !== privatZeitreihe.length) {
    return [];
  }

  return gmbhWerte.map((gmbh, index) => ({
    jahr: index + 1,
    gmbh,
    privat: privatZeitreihe[index].gesamtwertMitKonsum,
  }));
}

export interface SensitivitaetsZelle {
  renditeDelta: number;
  etfRendite: number;
  kostenFaktor: number;
  vorteil: number;
  gmbhGesamtwert: number;
  privatGesamtwert: number;
}

export interface SensitivitaetsMatrixErgebnis {
  renditeDeltas: number[];
  kostenFaktoren: number[];
  zeilen: {
    kostenFaktor: number;
    zellen: SensitivitaetsZelle[];
  }[];
}

export function berechneSensitivitaetsMatrix(
  betrieb: BetriebState,
  ende: EndeState,
  renditeDeltas: number[] = [-2, -1, 0, 1, 2],
  kostenFaktoren: number[] = [0.8, 1.0, 1.2]
): SensitivitaetsMatrixErgebnis {
  const zeilen = kostenFaktoren.map((kostenFaktor) => {
    const zellen = renditeDeltas.map((renditeDelta) => {
      const etfRendite = Math.max(0, betrieb.etfRendite + renditeDelta);
      const variierterBetrieb: BetriebState = {
        ...betrieb,
        etfRendite,
        kosten: betrieb.kosten.map((k) => ({
          ...k,
          betrag: k.betrag * kostenFaktor,
        })),
      };
      const betriebsErgebnisse = berechneBetriebsErgebnisse(variierterBetrieb);
      const letztesBetriebsergebnis =
        betriebsErgebnisse.length > 0
          ? betriebsErgebnisse[betriebsErgebnisse.length - 1]
          : undefined;
      const lastEtfLots = letztesBetriebsergebnis?.etfLots;
      const cashReserve = letztesBetriebsergebnis?.details.cashReserve ?? 0;
      let initialEtfInput: EtfLot[] | number;
      if (lastEtfLots && lastEtfLots.length > 0) {
        initialEtfInput = lastEtfLots.map((lot) => ({ ...lot }));
        if (cashReserve > 0) {
          initialEtfInput = fuegeEtfLotHinzu(initialEtfInput, "zuzahlung", cashReserve);
        }
      } else {
        initialEtfInput = (letztesBetriebsergebnis?.details.etfWert ?? 0) + cashReserve;
      }
      const offenesDarlehen =
        letztesBetriebsergebnis?.details.offenesDarlehen ??
        Math.max(0, variierterBetrieb.darlehen.betrag);
      const aufgelaufeneZinsen = letztesBetriebsergebnis?.details.aufgelaufeneZinsen ?? 0;
      const verlustvortragBetriebEnde =
        letztesBetriebsergebnis?.details.verlustvortrag ?? 0;
      const { gmbhSteuerGesamt, kstGesamt, gewerbesteuer } = berechneGmbhSteuerRaten(
        variierterBetrieb.koerperschaftsteuerSatz ?? DEFAULT_KOERPERSCHAFTSTEUER_SATZ,
        variierterBetrieb.solidaritaetszuschlagSatz ?? DEFAULT_SOLIDARITAETSZUSCHLAG_SATZ,
        variierterBetrieb.gewerbesteuerSatz ?? DEFAULT_GEWERBESTEUER_SATZ
      );
      const investitionen = variierterBetrieb.investitionen ?? [];
      let initialInvestitionsKapitalWerte: number[] | undefined;
      let initialInvestitionsKreditRestschuldWerte: number[] | undefined;
      if (investitionen.length > 0 && variierterBetrieb.laufzeitJahre > 0) {
        const investitionsErgebnisse = berechneAlleInvestitionsErgebnisse(
          investitionen,
          variierterBetrieb.laufzeitJahre
        );
        initialInvestitionsKapitalWerte = investitionsErgebnisse.map(
          (ergebnis) =>
            ergebnis.jahreswerte[variierterBetrieb.laufzeitJahre - 1]?.kapital ?? 0
        );
        initialInvestitionsKreditRestschuldWerte = investitionsErgebnisse.map(
          (ergebnis) =>
            ergebnis.jahreswerte[variierterBetrieb.laufzeitJahre - 1]?.restschuld ?? 0
        );
      }

      const endeErgebnisse = berechneEndeErgebnisse(
        ende,
        initialEtfInput,
        offenesDarlehen,
        variierterBetrieb.darlehen.zinssatz,
        aufgelaufeneZinsen,
        variierterBetrieb.darlehen.endfaellig,
        variierterBetrieb.etfRendite,
        variierterBetrieb.kosten,
        {
          ...variierterBetrieb.benefits,
          ...ende.benefitAktiv,
        },
        {
          ...(variierterBetrieb.firmenhandy ?? DEFAULT_FIRMENHANDY_CONFIG),
          aktiv:
            ende.benefitAktiv?.firmenhandyAktiv ??
            (variierterBetrieb.firmenhandy?.aktiv ?? DEFAULT_FIRMENHANDY_CONFIG.aktiv),
        },
        gmbhSteuerGesamt,
        kstGesamt,
        gewerbesteuer,
        variierterBetrieb.steuerjahr,
        verlustvortragBetriebEnde,
        variierterBetrieb.anzahlKinder,
        investitionen,
        initialInvestitionsKapitalWerte,
        initialInvestitionsKreditRestschuldWerte
      );
      const kpi = berechneGesamtvergleichKpi(
        variierterBetrieb,
        ende.laufzeitJahre,
        endeErgebnisse,
        betriebsErgebnisse
      );
      return {
        renditeDelta,
        etfRendite,
        kostenFaktor,
        vorteil: kpi.vorteil,
        gmbhGesamtwert: kpi.gmbhGesamtwert,
        privatGesamtwert: kpi.privatGesamtwert,
      };
    });

    return {
      kostenFaktor,
      zellen,
    };
  });

  return {
    renditeDeltas,
    kostenFaktoren,
    zeilen,
  };
}


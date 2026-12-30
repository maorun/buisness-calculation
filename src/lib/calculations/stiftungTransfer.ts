import { getSteuerjahrParameter } from "../parameters";
import { BetriebState, EndeState, JahresErgebnis } from "../types";
import { GesamtvergleichKpi } from "./gesamtvergleich";

export const FAMILY_FOUNDATION_URL = "https://family-foundation.vercel.app";

export interface FamilyFoundationTransferPayload {
  source: "buisness-calculation";
  initialCapital: number;
  etfReturnRate: number;
  inflationRate: number;
  etfBasisInterestRate: number;
  saverAllowance: number;
  projectionYears: number;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function toFiniteNonNegative(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, value);
}

/**
 * Builds a client-side handoff payload for `maorun/family-foundation`
 * using the remaining GmbH net assets at the end of the simulation
 * together with shared return, inflation, and tax-year assumptions.
 */
export function erstelleFamilyFoundationPayload(
  betrieb: BetriebState,
  ende: EndeState,
  gesamtvergleich: Pick<GesamtvergleichKpi, "gmbhGesamtwert">,
  endeErgebnisse: JahresErgebnis[] = []
): FamilyFoundationTransferPayload {
  const letztesEnde = endeErgebnisse[endeErgebnisse.length - 1];
  const verbleibendesGmbhVermoegen =
    letztesEnde?.details.nettovermoegen ?? gesamtvergleich.gmbhGesamtwert;
  const basiszinsProzent = getSteuerjahrParameter(betrieb.steuerjahr).basiszins * 100;
  const laufzeit = Number.isFinite(ende.laufzeitJahre) ? ende.laufzeitJahre : 20;

  return {
    source: "buisness-calculation",
    initialCapital: roundTwo(toFiniteNonNegative(verbleibendesGmbhVermoegen)),
    etfReturnRate: roundTwo(toFiniteNonNegative(betrieb.etfRendite)),
    inflationRate: roundTwo(toFiniteNonNegative(betrieb.inflationsrate ?? 0)),
    etfBasisInterestRate: roundTwo(toFiniteNonNegative(basiszinsProzent)),
    saverAllowance: roundTwo(toFiniteNonNegative(betrieb.sparerpauschbetrag ?? 1000)),
    projectionYears: Math.max(1, Math.min(50, Math.round(laufzeit))),
  };
}

/**
 * Builds the `maorun/family-foundation` URL with query parameters for pre-filling
 * the foundation calculator on the client side.
 */
export function erstelleFamilyFoundationUrl(
  payload: FamilyFoundationTransferPayload,
  baseUrl: string = FAMILY_FOUNDATION_URL
): string {
  const url = new URL(baseUrl);
  url.searchParams.set("source", payload.source);
  url.searchParams.set("initialCapital", String(payload.initialCapital));
  url.searchParams.set("etfReturnRate", String(payload.etfReturnRate));
  url.searchParams.set("inflationRate", String(payload.inflationRate));
  url.searchParams.set("etfBasisInterestRate", String(payload.etfBasisInterestRate));
  url.searchParams.set("saverAllowance", String(payload.saverAllowance));
  url.searchParams.set("projectionYears", String(payload.projectionYears));
  return url.toString();
}

export interface ErbStGTransferKapazitaet {
  freibetragGesamt: number;
  steuerfreiUebertragbar: number;
  restvermoegenUeberFreibetrag: number;
  geschaetzteSchenkungsteuer: number;
}

/**
 * Computes 10-year ErbStG gift-tax allowance capacity (§ 15/16 ErbStG:
 * 400,000 € per child, 500,000 € per spouse) for tax-free share transfers.
 */
export function berechneErbStGTransferKapazitaet(
  nettovermoegen: number,
  anzahlKinder: number = 0,
  ehepartnerAktiv: boolean = false
): ErbStGTransferKapazitaet {
  const vermoegen = Math.max(0, nettovermoegen);
  const kinder = Math.max(0, Math.floor(anzahlKinder));
  const freibetragGesamt = kinder * 400_000 + (ehepartnerAktiv ? 500_000 : 0);
  const steuerfreiUebertragbar = Math.min(vermoegen, freibetragGesamt);
  const restvermoegenUeberFreibetrag = Math.max(0, vermoegen - freibetragGesamt);
  // Simplified Steuerklasse I rate (15 % average above allowance)
  const geschaetzteSchenkungsteuer =
    restvermoegenUeberFreibetrag > 0 ? restvermoegenUeberFreibetrag * 0.15 : 0;

  return {
    freibetragGesamt,
    steuerfreiUebertragbar,
    restvermoegenUeberFreibetrag,
    geschaetzteSchenkungsteuer,
  };
}

export interface ErbStGVerwaltungsvermoegenCheck {
  finanzmittelQuoteProzent: number;
  beunstigungMoeglich: boolean;
  hinweis: string;
}

/**
 * Checks whether an ETF/cash-heavy GmbH passes the § 13b Abs. 2 S. 2 ErbStG
 * 90 % Verwaltungsvermögen threshold required for 85 % / 100 % business-asset relief.
 */
export function pruefeErbStGVerwaltungsvermoegen(
  etfUndCashWert: number,
  produktivesBetriebsvermoegen: number
): ErbStGVerwaltungsvermoegenCheck {
  const finanz = Math.max(0, etfUndCashWert);
  const produktiv = Math.max(0, produktivesBetriebsvermoegen);
  const gesamt = finanz + produktiv;
  if (gesamt <= 0) {
    return {
      finanzmittelQuoteProzent: 0,
      beunstigungMoeglich: true,
      hinweis: "Kein relevantes Vermögen vorhanden.",
    };
  }
  const finanzmittelQuoteProzent = (finanz / gesamt) * 100;
  const beunstigungMoeglich = finanzmittelQuoteProzent < 90;
  return {
    finanzmittelQuoteProzent,
    beunstigungMoeglich,
    hinweis: beunstigungMoeglich
      ? "Finanzmittelquote unter 90 %: § 13a/13b ErbStG Verschonung grundsätzlich prüfbar."
      : "Achtung (§ 13b Abs. 2 S. 2 ErbStG): Finanzmittel/ETFs >= 90 % des Gesamtvermögens — keine Begünstigung als Betriebsvermögen.",
  };
}



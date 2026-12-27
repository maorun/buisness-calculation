"use client";

import React from "react";
import {
  DEFAULT_GF_GEHALT_BETRIEB,
  DEFAULT_SPARERPAUSCHBETRAG,
  TEILFREISTELLUNG_AKTIEN_PRIVAT,
  berechnePrivatVergleichErgebnis,
  berechnePrivatVergleichZeitreihe,
  berechneRealwert,
} from "@/lib/calculations/betrieb";
import {
  berechneGesamtvergleichKpi,
  formatSignedEuro,
  formatSignedPercent,
} from "@/lib/calculations/gesamtvergleich";
import { BetriebState, EndeState, JahresErgebnis } from "@/lib/types";
import { JahresUebersicht } from "../JahresUebersicht";
import { VergleichsDiagramm } from "../VergleichsDiagramm";

const RECOMMENDED_MIN_LAUFZEIT_JAHRE = 12;
const HIGH_ZINSSATZ_THRESHOLD = 3;
const STEUER_EQUALITY_THRESHOLD = 0.01;
const DEFAULT_GMBH_VORSCHLAG =
  "Laufzeit verlängern, Kostenstruktur straffen und Entnahmen reduzieren, um den ETF-Bestand länger wachsen zu lassen.";

interface BetriebErgebnisSectionProps {
  betrieb: BetriebState;
  ende: EndeState;
  ergebnisse: JahresErgebnis[];
  endeErgebnisse: JahresErgebnis[];
  kapitalertragsteuerSatz: number;
}

export function BetriebErgebnisSection({
  betrieb,
  ende,
  ergebnisse,
  endeErgebnisse,
  kapitalertragsteuerSatz,
}: BetriebErgebnisSectionProps) {
  const privatVergleich = React.useMemo(
    () => berechnePrivatVergleichErgebnis(betrieb),
    [betrieb]
  );
  const privatZeitreihe = React.useMemo(
    () => berechnePrivatVergleichZeitreihe(betrieb),
    [betrieb]
  );

  const erstesJahrDetails = ergebnisse[0]?.details;
  const letztesJahrDetails = ergebnisse[ergebnisse.length - 1]?.details;
  const nettovermoegenStart = Math.max(0, betrieb.startkapital);
  const letztesJahrNettovermoegen = letztesJahrDetails?.nettovermoegen ?? nettovermoegenStart;
  const gmbhAnfangskapital = Math.max(0, betrieb.startkapital) + Math.max(0, betrieb.darlehen.betrag);
  const gmbhKumulierterEtfVerkauf = ergebnisse.reduce(
    (sum, ergebnis) => sum + (ergebnis.details.etfVerkauf ?? 0),
    0
  );
  const gmbhVerbleibenderEtfWert = letztesJahrDetails?.etfWert ?? gmbhAnfangskapital;
  const gmbhEndwert = gmbhKumulierterEtfVerkauf + gmbhVerbleibenderEtfWert;
  const gmbhKumulierterKonsumwert = letztesJahrDetails?.kumulierterKonsumwert ?? 0;
  const gmbhGesamtwertMitKonsum = letztesJahrNettovermoegen + gmbhKumulierterKonsumwert;
  const differenzVergleich = gmbhGesamtwertMitKonsum - privatVergleich.gesamtwertMitKonsum;
  const endwertDifferenzOhneKonsum =
    letztesJahrNettovermoegen - (privatVergleich.endwert + privatVergleich.investitionsNettovermoegen);
  const gmbhSteuernKumuliert = ergebnisse.reduce((sum, ergebnis) => sum + ergebnis.steuer, 0);
  const steuerDifferenz = gmbhSteuernKumuliert - privatVergleich.kumulierteSteuern;
  const verkaufsDifferenz = gmbhKumulierterEtfVerkauf - privatVergleich.kumulierterEtfVerkauf;
  const konsumDifferenz = gmbhKumulierterKonsumwert - privatVergleich.kumulierterKonsumwert;
  const restEtfDifferenz = gmbhVerbleibenderEtfWert - privatVergleich.verbleibenderEtfWert;

  const gmbhZeitreihe = ergebnisse.reduce<{
    jahr: number;
    kumulierterEtfVerkauf: number;
    gesamtwertMitKonsum: number;
  }[]>((acc, ergebnis) => {
    const kumulierterEtfVerkauf =
      (acc[acc.length - 1]?.kumulierterEtfVerkauf ?? 0) + (ergebnis.details.etfVerkauf ?? 0);
    const kumulierterKonsumwert = ergebnis.details.kumulierterKonsumwert ?? 0;
    return [
      ...acc,
      {
        jahr: ergebnis.jahr,
        kumulierterEtfVerkauf,
        gesamtwertMitKonsum: (ergebnis.details.nettovermoegen ?? 0) + kumulierterKonsumwert,
      },
    ];
  }, []);

  const breakEvenBerechenbar =
    gmbhZeitreihe.length > 0 && gmbhZeitreihe.length === privatZeitreihe.length;
  const breakEvenJahr = (() => {
    if (!breakEvenBerechenbar) {
      return null;
    }
    const index = gmbhZeitreihe.findIndex((gmbhJahr, i) => {
      return gmbhJahr.gesamtwertMitKonsum >= privatZeitreihe[i].gesamtwertMitKonsum;
    });
    return index >= 0 ? gmbhZeitreihe[index].jahr : null;
  })();

  const inflationsrate = betrieb.inflationsrate ?? 2;
  const realwerteAnzeigen = betrieb.realwerteAnzeigen ?? false;

  const diagrammPunkte = React.useMemo(
    () =>
      breakEvenBerechenbar
        ? privatZeitreihe.map((privatJahr, index) => {
            const nominalGmbh = gmbhZeitreihe[index].gesamtwertMitKonsum;
            const nominalPrivat = privatJahr.gesamtwertMitKonsum;
            const jahre = privatJahr.jahr;
            return {
              jahr: privatJahr.jahr,
              gmbh: realwerteAnzeigen ? berechneRealwert(nominalGmbh, inflationsrate, jahre) : nominalGmbh,
              privat: realwerteAnzeigen ? berechneRealwert(nominalPrivat, inflationsrate, jahre) : nominalPrivat,
            };
          })
        : [],
    [breakEvenBerechenbar, privatZeitreihe, gmbhZeitreihe, realwerteAnzeigen, inflationsrate]
  );

  const lohntSichGmbH = differenzVergleich > 0;
  const kennzahlProzent = privatVergleich.gesamtwertMitKonsum !== 0
    ? (differenzVergleich / privatVergleich.gesamtwertMitKonsum) * 100
    : null;
  const treiberBasiswert = Math.abs(differenzVergleich);
  const topTreiber = [
    {
      id: "steuer",
      label: "Steuerlast",
      impact: -steuerDifferenz,
      description: steuerDifferenz <= 0 ? "GmbH zahlt weniger Gesamtsteuer" : "GmbH zahlt mehr Gesamtsteuer",
    },
    {
      id: "verkauf",
      label: "ETF-Verkäufe",
      impact: -verkaufsDifferenz,
      description: verkaufsDifferenz <= 0 ? "GmbH muss weniger ETF verkaufen" : "GmbH muss mehr ETF verkaufen",
    },
    {
      id: "rest",
      label: "Verbleibender ETF-Bestand",
      impact: restEtfDifferenz,
      description: restEtfDifferenz >= 0 ? "GmbH hält mehr Restvermögen im ETF" : "Privat hält mehr Restvermögen im ETF",
    },
    {
      id: "konsum",
      label: "Konsum-/Benefit-Wert",
      impact: konsumDifferenz,
      description: konsumDifferenz >= 0 ? "GmbH liefert höheren Konsumwert" : "Privat liefert höheren Konsumwert",
    },
  ]
    .map((treiber) => ({
      ...treiber,
      impactPercent: treiberBasiswert > 0 ? (Math.abs(treiber.impact) / treiberBasiswert) * 100 : 0,
    }))
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, 4);

  const gmbhVorschlaege = [
    ...(betrieb.laufzeitJahre < RECOMMENDED_MIN_LAUFZEIT_JAHRE
      ? ["Längere Laufzeit prüfen: Mit mehr Jahren kann der Steuer- und Zinseszinseffekt der GmbH stärker wirken."]
      : []),
    ...((betrieb.simulierterGewinn ?? 0) < (erstesJahrDetails?.betriebsausgabenGesamt ?? 0)
      ? ["Operativen Gewinn steigern oder fixe Kosten senken, damit weniger ETF-Verkäufe zur Kostendeckung nötig sind."]
      : []),
    ...((betrieb.geschaeftsfuehrergehalt ?? DEFAULT_GF_GEHALT_BETRIEB) > 0
      ? ["GF-Gehalt und Entnahmen prüfen: Mehr Kapital in der GmbH belassen verbessert oft den Endwert."]
      : []),
    ...(betrieb.darlehen.zinssatz > HIGH_ZINSSATZ_THRESHOLD
      ? ["Darlehenskonditionen optimieren (insb. Zinssatz), um laufende Liquiditäts- und Steuerbelastung zu reduzieren."]
      : []),
    ...(gmbhKumulierterEtfVerkauf > privatVergleich.kumulierterEtfVerkauf
      ? ["Liquiditätsplanung schärfen (Cash-Zuschuss, Kostenstruktur), damit die GmbH seltener ETF-Anteile verkaufen muss."]
      : []),
  ].slice(0, 4);

  let gewinnerText = "Unentschieden";
  if (differenzVergleich > 0) {
    gewinnerText = "GmbH gewinnt";
  } else if (differenzVergleich < 0) {
    gewinnerText = "Privat gewinnt";
  }

  const gesamtvergleich = berechneGesamtvergleichKpi(betrieb, ende.laufzeitJahre, endeErgebnisse, ergebnisse);
  const overlayGewinner = differenzVergleich >= 0 ? "GmbH" : "Privat";
  const overlayProzent = kennzahlProzent === null
    ? "nicht berechenbar"
    : `${kennzahlProzent >= 0 ? "+" : "-"}${Math.abs(kennzahlProzent).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
  const overlayGesamtProzent = formatSignedPercent(gesamtvergleich.vorteilProzent);
  const formatEuro = (value: number) => `${value.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €`;
  const formatEuroDelta = (value: number) => `${value >= 0 ? "+" : "-"} ${Math.abs(value).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €`;
  const formatPercentSigned = (value: number) =>
    `${value >= 0 ? "+" : "-"} ${Math.abs(value).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;

  return (
    <>
      {/* Results */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <JahresUebersicht ergebnisse={ergebnisse} title="Jahresergebnisse Betriebsphase" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">Entscheidungsfläche: Lohnt sich die GmbH?</h3>
        <div className={`rounded-lg border p-3 ${lohntSichGmbH ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}`}>
          <p className={`text-sm font-bold ${lohntSichGmbH ? "text-green-800" : "text-orange-800"}`}>
            {lohntSichGmbH ? "Ja – die GmbH liegt vorne" : "Noch nicht – aktuell liegt Privat vorne"}
          </p>
          <p className={`text-xs mt-1 ${lohntSichGmbH ? "text-green-700" : "text-orange-700"}`}>
            Kennzahl „Lohnt sich die GmbH?“: {kennzahlProzent === null
              ? "Nicht berechenbar (Privat-Gesamtwert = 0 €)"
              : `${kennzahlProzent >= 0 ? "+" : ""}${kennzahlProzent.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% gegenüber Privat`}
          </p>
          <p className="text-xs text-slate-700 mt-1">
            Break-even: {!breakEvenBerechenbar
              ? "nicht berechenbar (Zeitreihen nicht vergleichbar)"
              : breakEvenJahr
                ? `ab Jahr ${breakEvenJahr}`
                : "innerhalb der gewählten Laufzeit nicht erreicht"}
          </p>
          <div className="mt-3 border-t border-current/10 pt-3">
            <p className="text-xs font-semibold text-slate-700">Gesamt-KPI inkl. Ende</p>
            <p className={`text-xs mt-1 ${gesamtvergleich.vorteil >= 0 ? "text-green-700" : "text-orange-700"}`}>
              Vorteilhaftigkeitskennzahl gesamt (Betrieb + Ende): {formatSignedEuro(gesamtvergleich.vorteil)} gegenüber Privat
            </p>
            <p className="text-xs text-slate-700 mt-1">
              {gesamtvergleich.gewinnerText} · {overlayGesamtProzent} · Zeitraum {gesamtvergleich.zeitraumJahre} Jahre
            </p>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">Wichtigste Treiber</p>
          <div className="space-y-2">
            {topTreiber.map((treiber) => (
              <div key={treiber.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <p className="text-xs font-semibold text-slate-800">{treiber.label}</p>
                <p className={`text-xs mt-0.5 ${treiber.impact >= 0 ? "text-green-700" : "text-red-700"}`}>
                  {treiber.impact >= 0 ? "+" : "-"}
                  {Math.abs(treiber.impact).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
                  <span className="text-slate-500">
                    {" · "}{Math.abs(treiber.impactPercent).toLocaleString("de-DE", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}% des Gesamtvorteils
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">{treiber.description}</p>
              </div>
            ))}
          </div>
        </div>

        {!lohntSichGmbH && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-amber-800 mb-2">Wie die GmbH gewinnen kann</p>
            <ul className="list-disc pl-4 space-y-1">
              {(gmbhVorschlaege.length > 0
                ? gmbhVorschlaege
                : [DEFAULT_GMBH_VORSCHLAG])
                .map((vorschlag) => (
                  <li key={vorschlag} className="text-xs text-amber-800">{vorschlag}</li>
                ))}
            </ul>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-2">Endvergleich Betriebsphase: GmbH vs. Privat-ETF</h3>
        <div className="text-xs text-slate-500 mb-4 space-y-1">
          <p>Vergleichslogik:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Anfangskapital = Startkapital + Darlehensbetrag</li>
            <li>Tankgutschein, Essenszuschuss und Firmenhandy werden separat als verkonsumierter Wert ausgewiesen</li>
            <li>Sparplan privat = jährlicher Cash-Zuschuss + monatlicher Darlehenszuschuss + simulierter Gewinn nach ESt/Soli minus Tankgutschein minus Essenszuschuss minus Firmenhandy</li>
            <li>In der GmbH wird der Konsumwert steuerbereinigt gezeigt (inkl. Vorsteuerabzug beim Firmenhandy)</li>
            <li>Nicht-endfällige Zinsen und GF-Gehalt werden privat über ETF-Verkäufe entnommen</li>
            <li>Privat-Steuern: Kapitalertragsteuer ({kapitalertragsteuerSatz.toLocaleString("de-DE")}%), Teilfreistellung ({(TEILFREISTELLUNG_AKTIEN_PRIVAT * 100).toLocaleString("de-DE")}%) und Sparerpauschbetrag ({(betrieb.sparerpauschbetrag ?? DEFAULT_SPARERPAUSCHBETRAG).toLocaleString("de-DE")} €/Jahr, § 20 Abs. 9 EStG)</li>
          </ul>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 space-y-1 text-xs">
            <p className="font-semibold text-blue-800">GmbH</p>
            <p className="text-blue-700">ETF-Verkäufe kumuliert: <span className="font-semibold">{gmbhKumulierterEtfVerkauf.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-blue-700">Verbleibender ETF-Wert: <span className="font-semibold">{gmbhVerbleibenderEtfWert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-blue-700">Steuern kumuliert: <span className="font-semibold">{gmbhSteuernKumuliert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-blue-700">Verkonsumierter Wert (steuerbereinigt): <span className="font-semibold">{gmbhKumulierterKonsumwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-sm font-bold text-blue-900 border-t border-blue-300 pt-1 mt-1">
              Endwert (Verkäufe + Rest-ETF): {gmbhEndwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
            <p className="text-sm font-bold text-blue-900">
              Gesamtwert inkl. Konsum: {gmbhGesamtwertMitKonsum.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 space-y-1 text-xs">
            <p className="font-semibold text-emerald-800">Privat-ETF</p>
            <p className="text-emerald-700">ETF-Verkäufe kumuliert: <span className="font-semibold">{privatVergleich.kumulierterEtfVerkauf.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-emerald-700">Verbleibender ETF-Wert: <span className="font-semibold">{privatVergleich.verbleibenderEtfWert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-emerald-700">Steuern kumuliert: <span className="font-semibold">{privatVergleich.kumulierteSteuern.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-emerald-700">Verkonsumierter Wert: <span className="font-semibold">{privatVergleich.kumulierterKonsumwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-sm font-bold text-emerald-900 border-t border-emerald-300 pt-1 mt-1">
              Endwert (Verkäufe + Rest-ETF): {privatVergleich.endwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
            <p className="text-sm font-bold text-emerald-900">
              Gesamtwert inkl. Konsum: {privatVergleich.gesamtwertMitKonsum.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-slate-300 bg-white p-3">
          <VergleichsDiagramm
            punkte={diagrammPunkte}
            breakEvenJahr={breakEvenJahr}
            inflationNote={realwerteAnzeigen ? `Realwerte (Kaufkraft, Inflation ${inflationsrate.toLocaleString("de-DE")} %)` : `Nominalwerte (Inflation: ${inflationsrate.toLocaleString("de-DE")} % p.a.)`}
          />
          {breakEvenJahr != null && diagrammPunkte.length > 0 && (
            <p className="mt-2 text-[11px] text-amber-700">
              Gestrichelte Linie: Break-even ab Jahr {breakEvenJahr} – ab hier liegt die GmbH gleichauf oder vorne.
            </p>
          )}
        </div>
        <div className="mt-4 rounded-lg border border-slate-300 bg-white p-3">
          <h4 className="text-sm font-semibold text-slate-800 mb-2">Private Rechnung pro Jahr (Vergleichsprüfung)</h4>
          <div className="mb-2 text-[11px] text-slate-600 space-y-0.5">
            <p>Sparplan netto = Cash-Zuschuss + Darlehens-Zuschuss + simulierter Gewinn netto − Konsumwert.</p>
            <p>ETF-Verkauf deckt Entnahmen vor Steuer sowie anfallende Vorabpauschale- und ETF-Verkaufssteuer.</p>
            <p>Steuer gesamt privat (kumuliert): {formatEuro(privatVergleich.kumulierteSteuern)}</p>
            <p>
              Davon Vorabpauschale: {formatEuro(privatVergleich.kumulierteVorabpauschalesteuer)}, ETF-Verkauf: {formatEuro(privatVergleich.kumulierteEtfVerkaufssteuer)}
            </p>
          </div>
          <div className="space-y-2">
            {privatZeitreihe.map((privatJahr, index) => {
              const gmbhJahr = gmbhZeitreihe[index];
              const jahrDifferenz = gmbhJahr
                ? gmbhJahr.gesamtwertMitKonsum - privatJahr.gesamtwertMitKonsum
                : null;
              const jahrDifferenzProzent = jahrDifferenz !== null && privatJahr.gesamtwertMitKonsum !== 0
                ? (jahrDifferenz / privatJahr.gesamtwertMitKonsum) * 100
                : null;
              const sparplanVorAbzug = privatJahr.jaehrlicherCashZuschuss + privatJahr.darlehensZuschussJaehrlich + privatJahr.simulierterGewinnNetto;
              const konsumAbzugQuote = sparplanVorAbzug > 0
                ? (privatJahr.konsumNutzenwert / sparplanVorAbzug) * 100
                : null;
              const vorabSteuerAnteil = privatJahr.gesamtSteuer > 0
                ? (privatJahr.vorabpauschalesteuer / privatJahr.gesamtSteuer) * 100
                : null;
              const verkaufsSteuerAnteil = privatJahr.gesamtSteuer > 0
                ? (privatJahr.etfVerkaufssteuer / privatJahr.gesamtSteuer) * 100
                : null;
              const steuerQuoteAufEtfVerkauf = privatJahr.etfVerkauf > 0
                ? (privatJahr.gesamtSteuer / privatJahr.etfVerkauf) * 100
                : null;
              const steuerDiff = Math.abs(privatJahr.vorabpauschalesteuer - privatJahr.etfVerkaufssteuer);
              const steuerTreiber = privatJahr.gesamtSteuer <= 0
                ? "keine Steuer"
                : steuerDiff < STEUER_EQUALITY_THRESHOLD
                  ? "beide gleich hoch"
                  : privatJahr.vorabpauschalesteuer > privatJahr.etfVerkaufssteuer
                    ? "Vorabpauschale"
                    : "ETF-Verkaufssteuer";
              return (
                <details key={privatJahr.jahr} className="rounded-md border border-slate-200 bg-slate-50 p-2" open={index === 0}>
                  <summary className="cursor-pointer list-none flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">Jahr {privatJahr.jahr}</span>
                    <span className={`text-xs font-semibold ${jahrDifferenz !== null && jahrDifferenz >= 0 ? "text-green-700" : "text-red-700"}`}>
                      {jahrDifferenz === null ? "Differenz: —" : `Differenz: ${formatEuroDelta(jahrDifferenz)}`}
                    </span>
                  </summary>
                  <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <ul className="space-y-1 text-[11px] text-slate-700">
                      <li><span className="font-medium">Cash-Zuschuss:</span> {formatEuro(privatJahr.jaehrlicherCashZuschuss)}</li>
                      <li><span className="font-medium">Darlehens-Zuschuss:</span> {formatEuro(privatJahr.darlehensZuschussJaehrlich)}</li>
                      <li><span className="font-medium">Gewinn netto (ESt/Soli):</span> {formatEuro(privatJahr.simulierterGewinnNetto)}</li>
                      <li><span className="font-medium">Konsumwert (Abzug):</span> - {formatEuro(privatJahr.konsumNutzenwert)}</li>
                      <li><span className="font-medium">Sparplan vor Konsumabzug:</span> {formatEuro(sparplanVorAbzug)}</li>
                      <li><span className="font-medium">Konsumabzug in %:</span> {konsumAbzugQuote === null ? "—" : formatPercentSigned(konsumAbzugQuote)}</li>
                      <li><span className="font-medium">Sparplan netto:</span> {formatEuro(privatJahr.sparplanNetto)}</li>
                    </ul>
                    <ul className="space-y-1 text-[11px] text-slate-700">
                      <li><span className="font-medium">Entnahme GF-Gehalt:</span> {formatEuro(privatJahr.gehaltsEntnahme)}</li>
                      <li><span className="font-medium">Entnahme Zinsen:</span> {formatEuro(privatJahr.zinsEntnahme)}</li>
                      <li><span className="font-medium">Entnahme Sparplan-Defizit:</span> {formatEuro(privatJahr.entnahmeAusSparplanDefizit)}</li>
                      <li><span className="font-medium">Entnahme stiller Gesellschafter:</span> {formatEuro(privatJahr.stillerGesellschafterEntnahme)}</li>
                      <li><span className="font-medium">Entnahmen vor Steuer:</span> {formatEuro(privatJahr.entnahmenVorSteuern)}</li>
                      <li><span className="font-medium">ETF-Verkauf:</span> {formatEuro(privatJahr.etfVerkauf)}</li>
                    </ul>
                    <ul className="space-y-1 text-[11px] text-slate-700">
                      <li><span className="font-medium">Vorabpauschale-Steuer:</span> {formatEuro(privatJahr.vorabpauschalesteuer)}</li>
                      <li><span className="font-medium">ETF-Verkaufssteuer:</span> {formatEuro(privatJahr.etfVerkaufssteuer)}</li>
                      <li><span className="font-medium">Steuern gesamt:</span> {formatEuro(privatJahr.gesamtSteuer)}</li>
                      <li><span className="font-medium">Anteil Vorabpauschale:</span> {vorabSteuerAnteil === null ? "—" : formatPercentSigned(vorabSteuerAnteil)}</li>
                      <li><span className="font-medium">Anteil ETF-Verkaufssteuer:</span> {verkaufsSteuerAnteil === null ? "—" : formatPercentSigned(verkaufsSteuerAnteil)}</li>
                      <li><span className="font-medium">Steuerquote auf ETF-Verkauf:</span> {steuerQuoteAufEtfVerkauf === null ? "—" : formatPercentSigned(steuerQuoteAufEtfVerkauf)}</li>
                      <li><span className="font-medium">Haupttreiber Steuer:</span> {steuerTreiber}</li>
                    </ul>
                    <ul className="space-y-1 text-[11px] text-slate-700">
                      <li><span className="font-medium">Gesamtwert Privat inkl. Konsum:</span> {formatEuro(privatJahr.gesamtwertMitKonsum)}</li>
                      <li><span className="font-medium">Gesamtwert GmbH inkl. Konsum:</span> {gmbhJahr ? formatEuro(gmbhJahr.gesamtwertMitKonsum) : "—"}</li>
                      <li className={jahrDifferenz !== null && jahrDifferenz >= 0 ? "text-green-700" : "text-red-700"}>
                        <span className="font-medium">Differenz (GmbH - Privat):</span> {jahrDifferenz === null ? "—" : formatEuroDelta(jahrDifferenz)}
                      </li>
                      <li className={jahrDifferenzProzent !== null && jahrDifferenzProzent >= 0 ? "text-green-700" : "text-red-700"}>
                        <span className="font-medium">Differenz in %:</span> {jahrDifferenzProzent === null ? "—" : formatPercentSigned(jahrDifferenzProzent)}
                      </li>
                    </ul>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
        <div className={`mt-4 rounded-lg border p-3 ${differenzVergleich >= 0 ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}`}>
          <p className={`text-sm font-bold ${differenzVergleich >= 0 ? "text-green-800" : "text-orange-800"}`}>{gewinnerText}</p>
          <p className={`text-xs mt-1 ${differenzVergleich >= 0 ? "text-green-700" : "text-orange-700"}`}>
            Differenz Gesamtwert inkl. Konsum: {Math.abs(differenzVergleich).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
          </p>
          <p className="text-xs text-slate-600 mt-2">
            Endwert-Differenz vor Konsum: {Math.abs(endwertDifferenzOhneKonsum).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €.
            Begründung: {Math.abs(steuerDifferenz).toLocaleString("de-DE", { minimumFractionDigits: 2 })} € {steuerDifferenz >= 0 ? "mehr" : "weniger"} Steuerlast in der GmbH gegenüber privat
            sowie {Math.abs(verkaufsDifferenz).toLocaleString("de-DE", { minimumFractionDigits: 2 })} € {verkaufsDifferenz >= 0 ? "mehr" : "weniger"} kumulierte ETF-Verkäufe.
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs text-slate-600">Betriebsphase</p>
            <p className={`text-sm font-bold ${differenzVergleich >= 0 ? "text-green-800" : "text-orange-800"}`}>
              {Math.abs(differenzVergleich).toLocaleString("de-DE", { minimumFractionDigits: 2 })} € mehr in {overlayGewinner}
            </p>
            <p className="text-xs text-slate-700">{overlayProzent}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-600">Gesamtvergleich Betrieb + Ende</p>
            <p className={`text-sm font-bold ${gesamtvergleich.vorteil >= 0 ? "text-green-800" : "text-orange-800"}`}>
              {formatSignedEuro(gesamtvergleich.vorteil)} Vorteil vs. Privat
            </p>
            <p className="text-xs text-slate-700">{overlayGesamtProzent}</p>
          </div>
        </div>
      </div>
    </>
  );
}

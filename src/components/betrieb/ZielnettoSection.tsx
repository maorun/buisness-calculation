"use client";

import {
  DEFAULT_GF_GEHALT_BETRIEB,
  DEFAULT_ZIELNETTO_GESELLSCHAFTER_BETRIEB,
  TEILFREISTELLUNG_AKTIEN_GMBH,
} from "@/lib/calculations/betrieb";
import { getSteuerjahrParameter } from "@/lib/parameters";
import { BetriebState, JahresErgebnis } from "@/lib/types";
import { InputField, SliderField } from "./FormFields";

interface ZielnettoSectionProps {
  betrieb: BetriebState;
  setBetrieb: (partial: Partial<BetriebState>) => void;
  ergebnisse: JahresErgebnis[];
}

export function ZielnettoSection({
  betrieb,
  setBetrieb,
  ergebnisse,
}: ZielnettoSectionProps) {
  const teilfreistellungGmbh = (TEILFREISTELLUNG_AKTIEN_GMBH * 100).toLocaleString("de-DE");
  const erstesJahrDetails = ergebnisse[0]?.details;
  const letztesJahrDetails = ergebnisse[ergebnisse.length - 1]?.details;
  const nettovermoegenStart = Math.max(0, betrieb.startkapital);
  const zielnettoInsgesamt = Math.max(
    0,
    betrieb.zielnettoGesellschafter ?? DEFAULT_ZIELNETTO_GESELLSCHAFTER_BETRIEB
  );

  const geschaeftsfuehrergehalt = erstesJahrDetails?.geschaeftsfuehrergehalt ?? 0;
  const gehaelterGesamt = erstesJahrDetails?.gehaelterGesamt ?? 0;
  const gesellschafterBruttoEinkommen = erstesJahrDetails?.gesellschafterBruttoEinkommen ?? 0;
  const gesellschafterSteuerGesamt = erstesJahrDetails?.gesellschafterSteuerGesamt ?? 0;
  const gehaelterSteuerGesamt =
    (erstesJahrDetails?.gehaelterEinkommensteuer ?? 0) + (erstesJahrDetails?.gehaelterSoli ?? 0);
  const gehaelterNetto = erstesJahrDetails?.gehaelterNetto ?? 0;
  const darlehenszinsenBrutto =
    (erstesJahrDetails?.darlehenszinsenNetto ?? 0) + (erstesJahrDetails?.darlehenszinsenSteuer ?? 0);
  const darlehenszinsenSteuer = erstesJahrDetails?.darlehenszinsenSteuer ?? 0;
  const darlehenszinsenNetto = erstesJahrDetails?.darlehenszinsenNetto ?? 0;
  const gkvBeitrag = erstesJahrDetails?.gesetzlicheKrankenversicherungBeitrag ?? 0;
  const gesellschafterNetto = erstesJahrDetails?.gesellschafterNetto ?? 0;
  const zielnettoDifferenz =
    erstesJahrDetails?.zielnettoDifferenz ?? gesellschafterNetto - zielnettoInsgesamt;

  const letztesJahrNettovermoegen = letztesJahrDetails?.nettovermoegen ?? nettovermoegenStart;
  const gmbhGesamteNettoveraenderung = letztesJahrDetails
    ? letztesJahrNettovermoegen - nettovermoegenStart
    : 0;

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-2">Zielnetto insgesamt</h3>
        <p className="text-xs text-slate-500 mb-4">
          Für den Zielabgleich zählen Netto-Darlehenszinsen plus Netto-GF-Gehalt. Das Gehalt wirkt als Betriebskosten in der GmbH.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <InputField
            label="Zielnetto insgesamt (€/Jahr)"
            value={zielnettoInsgesamt}
            onChange={(v) => setBetrieb({ zielnettoGesellschafter: Math.max(0, parseFloat(v) || 0) })}
            suffix="€/Jahr"
            hint={`Default: ${DEFAULT_ZIELNETTO_GESELLSCHAFTER_BETRIEB.toLocaleString("de-DE")} €`}
          />
          <SliderField
            label="GF-Gehalt (brutto, €/Jahr)"
            value={Math.max(0, betrieb.geschaeftsfuehrergehalt ?? DEFAULT_GF_GEHALT_BETRIEB)}
            onChange={(v) => setBetrieb({ geschaeftsfuehrergehalt: v })}
            hint={`Wird als Betriebskosten der GmbH angesetzt (Default: ${DEFAULT_GF_GEHALT_BETRIEB.toLocaleString("de-DE")} €)`}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-600">Zielabgleich (Jahr 1)</p>
            <div className="mt-2 space-y-1 text-xs text-slate-700">
              <p>GF-Gehalt brutto: <span className="font-semibold">{geschaeftsfuehrergehalt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Gehälter gesamt brutto: <span className="font-semibold">{gehaelterGesamt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Gesamteinkommen (GF + Zinsen): <span className="font-semibold">{gesellschafterBruttoEinkommen.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>ESt + Soli gesamt (progressiv): <span className="font-semibold text-red-700">− {gesellschafterSteuerGesamt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>ESt + Soli auf Gehälter: <span className="font-semibold text-red-700">− {gehaelterSteuerGesamt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Gehälter netto: <span className="font-semibold text-green-700">+ {gehaelterNetto.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Darlehenszinsen brutto: <span className="font-semibold">{darlehenszinsenBrutto.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Zusätzliche Steuer durch Darlehenszinsen: <span className="font-semibold text-red-700">− {darlehenszinsenSteuer.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p>Darlehenszinsen netto: <span className="font-semibold text-green-700">+ {darlehenszinsenNetto.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
              <p className="text-xs text-amber-700">Gesetzliche Kranken- & Pflegeversicherung (aus Netto): <span className="font-semibold text-red-700">− {gkvBeitrag.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</span></p>
            </div>
            <p className="mt-2 text-sm font-bold text-slate-800">
              Summe Netto: {gesellschafterNetto.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </p>
            <p className="text-xs text-slate-700">
              Zielnetto insgesamt: {zielnettoInsgesamt.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </p>
            <p
              className={`text-xs mt-1 font-semibold ${zielnettoDifferenz >= 0 ? "text-green-700" : "text-red-700"}`}
              aria-label={zielnettoDifferenz >= 0 ? "Zielnetto überschritten" : "Zielnetto unterschritten"}
            >
              {zielnettoDifferenz >= 0 ? "▲ Überschuss" : "▼ Fehlbetrag"}: {Math.abs(zielnettoDifferenz).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </p>
          </div>
          <div className={`rounded-lg border p-3 ${gmbhGesamteNettoveraenderung >= 0 ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
            <p className={`text-xs font-medium ${gmbhGesamteNettoveraenderung >= 0 ? "text-green-700" : "text-red-700"}`}>
              Geldentwicklung im Betrieb (Gesamt)
            </p>
            <p
              className={`mt-1 text-lg font-bold ${gmbhGesamteNettoveraenderung >= 0 ? "text-green-800" : "text-red-800"}`}
              aria-label={gmbhGesamteNettoveraenderung >= 0 ? "GmbH-Nettovermögen ist gewachsen" : "GmbH-Nettovermögen ist geschrumpft"}
            >
              {gmbhGesamteNettoveraenderung >= 0 ? "▲ Mehr" : "▼ Weniger"}
            </p>
            <p className={`text-xs mt-1 ${gmbhGesamteNettoveraenderung >= 0 ? "text-green-700" : "text-red-700"}`}>
              {Math.abs(gmbhGesamteNettoveraenderung).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Nettovermögen Start {nettovermoegenStart.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € → Jahr {betrieb.laufzeitJahre} {letztesJahrNettovermoegen.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
          </div>
        </div>
      </div>

      {/* Tax info box */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
        <p className="text-xs text-slate-500 mb-3">
          Verkäufe erfolgen steueroptimiert: Betriebsausgaben werden zuerst aus dem jährlichen Cash-Zuschuss,
          dann aus vorhandenen Cash-Reserven und erst danach aus laufenden Darlehenszuzahlungen gedeckt.
          Reicht das nicht aus, werden zuerst die ETF-Positionen mit der geringsten steuerpflichtigen stillen Reserve verkauft.
        </p>
        <p className="text-xs font-semibold text-slate-700 mb-2">📊 Steuerparameter ({getSteuerjahrParameter(betrieb.steuerjahr).jahr}) – Steuern ans Finanzamt</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-gray-600">
          <div><span className="font-medium">KSt:</span> 15,00%</div>
          <div><span className="font-medium">KSt + SolZ:</span> 15,825%</div>
          <div><span className="font-medium">GewSt:</span> ~14,00%</div>
          <div><span className="font-medium">Gesamt GmbH:</span> ~29,825%</div>
          <div><span className="font-medium">Abgeltungsteuer:</span> 25%</div>
          <div><span className="font-medium">Abg. + SolZ:</span> 26,375%</div>
          <div><span className="font-medium">Basiszins {getSteuerjahrParameter(betrieb.steuerjahr).jahr}:</span> {(getSteuerjahrParameter(betrieb.steuerjahr).basiszins * 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })}%</div>
          <div><span className="font-medium">Teilfreistellung ETF-Verkauf:</span> {teilfreistellungGmbh}%</div>
          <div><span className="font-medium">Grundfreibetrag:</span> {getSteuerjahrParameter(betrieb.steuerjahr).grundfreibetrag.toLocaleString("de-DE")} €</div>
          <div><span className="font-medium">GKV-BBG:</span> {getSteuerjahrParameter(betrieb.steuerjahr).gkvBemessungMonatMax.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Monat</div>
          <div><span className="font-medium">GKV & PV gesamt:</span> {(getSteuerjahrParameter(betrieb.steuerjahr, betrieb.anzahlKinder).gkvBeitragssatz * 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })}%</div>
          <div><span className="font-medium">Midijob-Untergrenze:</span> {getSteuerjahrParameter(betrieb.steuerjahr).midijobMonatMin.toLocaleString("de-DE")} €/Monat</div>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Der GmbH-Gewinn ergibt sich aus realisiertem ETF-Ertrag (durch Verkäufe) abzüglich Betriebskosten und Darlehenszinsen.
          Auf diesen Gewinn werden KSt + GewSt ans Finanzamt abgeführt.
          Vorabpauschale und realisierte ETF-Verkaufsgewinne werden auf konsistenter GmbH-Steuerbasis gerechnet;
          realisierte ETF-Gewinne werden dabei auf die Vorabpauschale angerechnet.
        </p>
      </div>
    </>
  );
}

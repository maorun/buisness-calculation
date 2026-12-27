"use client";

import React from "react";
import {
  GesamtvergleichKpi,
  GesamtvergleichZeitreihePunkt,
  formatSignedEuro,
  formatSignedPercent,
} from "@/lib/calculations/gesamtvergleich";
import { JahresErgebnis } from "@/lib/types";
import { VergleichsDiagramm } from "../VergleichsDiagramm";

interface GesamtvergleichTopKpiProps {
  gesamtvergleich: GesamtvergleichKpi;
  vergleichsZeitreihe: GesamtvergleichZeitreihePunkt[];
  endeVergleichsZeitreihe: GesamtvergleichZeitreihePunkt[];
  ergebnisse: JahresErgebnis[];
}

export function GesamtvergleichTopKpi({
  gesamtvergleich,
  vergleichsZeitreihe,
  endeVergleichsZeitreihe,
  ergebnisse,
}: GesamtvergleichTopKpiProps) {
  const [zeigeAufschluss, setZeigeAufschluss] = React.useState(false);
  const overlayProzentText = formatSignedPercent(gesamtvergleich.vorteilProzent);
  const gesamtBreakEvenJahr = (() => {
    const index = vergleichsZeitreihe.findIndex((punkt) => punkt.gmbh >= punkt.privat);
    return index >= 0 ? vergleichsZeitreihe[index].jahr : null;
  })();

  return (
    <div className={`rounded-xl border p-4 md:p-6 ${gesamtvergleich.vorteil >= 0 ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}`}>
      <h3 className={`font-semibold mb-1 ${gesamtvergleich.vorteil >= 0 ? "text-green-900" : "text-orange-900"}`}>
        Top-KPI: GmbH-Vorteil gesamt (Betrieb + Ende)
        <span className="sr-only">Aktueller Status: {gesamtvergleich.gewinnerText}.</span>
      </h3>
      <p className={`text-sm font-bold ${gesamtvergleich.vorteil >= 0 ? "text-green-800" : "text-orange-800"}`}>{gesamtvergleich.gewinnerText}</p>
      <p className={`text-xs mt-1 ${gesamtvergleich.vorteil >= 0 ? "text-green-700" : "text-orange-700"}`}>
        Vorteilhaftigkeitskennzahl: {formatSignedEuro(gesamtvergleich.vorteil)} gegenüber Privat
      </p>
      <p className="text-[11px] text-slate-600 mt-1">
        Relativ: {overlayProzentText}
      </p>
      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <p className="font-semibold text-blue-800">Gesamtwert GmbH (Betrieb + Ende)</p>
          <p className="text-blue-700 mt-1">{gesamtvergleich.gmbhGesamtwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="font-semibold text-emerald-800">Gesamtwert Privat (gleicher Zeitraum)</p>
          <p className="text-emerald-700 mt-1">{gesamtvergleich.privatGesamtwert.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</p>
        </div>
      </div>
      <p className="text-[11px] text-slate-600 mt-3">
        Zeitraum: {gesamtvergleich.zeitraumJahre} Jahre. Vergleichswert Privat wird über den gleichen Gesamtzeitraum simuliert.
        GmbH-Gesamtwert kombiniert Endvermögen aus der Ende-Phase mit dem kumulierten Betriebskonsumwert.
      </p>
      {vergleichsZeitreihe.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-300 bg-white p-3">
          <VergleichsDiagramm
            punkte={vergleichsZeitreihe}
            breakEvenJahr={gesamtBreakEvenJahr}
            title="Entwicklung über den Gesamtzeitraum: GmbH vs. Privat (Betrieb + Ende)"
          />
          {gesamtBreakEvenJahr != null && (
            <p className="mt-2 text-[11px] text-amber-700">
              Gestrichelte Linie: Break-even ab Jahr {gesamtBreakEvenJahr} – ab hier liegt die GmbH gleichauf oder vorne.
            </p>
          )}
        </div>
      )}
      {ergebnisse.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setZeigeAufschluss(!zeigeAufschluss)}
            className="text-xs font-medium text-slate-600 hover:text-slate-800 underline"
          >
            {zeigeAufschluss ? "▲ Jahresaufschlüsselung ausblenden" : "▼ Jahresaufschlüsselung Endphase anzeigen"}
          </button>
          {zeigeAufschluss && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="text-left px-2 py-1 border border-slate-200 whitespace-nowrap">Jahr</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">Gehalt (brutto)</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">ESt + SolZ</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">Gehalt (netto)</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">Betriebskosten</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">GmbH Gesamt-Abfluss</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">GmbH Netto-Auszahlung</th>
                    <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">Privat-Entnahme</th>
                    {endeVergleichsZeitreihe.length === ergebnisse.length && (
                      <>
                        <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">GmbH Vermögen</th>
                        <th className="text-right px-2 py-1 border border-slate-200 whitespace-nowrap">Privat Vermögen</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {ergebnisse.map((e, idx) => {
                    const punkt = endeVergleichsZeitreihe[idx];
                    const bruttoGehalt = e.details.bruttoGehalt ?? 0;
                    const einkommensteuer = e.details.einkommensteuer ?? 0;
                    const soli = e.details.soli ?? 0;
                    const estSoli = einkommensteuer + soli;
                    const nettoGehalt = e.details.nettoGehalt ?? 0;
                    const betriebskosten = e.details.betriebsausgabenGesamt ?? 0;
                    const abfluss = e.details.firmenGesamtabfluss ?? 0;
                    const bereich = e.details.bereich;
                    const fmt = (n: number) =>
                      n.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + " €";
                    return (
                      <tr key={e.jahr} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <td className="px-2 py-1 border border-slate-200 whitespace-nowrap">
                          J{e.jahr}{bereich === 1 && <span className="ml-1 text-amber-600 font-semibold">(B1)</span>}
                        </td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono">{fmt(bruttoGehalt)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-red-700">−{fmt(estSoli)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-green-700">{fmt(nettoGehalt)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-red-700">−{fmt(betriebskosten)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-red-800 font-semibold">−{fmt(abfluss)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-blue-700">{fmt(e.nettogewinn)}</td>
                        <td className="px-2 py-1 border border-slate-200 text-right font-mono text-emerald-700">{fmt(e.nettogewinn)}</td>
                        {punkt && (
                          <>
                            <td className="px-2 py-1 border border-slate-200 text-right font-mono text-blue-800">{fmt(punkt.gmbh)}</td>
                            <td className="px-2 py-1 border border-slate-200 text-right font-mono text-emerald-800">{fmt(punkt.privat)}</td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="text-[11px] text-slate-500 mt-1">
                Gehalt (brutto) und Betriebskosten werden jährlich vom GmbH-ETF abgezogen. ESt + SolZ werden auf das Gehalt fällig.
                Die GmbH Netto-Auszahlung entspricht der Privat-Entnahme: der Privatvergleich entnimmt denselben Nettobetrag aus dem privaten ETF.
                Vermögenswerte enthalten kumulierten Konsumwert (Betrieb) und aufgelaufene Netto-Auszahlungen (Ende).
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

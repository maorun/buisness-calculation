"use client";

import React from "react";
import { JahresErgebnis } from "@/lib/types";
import { BetriebBilanz } from "./jahresuebersicht/BetriebBilanz";
import { EndeBilanz } from "./jahresuebersicht/EndeBilanz";
import { formatEuro, serializeJahresErgebnisseCsv } from "./jahresuebersicht/formatters";

export { serializeJahresErgebnisseCsv };

interface JahresUebersichtProps {
  ergebnisse: JahresErgebnis[];
  title?: string;
  variant?: "betrieb";
}

export function JahresUebersicht({ ergebnisse, title, variant }: JahresUebersichtProps) {
  const [expandedJahr, setExpandedJahr] = React.useState<number | null>(null);

  if (ergebnisse.length === 0) {
    return (
      <div className="text-slate-500 text-sm text-center py-8">
        Keine Daten vorhanden
      </div>
    );
  }

  const handleExportCsv = () => {
    const csv = serializeJahresErgebnisseCsv(ergebnisse);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = variant === "betrieb" ? "jahresuebersicht-betrieb.csv" : "jahresuebersicht-ende.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        {title ? <h3 className="font-semibold text-gray-700">{title}</h3> : <span />}
        <button
          type="button"
          onClick={handleExportCsv}
          className="no-print rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          CSV exportieren
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-200 text-left text-slate-600">
              <th className="pb-2 font-medium">Jahr</th>
              <th className="pb-2 font-medium text-right">Gewinn nach Kosten (vor St.)</th>
              <th className="pb-2 font-medium text-right">Steuern (Finanzamt)</th>
              <th className="pb-2 font-medium text-right">Netto-Gewinn</th>
              <th className="pb-2 font-medium text-right">Gesamtvermögen</th>
              <th className="pb-2 w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ergebnisse.map((e) => (
              <React.Fragment key={e.jahr}>
                <tr>
                  <td className="py-2 font-medium text-gray-700">Jahr {e.jahr}</td>
                  <td className="py-2 text-right text-gray-800">{formatEuro(e.gewinn)}</td>
                  <td className="py-2 text-right text-red-600">{formatEuro(e.steuer)}</td>
                  <td className="py-2 text-right text-green-700 font-medium">
                    {formatEuro(e.nettogewinn)}
                    {"firmenNettovermoegen" in e.details && typeof e.details.bereich === "number" && e.details.bereich === 2 && (
                      <div className="text-[11px] font-normal text-green-600">
                        ({formatEuro(e.nettogewinn / 12)} / Monat)
                      </div>
                    )}
                  </td>
                  <td className="py-2 text-right font-bold text-blue-700">{formatEuro(e.gesamtvermoegen)}</td>
                  <td className="py-2 text-center">
                    <button
                      type="button"
                      className="text-xs font-medium text-slate-600 hover:text-slate-800"
                      aria-expanded={expandedJahr === e.jahr}
                      aria-controls={`jahr-details-${e.jahr}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setExpandedJahr(expandedJahr === e.jahr ? null : e.jahr);
                      }}
                    >
                      {expandedJahr === e.jahr ? "Schließen" : "Details"}
                    </button>
                  </td>
                </tr>
                {expandedJahr === e.jahr && (
                  <tr>
                    <td colSpan={6} className="pb-3 pt-1">
                      <div id={`jahr-details-${e.jahr}`} className="bg-gray-50 rounded-lg p-4 text-xs">
                        <p className="font-semibold text-gray-700 mb-3 text-sm">Jahresbilanz – Jahr {e.jahr}</p>
                        {variant === "betrieb" || "etfGewinn" in e.details
                          ? <BetriebBilanz e={e} />
                          : <EndeBilanz e={e} />
                        }
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

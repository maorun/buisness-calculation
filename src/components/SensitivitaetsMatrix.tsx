"use client";

import React, { useMemo } from "react";
import {
  berechneSensitivitaetsMatrix,
  formatSignedEuro,
} from "@/lib/calculations/gesamtvergleich";
import { useCalculatorStore } from "@/store/calculatorStore";

function formatKostenLabel(faktor: number): string {
  const prozentDelta = Math.round((faktor - 1) * 100);
  if (prozentDelta === 0) return "Basis (0 %)";
  return `${prozentDelta > 0 ? "+" : ""}${prozentDelta} % Kosten`;
}

function formatRenditeHeader(basisRendite: number, delta: number): string {
  const ziel = Math.max(0, basisRendite + delta);
  const deltaStr = delta === 0 ? "Basis" : `${delta > 0 ? "+" : ""}${delta} Pp.`;
  return `${ziel.toLocaleString("de-DE", { maximumFractionDigits: 1 })} % (${deltaStr})`;
}

export function SensitivitaetsMatrix() {
  const betrieb = useCalculatorStore((state) => state.betrieb);
  const ende = useCalculatorStore((state) => state.ende);

  const matrix = useMemo(
    () => berechneSensitivitaetsMatrix(betrieb, ende),
    [betrieb, ende]
  );

  return (
    <section
      aria-label="Sensitivitätsmatrix"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          Sensitivitätsanalyse
        </p>
        <h2 className="text-lg font-bold text-slate-900">
          GmbH-Vorteil nach ETF-Rendite &amp; Betriebskosten
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Zeigt die Veränderung des GmbH-Gesamtvorteils gegenüber der Privatanlage bei Variation der ETF-Rendite (±2 Pp.) und der laufenden Betriebskosten (±20 %).
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-3 py-2 text-left font-semibold text-slate-700">
                Betriebskosten \ ETF-Rendite
              </th>
              {matrix.renditeDeltas.map((delta) => (
                <th
                  key={delta}
                  className={`px-3 py-2 text-right font-semibold ${
                    delta === 0 ? "bg-blue-50 text-blue-900" : "text-slate-700"
                  }`}
                >
                  {formatRenditeHeader(betrieb.etfRendite, delta)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.zeilen.map((zeile) => (
              <tr
                key={zeile.kostenFaktor}
                className="border-b border-slate-100 last:border-b-0"
              >
                <th className="px-3 py-2 text-left font-medium text-slate-700 whitespace-nowrap">
                  {formatKostenLabel(zeile.kostenFaktor)}
                </th>
                {zeile.zellen.map((zelle) => {
                  const isBasis = zelle.renditeDelta === 0 && zelle.kostenFaktor === 1;
                  const toneClass =
                    zelle.vorteil > 0
                      ? "text-emerald-700"
                      : zelle.vorteil < 0
                        ? "text-rose-700"
                        : "text-slate-700";
                  return (
                    <td
                      key={`${zeile.kostenFaktor}-${zelle.renditeDelta}`}
                      className={`px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap ${toneClass} ${
                        isBasis ? "bg-blue-50/70 ring-1 ring-inset ring-blue-200" : ""
                      }`}
                    >
                      {formatSignedEuro(zelle.vorteil)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

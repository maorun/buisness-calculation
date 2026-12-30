"use client";

import React, { useMemo, useState } from "react";
import { formatSignedEuro } from "@/lib/calculations/gesamtvergleich";
import { vergleicheSzenarienMitBaseline } from "@/lib/calculations/szenarien";
import { useCalculatorStore } from "@/store/calculatorStore";

function formatDeltaProzent(value: number | null): string {
  if (value === null) {
    return "–";
  }
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} %`;
}

export function SzenarioVergleich() {
  const [name, setName] = useState("");
  const [baselineId, setBaselineId] = useState<string | undefined>(undefined);
  const [kategorieFilter, setKategorieFilter] = useState<"alle" | "zero-tax" | "etf-pur" | "holding">("alle");
  const scenarios = useCalculatorStore((state) => state.scenarios ?? []);
  const saveScenario = useCalculatorStore((state) => state.saveScenario);
  const loadScenario = useCalculatorStore((state) => state.loadScenario);
  const deleteScenario = useCalculatorStore((state) => state.deleteScenario);
  const loadPresetScenarios = useCalculatorStore((state) => state.loadPresetScenarios);
  const loadZeroTaxPresetScenarios = useCalculatorStore((state) => state.loadZeroTaxPresetScenarios);

  const vergleich = useMemo(
    () => vergleicheSzenarienMitBaseline(scenarios, baselineId),
    [scenarios, baselineId]
  );
  const gefilterterVergleich = useMemo(() => {
    if (kategorieFilter === "alle") return vergleich;
    return vergleich.filter((s) => {
      const text = `${s.id} ${s.name} ${s.beschreibung ?? ""}`.toLowerCase();
      if (kategorieFilter === "zero-tax") return text.includes("0-€") || text.includes("null-steuer");
      if (kategorieFilter === "etf-pur") return text.includes("etf-pur") || text.includes("minimal");
      if (kategorieFilter === "holding") return text.includes("holding");
      return true;
    });
  }, [vergleich, kategorieFilter]);
  const maximum = Math.max(1, ...vergleich.map((scenario) => scenario.kennzahlen.endvermoegen));

  const handleSave = () => {
    saveScenario(name);
    setName("");
  };

  return (
    <section aria-label="Szenariovergleich" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Szenariovergleich</p>
          <h2 className="text-lg font-bold text-slate-900">Baseline, konservativ, optimistisch</h2>
          <p className="mt-1 text-sm text-slate-600">Speichere Varianten und vergleiche Endvermögen, Steuerlast und Cashflow nachvollziehbar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadPresetScenarios}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Presets laden (Konservativ / Realistisch / Optimistisch)
          </button>
          <button
            type="button"
            onClick={loadZeroTaxPresetScenarios}
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            0-€-Steuer / ETF-Pur Presets laden
          </button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {[
          { id: "alle" as const, label: "Alle" },
          { id: "zero-tax" as const, label: "0-€-Steuer" },
          { id: "etf-pur" as const, label: "ETF-Pur" },
          { id: "holding" as const, label: "Holding" },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setKategorieFilter(chip.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              kategorieFilter === chip.id
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          aria-label="Name des Szenarios"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="z. B. Holding mit Reinvestition"
          className="min-w-64 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="button" onClick={handleSave} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Aktuelles Szenario speichern
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {gefilterterVergleich.map((scenario) => (
          <article
            key={scenario.id}
            className={`rounded-xl border p-3 ${
              scenario.isBaseline ? "border-blue-400 bg-blue-50/40" : "border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{scenario.name}</h3>
                  {scenario.isBaseline && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-800">
                      Baseline
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{scenario.beschreibung ?? "Gespeicherte Parameter"}</p>
              </div>
              <button type="button" onClick={() => deleteScenario(scenario.id)} aria-label={`${scenario.name} löschen`} className="text-xs text-red-700">
                Löschen
              </button>
            </div>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-2">
                <dt>Endvermögen</dt>
                <dd className="text-right font-semibold">
                  <div>{formatSignedEuro(scenario.kennzahlen.endvermoegen)}</div>
                  {scenario.delta && (
                    <div className={`text-xs font-normal ${scenario.delta.endvermoegen >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {formatSignedEuro(scenario.delta.endvermoegen)} ({formatDeltaProzent(scenario.delta.endvermoegenProzent)})
                    </div>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Steuerlast</dt>
                <dd className="text-right">
                  <div>{formatSignedEuro(scenario.kennzahlen.steuerlast)}</div>
                  {scenario.delta && (
                    <div className={`text-xs ${scenario.delta.steuerlast <= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {formatSignedEuro(scenario.delta.steuerlast)} ({formatDeltaProzent(scenario.delta.steuerlastProzent)})
                    </div>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Ø Cashflow/Jahr</dt>
                <dd className="text-right">
                  <div>{formatSignedEuro(scenario.kennzahlen.jaehrlicherCashflow)}</div>
                  {scenario.delta && (
                    <div className={`text-xs ${scenario.delta.jaehrlicherCashflow >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {formatSignedEuro(scenario.delta.jaehrlicherCashflow)} ({formatDeltaProzent(scenario.delta.jaehrlicherCashflowProzent)})
                    </div>
                  )}
                </dd>
              </div>
            </dl>
            <div className="mt-3 h-2 rounded bg-slate-100" aria-label={`Endvermögen ${scenario.name}`}>
              <div className="h-2 rounded bg-blue-500" style={{ width: `${Math.max(0, (scenario.kennzahlen.endvermoegen / maximum) * 100)}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => loadScenario(scenario.id)} className="text-sm font-semibold text-blue-700">
                Szenario laden
              </button>
              {!scenario.isBaseline && (
                <button
                  type="button"
                  onClick={() => setBaselineId(scenario.id)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Als Baseline setzen
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

"use client";

import React from "react";
import { berechneAlleInvestitionsErgebnisse } from "@/lib/calculations/betrieb";
import { BetriebState, InvestitionsPosition } from "@/lib/types";
import { InputField } from "./FormFields";

interface InvestitionenSectionProps {
  betrieb: BetriebState;
  addInvestition: (inv: Omit<InvestitionsPosition, "id">) => void;
  updateInvestition: (id: string, partial: Partial<InvestitionsPosition>) => void;
  removeInvestition: (id: string) => void;
}

export function InvestitionenSection({
  betrieb,
  addInvestition,
  updateInvestition,
  removeInvestition,
}: InvestitionenSectionProps) {
  const investitionsErgebnisse = React.useMemo(
    () => berechneAlleInvestitionsErgebnisse(betrieb.investitionen, betrieb.laufzeitJahre),
    [betrieb.investitionen, betrieb.laufzeitJahre]
  );

  const [newInvestition, setNewInvestition] = React.useState<Omit<InvestitionsPosition, "id">>({
    bezeichnung: "",
    kapital: 0,
    gewinnVerlustProJahr: 0,
    wertsteigerung: 0,
    kredit: 0,
    zinssatz: 0,
    tilgungsrateJaehrlich: 0,
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
      <h3 className="font-semibold text-gray-700 mb-2">Investitionsbereich (GmbH)</h3>
      <p className="text-xs text-slate-500 mb-4">
        Zusätzliche Investitionen der GmbH mit jährlichem Gewinn/Verlust und Kapitalwertsteigerung.
        Die Ergebnisse werden auf Basis der oben konfigurierten Laufzeit berechnet ({betrieb.laufzeitJahre} Jahre).
      </p>

      {/* Existing investments */}
      {(betrieb.investitionen ?? []).length > 0 && (
        <div className="space-y-4 mb-6">
          {(betrieb.investitionen ?? []).map((inv) => {
            const ergebnis = investitionsErgebnisse.find((e) => e.id === inv.id);
            return (
              <div key={inv.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-800">{inv.bezeichnung || "Investition"}</span>
                  <button
                    type="button"
                    onClick={() => removeInvestition(inv.id)}
                    className="text-xs text-red-600 hover:text-red-800"
                  >
                    Entfernen
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                  <InputField
                    label="Bezeichnung"
                    value={inv.bezeichnung}
                    onChange={(v) => updateInvestition(inv.id, { bezeichnung: v })}
                    type="text"
                  />
                  <InputField
                    label="Kapital (€)"
                    value={inv.kapital}
                    onChange={(v) => updateInvestition(inv.id, { kapital: parseFloat(v) || 0 })}
                    suffix="€"
                  />
                  <InputField
                    label="Gewinn/Verlust (€/Jahr)"
                    value={inv.gewinnVerlustProJahr}
                    onChange={(v) => { const n = parseFloat(v); if (!isNaN(n)) updateInvestition(inv.id, { gewinnVerlustProJahr: n }); }}
                    suffix="€/Jahr"
                    type="text"
                  />
                  <InputField
                    label="Wertsteigerung (% p.a.)"
                    value={inv.wertsteigerung}
                    onChange={(v) => updateInvestition(inv.id, { wertsteigerung: parseFloat(v) || 0 })}
                    suffix="% p.a."
                  />
                  <InputField
                    label="Kredit (€)"
                    value={inv.kredit ?? 0}
                    onChange={(v) => updateInvestition(inv.id, { kredit: parseFloat(v) || 0 })}
                    suffix="€"
                    hint="Fremdfinanzierter Anteil der Investition"
                  />
                  <InputField
                    label="Zinssatz (% p.a.)"
                    value={inv.zinssatz ?? 0}
                    onChange={(v) => updateInvestition(inv.id, { zinssatz: parseFloat(v) || 0 })}
                    suffix="% p.a."
                    hint="Zinssatz auf den Investitionskredit"
                  />
                  <InputField
                    label="Tilgung (€/Jahr)"
                    value={inv.tilgungsrateJaehrlich ?? 0}
                    onChange={(v) => updateInvestition(inv.id, { tilgungsrateJaehrlich: parseFloat(v) || 0 })}
                    suffix="€/Jahr"
                    hint="Jährliche Kredittilgung"
                  />
                </div>
                {ergebnis && (
                  <div className={`rounded-md border p-2 text-xs ${ergebnis.gesamtGewinnVerlust >= 0 ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                    <p className={`font-semibold mb-1 ${ergebnis.gesamtGewinnVerlust >= 0 ? "text-green-800" : "text-red-800"}`}>
                      Ergebnis nach {betrieb.laufzeitJahre} Jahren
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                      <p className="text-slate-700">Endkapital: <span className="font-semibold">{ergebnis.endkapital.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
                      <p className="text-slate-700">Kum. Gewinn/Verlust: <span className={`font-semibold ${ergebnis.gesamtGewinnVerlust >= 0 ? "text-green-700" : "text-red-700"}`}>{ergebnis.gesamtGewinnVerlust >= 0 ? "+" : ""}{ergebnis.gesamtGewinnVerlust.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
                      <p className="text-slate-700">Gesamtrendite: <span className={`font-semibold ${ergebnis.gesamtRendite >= 0 ? "text-green-700" : "text-red-700"}`}>{ergebnis.gesamtRendite >= 0 ? "+" : ""}{ergebnis.gesamtRendite.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %</span></p>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs text-slate-600">Jahreswerte anzeigen</summary>
                      <div className="mt-1 space-y-0.5 max-h-40 overflow-y-auto">
                        {ergebnis.jahreswerte.map((jw) => (
                          <div key={jw.jahr} className="flex flex-wrap gap-4 text-[11px] text-slate-700">
                            <span className="w-12">Jahr {jw.jahr}</span>
                            <span>Kapital: {jw.kapital.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>
                            <span>Kum. G/V: {jw.kumulierterGewinnVerlust >= 0 ? "+" : ""}{jw.kumulierterGewinnVerlust.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>
                            {jw.zinsaufwand > 0 && <span>Zinsen: {jw.zinsaufwand.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>}
                            {jw.tilgung > 0 && <span>Tilgung: {jw.tilgung.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>}
                            {(jw.zinsaufwand > 0 || jw.tilgung > 0) && <span className={jw.nettoCashflow >= 0 ? "text-teal-700" : "text-red-600"}>Netto-CF: {jw.nettoCashflow >= 0 ? "+" : ""}{jw.nettoCashflow.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>}
                            {jw.restschuld > 0 && <span>Restschuld: {jw.restschuld.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span>}
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add new investment form */}
      <div className="rounded-lg border border-blue-200 bg-white p-3">
        <p className="text-xs font-semibold text-blue-800 mb-3">Neue Investition hinzufügen</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <InputField
            label="Bezeichnung"
            value={newInvestition.bezeichnung}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, bezeichnung: v }))}
            type="text"
          />
          <InputField
            label="Kapital (€)"
            value={newInvestition.kapital}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, kapital: parseFloat(v) || 0 }))}
            suffix="€"
            hint="Eingesetztes Kapital der Investition"
          />
          <InputField
            label="Gewinn/Verlust (€/Jahr)"
            value={newInvestition.gewinnVerlustProJahr}
            onChange={(v) => { const n = parseFloat(v); setNewInvestition((prev) => ({ ...prev, gewinnVerlustProJahr: isNaN(n) ? prev.gewinnVerlustProJahr : n })); }}
            suffix="€/Jahr"
            hint="Positiv = Gewinn, negativ = Verlust"
            type="text"
          />
          <InputField
            label="Wertsteigerung (% p.a.)"
            value={newInvestition.wertsteigerung}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, wertsteigerung: parseFloat(v) || 0 }))}
            suffix="% p.a."
            hint="Jährliche Wertsteigerung des eingesetzten Kapitals"
          />
          <InputField
            label="Kredit (€)"
            value={newInvestition.kredit ?? 0}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, kredit: parseFloat(v) || 0 }))}
            suffix="€"
            hint="Fremdfinanzierter Anteil (optional)"
          />
          <InputField
            label="Zinssatz (% p.a.)"
            value={newInvestition.zinssatz ?? 0}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, zinssatz: parseFloat(v) || 0 }))}
            suffix="% p.a."
            hint="Zinssatz auf den Investitionskredit"
          />
          <InputField
            label="Tilgung (€/Jahr)"
            value={newInvestition.tilgungsrateJaehrlich ?? 0}
            onChange={(v) => setNewInvestition((prev) => ({ ...prev, tilgungsrateJaehrlich: parseFloat(v) || 0 }))}
            suffix="€/Jahr"
            hint="Jährliche Kredittilgung"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (newInvestition.bezeichnung.trim() && newInvestition.kapital > 0) {
              addInvestition(newInvestition);
              setNewInvestition({ bezeichnung: "", kapital: 0, gewinnVerlustProJahr: 0, wertsteigerung: 0, kredit: 0, zinssatz: 0, tilgungsrateJaehrlich: 0 });
            }
          }}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          disabled={!newInvestition.bezeichnung.trim() || newInvestition.kapital === 0}
        >
          Investition hinzufügen
        </button>
      </div>
    </div>
  );
}

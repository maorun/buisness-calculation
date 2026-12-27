"use client";

import { DEFAULT_STEUERJAHR, getSteuerjahrParameter } from "@/lib/parameters";
import { BetriebState } from "@/lib/types";
import { InputField } from "./FormFields";

interface SteuerjahrLaufzeitSectionProps {
  betrieb: BetriebState;
  setBetrieb: (partial: Partial<BetriebState>) => void;
}

export function SteuerjahrLaufzeitSection({
  betrieb,
  setBetrieb,
}: SteuerjahrLaufzeitSectionProps) {
  return (
    <>
      {/* Steuerjahr Auswahl & Kinderanzahl */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-2">Steuer- & Sozialjahr Parametersatz</h3>
        <p className="text-xs text-slate-500 mb-4">
          Wählen Sie das Referenzjahr für Grundfreibetrag (ESt-Tarif), GKV-Beitragsbemessungsgrenze, GKV-Zusatzbeitrag, Midijob-Untergrenze und Basiszins:
        </p>
        <div className="flex flex-wrap gap-3 mb-4">
          {([2024, 2025, 2026, 2027] as const).map((jahr) => {
            const p = getSteuerjahrParameter(jahr, betrieb.anzahlKinder);
            const isSelected = (betrieb.steuerjahr ?? DEFAULT_STEUERJAHR) === jahr;
            return (
              <button
                key={jahr}
                type="button"
                onClick={() => setBetrieb({ steuerjahr: jahr })}
                className={`flex-1 min-w-[200px] text-left p-3 rounded-xl border transition-all ${
                  isSelected
                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-gray-900">{jahr}</span>
                  {isSelected && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-600 text-white">Aktiv</span>
                  )}
                </div>
                <div className="space-y-0.5 text-xs text-slate-600">
                  <p><span className="font-medium">Grundfreibetrag:</span> {p.grundfreibetrag.toLocaleString("de-DE")} €</p>
                  <p><span className="font-medium">GKV-BBG:</span> {p.gkvBemessungMonatMax.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Monat ({p.gkvBemessungJahrMax.toLocaleString("de-DE")} €/Jahr)</p>
                  <p><span className="font-medium">GKV & PV (PV {(p.pvBeitragssatz * 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })}%):</span> {(p.gkvBeitragssatz * 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })} %</p>
                  <p><span className="font-medium">Midijob-Untergrenze:</span> {p.midijobMonatMin.toLocaleString("de-DE")} €/Monat ({p.midijobJahrMin.toLocaleString("de-DE")} €/Jahr)</p>
                  <p><span className="font-medium">Basiszins:</span> {(p.basiszins * 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })} %</p>
                </div>
              </button>
            );
          })}
        </div>
        <div className="max-w-xs">
          <InputField
            label="Anzahl Kinder (Pflegeversicherung)"
            value={betrieb.anzahlKinder ?? 0}
            onChange={(v) => setBetrieb({ anzahlKinder: Math.max(0, parseInt(v) || 0) })}
            min={0}
            hint="Staffelung PV: 0 Kinder = 4,00%, 1 Kind = 3,40%, 2 = 3,15%, 3 = 2,90%, 4 = 2,65%, 5+ = 2,40%"
          />
        </div>
      </div>

      {/* Laufzeit */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-4">Laufzeit</h3>
        <InputField
          label="Laufzeit (Jahre)"
          value={betrieb.laufzeitJahre}
          onChange={(v) => setBetrieb({ laufzeitJahre: parseInt(v) || 1 })}
          suffix="Jahre"
        />
      </div>
    </>
  );
}

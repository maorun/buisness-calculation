"use client";

import { BetriebState } from "@/lib/types";
import { InputField } from "./FormFields";

interface DarlehenSectionProps {
  betrieb: BetriebState;
  setBetrieb: (partial: Partial<BetriebState>) => void;
}

export function DarlehenSection({ betrieb, setBetrieb }: DarlehenSectionProps) {
  const updateDarlehen = (field: string, value: string | boolean) => {
    setBetrieb({
      darlehen: {
        ...betrieb.darlehen,
        [field]: typeof value === "boolean" ? value : parseFloat(value as string) || value,
      },
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
      <h3 className="font-semibold text-gray-700 mb-4">Darlehen (Gesellschafter-Darlehen)</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputField
          label="Darlehensbetrag (€)"
          value={betrieb.darlehen.betrag}
          onChange={(v) => updateDarlehen("betrag", v)}
          suffix="€"
          hint="Wird als zweite ETF-Position in den Aktiva angelegt"
        />
        <InputField
          label="Zinssatz (% p.a.)"
          value={betrieb.darlehen.zinssatz}
          onChange={(v) => updateDarlehen("zinssatz", v)}
          suffix="% p.a."
          hint="Fremdvergleichszins (arm's length)"
        />
        <InputField
          label="Monatlicher Darlehenszuschuss (€)"
          value={betrieb.darlehen.monatlicherZuschuss}
          onChange={(v) => updateDarlehen("monatlicherZuschuss", v)}
          suffix="€/Monat"
          hint="Deckt zuerst Ausgaben; ein Überschuss wird als zusätzliche ETF-Position investiert (Default: 0 €)"
        />
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="endfaellig"
            checked={betrieb.darlehen.endfaellig}
            onChange={(e) => updateDarlehen("endfaellig", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="endfaellig" className="text-sm text-gray-700">
            Endfällig (Zinsen am Ende fällig)
          </label>
        </div>
        {!betrieb.darlehen.endfaellig && (
          <InputField
            label="Frühes Rückzahlungsdatum"
            value={betrieb.darlehen.tilgungsdatum ?? ""}
            onChange={(v) => setBetrieb({ darlehen: { ...betrieb.darlehen, tilgungsdatum: v } })}
            type="date"
          />
        )}
      </div>
    </div>
  );
}

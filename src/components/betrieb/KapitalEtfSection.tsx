"use client";

import {
  DEFAULT_GEWERBESTEUER_SATZ,
  DEFAULT_KAPITALERTRAGSTEUER_SATZ,
  DEFAULT_KOERPERSCHAFTSTEUER_SATZ,
  DEFAULT_SOLIDARITAETSZUSCHLAG_SATZ,
  DEFAULT_SPARERPAUSCHBETRAG,
  ETF_TEILFREISTELLUNG_SAETZE,
} from "@/lib/calculations/betrieb";
import { berechneGewerbesteuerAusHebesatz } from "@/lib/calculations/steuer";
import { BetriebState, EtfFondsTyp } from "@/lib/types";
import { InputField } from "./FormFields";

const DEFAULT_JAEHRLICHER_CASH_ZUSCHUSS = 2400;

interface KapitalEtfSectionProps {
  betrieb: BetriebState;
  setBetrieb: (partial: Partial<BetriebState>) => void;
  kapitalertragsteuerSatz: number;
}

export function KapitalEtfSection({
  betrieb,
  setBetrieb,
  kapitalertragsteuerSatz,
}: KapitalEtfSectionProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
      <h3 className="font-semibold text-gray-700 mb-4">Kapital & ETF-Investment</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputField
          label="Startkapital (€)"
          value={betrieb.startkapital}
          onChange={(v) => setBetrieb({ startkapital: parseFloat(v) || 0 })}
          suffix="€"
          hint="Bei Gründung eingezahlte Einlage; wird als erste ETF-Position in den Aktiva geführt (Default: 12.500 €)"
        />
        <InputField
          label="ETF-Rendite (% p.a.)"
          value={betrieb.etfRendite}
          onChange={(v) => setBetrieb({ etfRendite: parseFloat(v) || 0 })}
          suffix="% p.a."
          hint="Durchschnittliche jährliche ETF-Rendite (Default: 7 % nominal)"
        />
        <div>
          <label htmlFor="etf-fonds-typ" className="block text-sm font-medium text-gray-700 mb-1">
            ETF-Fondstyp (§ 20 InvStG)
          </label>
          <select
            id="etf-fonds-typ"
            value={betrieb.etfFondsTyp ?? "aktien"}
            onChange={(e) => setBetrieb({ etfFondsTyp: e.target.value as EtfFondsTyp })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
          >
            {(Object.keys(ETF_TEILFREISTELLUNG_SAETZE) as EtfFondsTyp[]).map((typ) => (
              <option key={typ} value={typ}>
                {ETF_TEILFREISTELLUNG_SAETZE[typ].label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-600">
            Bestimmt die Teilfreistellung auf Vorabpauschale und realisierte ETF-Gewinne in GmbH und Privatvergleich.
            {" "}
            <span title="§ 8b Abs. 2 KStG: Veräußerungsgewinne aus Direktaktien sind in der GmbH zu 95 % steuerfrei (ca. 1,5 % Steuer, 0 € Vorabpauschale).">
              Info (§ 8b KStG): Direktaktien nutzen 95 % Befreiung ohne Vorabpauschale.
            </span>
          </p>
        </div>
        <InputField
          label="Inflationsrate (% p.a.)"
          value={betrieb.inflationsrate ?? 2}
          onChange={(v) => setBetrieb({ inflationsrate: parseFloat(v) || 0 })}
          suffix="% p.a."
          hint="Optionale jährliche Inflationsrate zur Kaufkraftberechnung (Default: 2 % p.a.)"
        />
        <InputField
          label="Jährlicher Cash-Zuschuss (€)"
          value={betrieb.jaehrlicherCashZuschuss}
          onChange={(v) => setBetrieb({ jaehrlicherCashZuschuss: parseFloat(v) || 0 })}
          suffix="€/Jahr"
          hint={`Bleibt als Cash in der GmbH, gleicht zuerst Ausgaben aus und wird nicht in ETFs investiert (Default: ${DEFAULT_JAEHRLICHER_CASH_ZUSCHUSS.toLocaleString("de-DE")} €). Als zusätzliche Einlage sollte i. d. R. ein Gesellschafterbeschluss dokumentiert werden.`}
        />
        <InputField
          label="Simulierter Gewinn (€/Jahr)"
          value={betrieb.simulierterGewinn ?? 0}
          onChange={(v) => setBetrieb({ simulierterGewinn: parseFloat(v) || 0 })}
          suffix="€/Jahr"
          hint="Wird zuerst mit Betriebsausgaben verrechnet; ein verbleibender Überschuss wird nach Steuern als zusätzlicher ETF-Zufluss angelegt."
        />
        <InputField
          label="Persönlicher Grenzsteuersatz des Gesellschafters (%)"
          value={betrieb.persoenlicherGrenzsteuersatz ?? ""}
          onChange={(v) =>
            setBetrieb({
              persoenlicherGrenzsteuersatz:
                v.trim() === ""
                  ? undefined
                  : Math.max(0, Math.min(100, parseFloat(v) || 0)),
            })
          }
          suffix="%"
          hint="Optional für den Privatvergleich: Versteuert den simulierten Gewinn mit dem persönlichen Grenzsteuersatz zzgl. Soli (z. B. 42 % bei Anstellung)."
        />
        <InputField
          label="Kapitalertragsteuer für Privatvergleich (%)"
          value={kapitalertragsteuerSatz}
          onChange={(v) =>
            setBetrieb({
              kapitalertragsteuerSatz: Math.max(0, Math.min(100, parseFloat(v) || 0)),
            })
          }
          suffix="%"
          hint="Steuert Vorabpauschale- und ETF-Verkaufssteuer im Privatvergleich (Default: 26,375 %)."
        />
        <InputField
          label="Sparerpauschbetrag Privat (€/Jahr)"
          value={betrieb.sparerpauschbetrag ?? DEFAULT_SPARERPAUSCHBETRAG}
          onChange={(v) =>
            setBetrieb({
              sparerpauschbetrag: Math.max(0, parseFloat(v) || 0),
            })
          }
          suffix="€/Jahr"
          hint="Freibetrag für private Kapitalerträge (§ 20 Abs. 9 EStG, Default: 1.000 €/Jahr bzw. 2.000 € bei Zusammenveranlagung)."
        />
        <InputField
          label="Körperschaftsteuer GmbH (%)"
          value={betrieb.koerperschaftsteuerSatz ?? DEFAULT_KOERPERSCHAFTSTEUER_SATZ}
          onChange={(v) =>
            setBetrieb({
              koerperschaftsteuerSatz: Math.max(0, Math.min(100, parseFloat(v) || 0)),
            })
          }
          suffix="%"
          hint="Körperschaftsteuer-Satz der GmbH (Default: 15 %)."
        />
        <InputField
          label="Solidaritätszuschlag auf KSt (%)"
          value={betrieb.solidaritaetszuschlagSatz ?? DEFAULT_SOLIDARITAETSZUSCHLAG_SATZ}
          onChange={(v) =>
            setBetrieb({
              solidaritaetszuschlagSatz: Math.max(0, Math.min(100, parseFloat(v) || 0)),
            })
          }
          suffix="%"
          hint="Solidaritätszuschlag auf die Körperschaftsteuer (Default: 5.5 %)."
        />
        <InputField
          label="Gewerbesteuer GmbH (%)"
          value={betrieb.gewerbesteuerSatz ?? DEFAULT_GEWERBESTEUER_SATZ}
          onChange={(v) =>
            setBetrieb({
              gewerbesteuerSatz: Math.max(0, Math.min(100, parseFloat(v) || 0)),
            })
          }
          suffix="%"
          hint="Effektiver Gewerbesteuer-Satz der GmbH (bundesweiter Durchschnitt ca. 14 %)."
        />
        <InputField
          label="Gewerbesteuer-Hebesatz (%)"
          value={Math.round(((betrieb.gewerbesteuerSatz ?? DEFAULT_GEWERBESTEUER_SATZ) / 3.5) * 100)}
          onChange={(v) =>
            setBetrieb({
              gewerbesteuerSatz: berechneGewerbesteuerAusHebesatz(parseFloat(v) || 0),
            })
          }
          suffix="%"
          hint="Kommunaler Hebesatz (z. B. 400 % → 14,0 % effektive GewSt über 3,5 % × Hebesatz)."
        />
        <div className="rounded-lg border border-purple-200 bg-purple-50 p-3">
          <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={betrieb.holding?.aktiv ?? false}
              onChange={(e) =>
                setBetrieb({
                  holding: {
                    aktiv: e.target.checked,
                    steuerfreibetragProzent: betrieb.holding?.steuerfreibetragProzent ?? 95,
                  },
                })
              }
              className="h-4 w-4 rounded border-gray-300 text-purple-600"
            />
            Holding-Struktur aktiv (95 %-Steuerfreiheit)
          </label>
          <div className="mt-3">
            <InputField
              label="Steuerfreibetrag Holding"
              value={betrieb.holding?.steuerfreibetragProzent ?? 95}
              onChange={(v) =>
                setBetrieb({
                  holding: {
                    aktiv: betrieb.holding?.aktiv ?? false,
                    steuerfreibetragProzent: Math.max(0, Math.min(100, parseFloat(v) || 0)),
                  },
                })
              }
              suffix="%"
              hint="Steuerfreier Anteil für ETF-Erträge in der Betrieb-Phase; maximal 95 %."
              min={0}
              max={100}
            />
          </div>
        </div>
        <InputField
          label="Investitionsabzugsbetrag (IAB) (€)"
          value={betrieb.investitionsabzugsbetrag ?? 0}
          onChange={(v) => setBetrieb({ investitionsabzugsbetrag: Math.max(0, parseFloat(v) || 0) })}
          suffix="€"
          hint="Einmaliger Sonderabzug im gewählten Betriebsjahr – dient als vorgezogene Gewinnminderung."
        />
        <InputField
          label="IAB-Betriebsjahr"
          value={betrieb.investitionsabzugsbetragJahr ?? 0}
          onChange={(v) => setBetrieb({ investitionsabzugsbetragJahr: Math.max(0, Math.floor(parseFloat(v) || 0)) })}
          suffix="Jahr"
          hint="In welchem Betriebsjahr der IAB gelten soll. 0 = deaktiviert."
        />
        <InputField
          label="ETF-Ausschüttungsrendite (% p.a.)"
          value={betrieb.etfAusschuettungsrendite ?? 0}
          onChange={(v) => setBetrieb({ etfAusschuettungsrendite: Math.max(0, parseFloat(v) || 0) })}
          suffix="% p.a."
          hint="Optionale laufende Ausschüttung (z. B. 2 %); wird auf Vorabpauschale und Kosten angerechnet."
        />
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={betrieb.zusammenveranlagung ?? false}
            onChange={(e) => setBetrieb({ zusammenveranlagung: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600"
          />
          Zusammenveranlagung / Ehegattensplitting (2× Freibeträge)
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={betrieb.nvBescheinigungAktiv ?? false}
            onChange={(e) => setBetrieb({ nvBescheinigungAktiv: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600"
          />
          NV-Bescheinigung im Privatvergleich (0 € Steuer bis Grundfreibetrag)
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={betrieb.ihkBefreiungAktiv ?? false}
            onChange={(e) => setBetrieb({ ihkBefreiungAktiv: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600"
          />
          IHK-Kleinbetriebs-Befreiung (§ 3 Abs. 3 IHKG, Ertrag ≤ 5.200 €)
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={betrieb.erweiterteGewStKuerzung ?? false}
            onChange={(e) => setBetrieb({ erweiterteGewStKuerzung: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600"
          />
          <span title="§ 9 Nr. 1 S. 2 GewStG: Bei reiner Verwaltung eigenen Grundbesitzes entfällt die Gewerbesteuer (0 % GewSt).">
            Erweiterte GewSt-Kürzung (§ 9 Nr. 1 S. 2 GewStG: 0 % GewSt)
          </span>
        </label>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setBetrieb({ gewerbesteuerSatz: 7 })}
            className="rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
          >
            200 % Hebesatz (7,0 % GewSt) setzen
          </button>
          <span className="text-[11px] text-slate-600">
            Aktuell: {(betrieb.gewerbesteuerSatz ?? 14).toLocaleString("de-DE")} % GewSt
          </span>
        </div>
      </div>

      {/* Inflation Notice & Realwert Toggle */}
      <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/60 p-3 rounded-lg border border-amber-200/80">
        <div className="text-xs text-amber-900 space-y-0.5">
          <p className="font-semibold">💡 Inflationshinweis & Kaufkraft:</p>
          <p>
            2% Inflation → 60.000 € nominal in 20 Jahren = ~40.000 € reale Kaufkraft.
            Die reale ETF-Rendite beträgt bei {(betrieb.etfRendite ?? 7)} % nominal und {(betrieb.inflationsrate ?? 2)} % Inflation ca. {((betrieb.etfRendite ?? 7) - (betrieb.inflationsrate ?? 2)).toLocaleString("de-DE")} % real.
          </p>
        </div>
        <div className="flex items-center gap-2 whitespace-nowrap self-start sm:self-auto">
          <input
            type="checkbox"
            id="realwerteAnzeigen"
            checked={betrieb.realwerteAnzeigen ?? false}
            onChange={(e) => setBetrieb({ realwerteAnzeigen: e.target.checked })}
            className="h-4 w-4 rounded border-amber-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="realwerteAnzeigen" className="text-xs font-medium text-amber-950 cursor-pointer">
            Realwerte (Kaufkraft) im Diagramm anzeigen
          </label>
        </div>
      </div>
    </div>
  );
}

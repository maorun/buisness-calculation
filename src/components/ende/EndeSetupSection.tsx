"use client";

import { HoldingSzenarioVergleich, berechneSteuerfreiesLiquidationsLimit } from "@/lib/calculations/ende";
import { EndeState } from "@/lib/types";
import { EndeInputField } from "./EndeFormFields";

interface EndeSetupSectionProps {
  ende: EndeState;
  setEnde: (partial: Partial<EndeState>) => void;
  endeDarlehenEndfaellig: boolean;
  holdingVergleich: HoldingSzenarioVergleich;
}

export function EndeSetupSection({
  ende,
  setEnde,
  endeDarlehenEndfaellig,
  holdingVergleich,
}: EndeSetupSectionProps) {
  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">Einmalige ETF-Aufstockung zum Start</h3>
        <div className="max-w-sm space-y-4">
          <EndeInputField
            label="Stammkapital-Erhöhung für ETF-Invest (einmalig)"
            value={ende.stammkapitalErhoehungEtf}
            onChange={(v) => setEnde({ stammkapitalErhoehungEtf: Math.max(0, parseFloat(v) || 0) })}
            suffix="€"
            hint="Wird einmalig zu Beginn der Ende-Phase in den ETF eingebracht. Default: 0 €."
            min={0}
          />
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="endeDarlehenEndfaellig"
              checked={endeDarlehenEndfaellig}
              onChange={(e) => setEnde({ darlehenEndfaellig: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="endeDarlehenEndfaellig" className="text-sm text-gray-700">
              Darlehen in der Ende-Phase endfällig
            </label>
          </div>
        </div>
      </div>

      <div className="bg-purple-50 rounded-xl border border-purple-200 p-4 md:p-6">
        <h3 className="font-semibold text-purple-900 mb-2">Holding-Szenariovergleich</h3>
        <p className="text-xs text-purple-700 mb-4">
          Vergleich der Ende-Phase mit und ohne Holding-Struktur auf Basis der aktuellen Einstellungen.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-xs text-purple-700">Kumulierte Steuer mit Holding</p>
            <p className="font-bold text-purple-900">{holdingVergleich.mitHolding.kumulierteSteuer.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €</p>
          </div>
          <div>
            <p className="text-xs text-purple-700">Kumulierte Steuer ohne Holding</p>
            <p className="font-bold text-purple-900">{holdingVergleich.ohneHolding.kumulierteSteuer.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €</p>
          </div>
          <div>
            <p className="text-xs text-purple-700">Steuervorteil</p>
            <p className={`font-bold ${holdingVergleich.steuervorteil >= 0 ? "text-green-700" : "text-orange-700"}`}>
              {holdingVergleich.steuervorteil.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €
              <span className="font-normal"> ({holdingVergleich.steuervorteilProzent.toLocaleString("de-DE", { maximumFractionDigits: 1 })} %)</span>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">Holding-Struktur</h3>
        <p className="text-xs text-gray-500 mb-4">
          Bei einer Holding-GmbH kann ein großer Teil von Dividenden und Veräußerungsgewinnen steuerfrei weiterlaufen.
          Das wirkt vor allem bei Exit- und Ausschüttungsszenarien.
        </p>
        <div className="max-w-sm space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="holdingAktiv"
              checked={ende.holding?.aktiv ?? false}
              onChange={(e) => setEnde({ holding: { aktiv: e.target.checked, steuerfreibetragProzent: ende.holding?.steuerfreibetragProzent ?? 95 } })}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="holdingAktiv" className="text-sm text-gray-700">
              Holding-Struktur aktiv (95 %-Steuerfreiheit)
            </label>
          </div>
          <EndeInputField
            label="Steuerfreibetrag Holding"
            value={ende.holding?.steuerfreibetragProzent ?? 95}
            onChange={(v) => setEnde({ holding: { ...ende.holding, aktiv: ende.holding?.aktiv ?? false, steuerfreibetragProzent: Math.max(0, Math.min(100, parseFloat(v) || 0)) } })}
            suffix="%"
            hint="Steuerfreier Anteil für Ausschüttungen / Verkaufsgewinne. Default: 95 % entsprechend § 8b KStG."
            min={0}
            max={100}
          />
          <EndeInputField
            label="Beteiligungsquote (%)"
            value={ende.holding?.beteiligungsquoteProzent ?? 100}
            onChange={(v) => setEnde({ holding: { ...ende.holding, aktiv: ende.holding?.aktiv ?? false, beteiligungsquoteProzent: Math.max(0, Math.min(100, parseFloat(v) || 0)) } })}
            suffix="%"
            hint="Ab 10 % Beteiligung: 95 % Steuerfreiheit auch auf Dividenden. Unter 10 % (Streubesitz § 8b Abs. 4 KStG): Dividenden voll steuerpflichtig, Veräußerungsgewinne weiterhin 95 % steuerfrei."
            min={0}
            max={100}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">Privatdarlehen von Privatseite</h3>
        <p className="text-xs text-gray-500 mb-4">
          Sie können der GmbH ein zusätzliches Darlehen aus Ihrem Privatvermögen gewähren.
          Die GmbH zahlt Ihnen jährlich Zinsen, die Sie als Privatperson versteuern.
        </p>
        <div className="max-w-sm space-y-4">
          <EndeInputField
            label="Privatdarlehen Betrag"
            value={ende.privatDarlehenBetrag ?? 0}
            onChange={(v) => setEnde({ privatDarlehenBetrag: Math.max(0, parseFloat(v) || 0) })}
            suffix="€"
            hint="Einmaliger Darlehensbetrag, den Sie der GmbH zu Beginn der Ende-Phase geben. Default: 0 €."
            min={0}
          />
          <EndeInputField
            label="Zinssatz Privatdarlehen"
            value={ende.privatDarlehenZinssatz ?? 3}
            onChange={(v) => setEnde({ privatDarlehenZinssatz: Math.max(0, parseFloat(v) || 0) })}
            suffix="%"
            hint="Jährlicher Zinssatz für das Privatdarlehen. Default: 3 %."
            min={0}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">Kirchensteuer</h3>
        <p className="text-xs text-gray-500 mb-4">
          Optionaler Kirchensteuersatz auf Einkommensteuer (Gehalt, Darlehenszinsen) und Kapitalerträge (Abgeltungsteuer gem. § 32d Abs. 1 EStG).
        </p>
        <div className="max-w-sm">
          <label htmlFor="kirchensteuerSatz" className="block text-sm font-medium text-gray-700 mb-1">
            Kirchensteuersatz
          </label>
          <select
            id="kirchensteuerSatz"
            value={ende.kirchensteuerSatz ?? 0}
            onChange={(e) => {
              const val = Number(e.target.value);
              const normalized: 0 | 8 | 9 = val === 8 ? 8 : val === 9 ? 9 : 0;
              setEnde({ kirchensteuerSatz: normalized });
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={0}>0 % (keine Kirchensteuer)</option>
            <option value={8}>8 % (Bayern / Baden-Württemberg)</option>
            <option value={9}>9 % (übrige Bundesländer)</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-3">GmbH-Liquidation (§ 17 EStG)</h3>
        <p className="text-xs text-gray-500 mb-4">
          Optionales abschließendes Liquidationsjahr nach Ende der Auszahlungsphase: Tilgt Restdarlehen, löst das verbleibende GmbH-Eigenkapital vollständig auf und besteuert den Liquidationsgewinn nach § 17 EStG (Teileinkünfteverfahren).
        </p>
        <div className="max-w-sm space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="liquidationAktiv"
              checked={ende.liquidationAktiv ?? false}
              onChange={(e) => setEnde({ liquidationAktiv: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="liquidationAktiv" className="text-sm text-gray-700">
              Abschließende Liquidation simulieren (§ 17 EStG)
            </label>
          </div>
          {ende.liquidationAktiv && (
            <>
              <EndeInputField
                label="Eingezahltes Stammkapital / Anschaffungskosten"
                value={ende.liquidationStammkapital ?? 25000}
                onChange={(v) => setEnde({ liquidationStammkapital: Math.max(0, parseFloat(v) || 0) })}
                suffix="€"
                hint="Wird bei Liquidation steuerfrei zurückgezahlt (§ 17 Abs. 2 EStG). Default: 25.000 €."
                min={0}
              />
              <p className="text-xs text-emerald-700">
                0-€-Steuer-Liquidationslimit (§ 17 Abs. 3 EStG + Grundfreibetrag): bis zu{" "}
                <strong>
                  {berechneSteuerfreiesLiquidationsLimit(
                    ende.liquidationStammkapital ?? 25000,
                    undefined,
                    ende.zusammenveranlagung
                  ).toLocaleString("de-DE")}{" "}
                  €
                </strong>{" "}
                Rest-Eigenkapital ohne Exit-Steuer.
              </p>
            </>
          )}
          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              id="guenstigerpruefungAktiv"
              checked={ende.guenstigerpruefungAktiv ?? false}
              onChange={(e) => setEnde({ guenstigerpruefungAktiv: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            <label htmlFor="guenstigerpruefungAktiv" className="text-sm text-gray-700">
              Automatische Günstigerprüfung (§ 32d Abs. 2 Nr. 3 EStG: Abgeltung vs. TEV)
            </label>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="freiwilligeGkvAktiv"
              checked={ende.freiwilligeGkvAktiv ?? false}
              onChange={(e) => setEnde({ freiwilligeGkvAktiv: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            <label htmlFor="freiwilligeGkvAktiv" className="text-sm text-gray-700">
              Freiwillige GKV-Beiträge auf Dividenden bei 0-€-Gehalt berücksichtigen
            </label>
          </div>
          <p className="text-xs text-slate-600" title="§ 27 KStG: Rückzahlungen aus dem steuerlichen Einlagekonto mindern zuerst die Anschaffungskosten und sind bis dahin einkommensteuerfrei.">
            Info (§ 27 KStG): Einlagenrückgewähr ermöglicht steuerfreie Rückzahlung eingezahlter Cash-Zuschüsse vor regulären Dividenden.
          </p>
        </div>
      </div>
    </>
  );
}

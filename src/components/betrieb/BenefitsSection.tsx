"use client";

import {
  DEFAULT_DIENSTWAGEN_CONFIG,
  berechneDienstwagenGeldwerterVorteil,
  berechneDienstwagenGmbhKosten,
  pruefeDienstwagenMoeglichkeit,
} from "@/lib/calculations/betrieb";
import { getSteuerjahrParameter } from "@/lib/parameters";
import { BetriebState } from "@/lib/types";
import { InputField } from "./FormFields";

const BENEFIT_MAX_VALUES = {
  tankgutschein: 50,
  essenszuschussTageProJahr: 366,
  gesundheitsfoerderungJaehrlich: 600,
  mitarbeiterbeteiligungJaehrlich: 2000,
} as const;

interface BenefitsSectionProps {
  betrieb: BetriebState;
  setBetrieb: (partial: Partial<BetriebState>) => void;
}

export function BenefitsSection({ betrieb, setBetrieb }: BenefitsSectionProps) {
  const essenszuschussReferenzwert = getSteuerjahrParameter(betrieb.steuerjahr).essenszuschussMaxProTag;
  const formattedEssenszuschussReferenzwert = essenszuschussReferenzwert.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const mealSubsidyExceedsReferenceValue =
    betrieb.benefits.essenszuschussProTag > essenszuschussReferenzwert;

  const updateBenefits = (field: keyof typeof betrieb.benefits, value: string) => {
    const parsed = parseFloat(value) || 0;
    const normalized = field === "essenszuschussTageProJahr"
      ? Math.max(0, Math.floor(parsed))
      : Math.max(0, parsed);
    const maxValue = field in BENEFIT_MAX_VALUES
      ? BENEFIT_MAX_VALUES[field as keyof typeof BENEFIT_MAX_VALUES]
      : undefined;
    const normalizedValue = typeof maxValue === "number" ? Math.min(normalized, maxValue) : normalized;

    setBetrieb({
      benefits: { ...betrieb.benefits, [field]: normalizedValue },
    });
  };

  const toggleBenefitAktiv = (field: keyof typeof betrieb.benefits, checked: boolean) => {
    setBetrieb({
      benefits: { ...betrieb.benefits, [field]: checked },
    });
  };

  const dienstwagen = betrieb.benefits.dienstwagen ?? DEFAULT_DIENSTWAGEN_CONFIG;
  const dienstwagenPruefung = pruefeDienstwagenMoeglichkeit(dienstwagen);
  const dienstwagenGeldwerterVorteil = dienstwagen.aktiv
    ? berechneDienstwagenGeldwerterVorteil(dienstwagen)
    : 0;
  const dienstwagenGmbhKosten = dienstwagen.aktiv
    ? berechneDienstwagenGmbhKosten(betrieb.benefits)
    : 0;

  const updateDienstwagen = (
    field: keyof NonNullable<typeof betrieb.benefits.dienstwagen>,
    value: string | boolean | number
  ) => {
    const current = betrieb.benefits.dienstwagen ?? DEFAULT_DIENSTWAGEN_CONFIG;
    let coerced: string | boolean | number;
    if (typeof value === "boolean" || typeof value === "number") {
      coerced = value;
    } else if (field === "methode" || field === "antriebsart") {
      coerced = value;
    } else {
      coerced = parseFloat(value) || 0;
    }
    setBetrieb({
      benefits: {
        ...betrieb.benefits,
        dienstwagen: {
          ...current,
          [field]: coerced,
        },
      },
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
      <h3 className="font-semibold text-gray-700 mb-2">Steuervorteile (Benefits)</h3>
      <p className="text-xs text-slate-500 mb-4">
        Benefits werden als Betriebsausgaben behandelt und reduzieren damit den steuerpflichtigen Gewinn.
        Sachbezüge sind auf 50 €/Monat begrenzt (§ 8 Abs. 2 EStG). Der Essenszuschuss startet hier
        mit 7,67 € pro gefördertem Tag als Default-Wert. Das Firmenhandy wird separat als
        Betriebsausgabe berücksichtigt.
      </p>

      {/* Tankgutschein */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="tankgutscheinAktiv"
            checked={betrieb.benefits.tankgutscheinAktiv ?? true}
            onChange={(e) => toggleBenefitAktiv("tankgutscheinAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="tankgutscheinAktiv" className="text-sm text-gray-700">Tankgutschein aktiv</label>
        </div>
        {(betrieb.benefits.tankgutscheinAktiv ?? true) && (
          <div className="pl-7">
            <InputField
              label="Tankgutschein (€/Monat)"
              value={betrieb.benefits.tankgutschein}
              onChange={(v) => updateBenefits("tankgutschein", v)}
              suffix="€/Monat"
              hint="Max. 50 €/Monat steuerfrei"
              max={50}
            />
          </div>
        )}
      </div>

      {/* Betriebliche Altersvorsorge */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="bavAktiv"
            checked={betrieb.benefits.bavAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("bavAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="bavAktiv" className="text-sm text-gray-700">bAV aktiv</label>
        </div>
        {(betrieb.benefits.bavAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="bAV-Beitrag (€/Jahr)"
              value={betrieb.benefits.bavBeitragJaehrlich ?? 0}
              onChange={(v) => updateBenefits("bavBeitragJaehrlich", v)}
              suffix="€/Jahr"
              hint="Arbeitgeberbeitrag, steuerlich als Betriebsausgabe wirksam; bis zu 8 % der BBG als steuerfrei anzusehen."
            />
          </div>
        )}
      </div>

      {/* Internetpauschale */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="internetPauschaleAktiv"
            checked={betrieb.benefits.internetPauschaleAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("internetPauschaleAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="internetPauschaleAktiv" className="text-sm text-gray-700">Internetpauschale aktiv</label>
        </div>
        {(betrieb.benefits.internetPauschaleAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="Internetpauschale (€/Monat)"
              value={betrieb.benefits.internetPauschaleMonatlich ?? 0}
              onChange={(v) => updateBenefits("internetPauschaleMonatlich", v)}
              suffix="€/Monat"
              hint="Max. 50 €/Monat steuerfrei (§ 8 Abs. 2 EStG)"
              max={50}
            />
          </div>
        )}
      </div>

      {/* Vermögenswirksame Leistungen */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="vermoegenswirksameLeistungenAktiv"
            checked={betrieb.benefits.vermoegenswirksameLeistungenAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("vermoegenswirksameLeistungenAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="vermoegenswirksameLeistungenAktiv" className="text-sm text-gray-700">Vermögenswirksame Leistungen aktiv</label>
        </div>
        {(betrieb.benefits.vermoegenswirksameLeistungenAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="VL (€/Monat)"
              value={betrieb.benefits.vermoegenswirksameLeistungenMonatlich ?? 0}
              onChange={(v) => updateBenefits("vermoegenswirksameLeistungenMonatlich", v)}
              suffix="€/Monat"
              hint="Max. 40 €/Monat, als Betriebsausgabe bzw. Lohnbestandteil absetzbar."
              max={40}
            />
          </div>
        )}
      </div>

      {/* Dienstwagen */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="dienstwagenAktiv"
            checked={dienstwagen.aktiv}
            onChange={(e) => updateDienstwagen("aktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="dienstwagenAktiv" className="text-sm text-gray-700 font-medium">Dienstwagen aktiv</label>
        </div>

        {dienstwagen.aktiv && (
          <div className="pl-7 space-y-4">
            {/* Feasibility Notice */}
            <div
              className={`p-3 rounded-lg border text-xs space-y-1 ${
                dienstwagenPruefung.hinweisTyp === "kritisch"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : dienstwagenPruefung.hinweisTyp === "warnung"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-green-50 border-green-200 text-green-800"
              }`}
            >
              <p className="font-semibold">
                {dienstwagenPruefung.hinweisTyp === "kritisch"
                  ? "⚠️ Dienstwagen steuerlich kritisch"
                  : dienstwagenPruefung.hinweisTyp === "warnung"
                  ? "⚡ Hinweis zur Dienstwagennutzung"
                  : "✓ Dienstwagen steuerlich anerkannt"}
              </p>
              <p>{dienstwagenPruefung.nachricht}</p>
              <p className="text-[11px] opacity-80">
                Betriebliche Nutzung: {dienstwagenPruefung.betrieblicheNutzungProzent} % · Private Nutzung: {dienstwagen.anteilPrivatProzent} %
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="Bruttolistenpreis (BLP in €)"
                value={dienstwagen.bruttolistenpreis}
                onChange={(v) => updateDienstwagen("bruttolistenpreis", v)}
                suffix="€"
                hint="Inkl. USt und Sonderausstattung ab Werk"
              />
              <InputField
                label="Jährliche Gesamtkosten GmbH (€/Jahr)"
                value={dienstwagen.jaehrlicheGesamtkosten}
                onChange={(v) => updateDienstwagen("jaehrlicheGesamtkosten", v)}
                suffix="€/Jahr"
                hint="Leasingrate, Versicherung, Strom/Treibstoff, Wartung"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Versteuerungsmethode</label>
                <div className="flex gap-4 items-center mt-1">
                  <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="radio"
                      name="dienstwagenMethode"
                      value="pauschal"
                      checked={dienstwagen.methode === "pauschal"}
                      onChange={() => updateDienstwagen("methode", "pauschal")}
                      className="h-4 w-4 text-blue-600 border-gray-300"
                    />
                    1 %-Regelung (pauschal)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="radio"
                      name="dienstwagenMethode"
                      value="fahrtenbuch"
                      checked={dienstwagen.methode === "fahrtenbuch"}
                      onChange={() => updateDienstwagen("methode", "fahrtenbuch")}
                      className="h-4 w-4 text-blue-600 border-gray-300"
                    />
                    Fahrtenbuch
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Antriebsart</label>
                <select
                  value={dienstwagen.antriebsart}
                  onChange={(e) => updateDienstwagen("antriebsart", e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="benzin_diesel">Benzin / Diesel (1,0 % p.M.)</option>
                  <option value="hybrid">Hybrid / Plug-in (0,5 % p.M.)</option>
                  <option value="elektro">Elektro-Auto (0,25 % bis 100k € BLP, darüber 0,5 % p.M.)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="Anteil private Nutzung (%)"
                value={dienstwagen.anteilPrivatProzent}
                onChange={(v) => updateDienstwagen("anteilPrivatProzent", Math.max(0, Math.min(100, parseFloat(v) || 0)))}
                suffix="%"
                hint="Relativ zur Gesamtnutzung (z. B. 30 % = 70 % betrieblich)"
                min={0}
                max={100}
              />
              {dienstwagen.methode === "pauschal" && (
                <InputField
                  label="Entfernung Wohnung – Arbeitsstätte (km)"
                  value={dienstwagen.entfernungWohnungArbeitsstaetteKm}
                  onChange={(v) => updateDienstwagen("entfernungWohnungArbeitsstaetteKm", Math.max(0, parseFloat(v) || 0))}
                  suffix="km"
                  hint="0,03 % des BLP pro km und Monat"
                  min={0}
                />
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-600 block">Betriebsausgabe GmbH:</span>
                <span className="font-bold text-slate-800">{dienstwagenGmbhKosten.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr</span>
              </div>
              <div>
                <span className="text-slate-600 block">Geldwerter Vorteil Gesellschafter:</span>
                <span className="font-bold text-blue-700">{dienstwagenGeldwerterVorteil.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Essenszuschuss */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="essenszuschussAktiv"
            checked={betrieb.benefits.essenszuschussAktiv ?? true}
            onChange={(e) => toggleBenefitAktiv("essenszuschussAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="essenszuschussAktiv" className="text-sm text-gray-700">Essenszuschuss aktiv</label>
        </div>
        {(betrieb.benefits.essenszuschussAktiv ?? true) && (
          <div className="pl-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Essenszuschuss (€/Tag)"
              value={betrieb.benefits.essenszuschussProTag}
              onChange={(v) => updateBenefits("essenszuschussProTag", v)}
              suffix="€/Tag"
              hint={`Default: ${formattedEssenszuschussReferenzwert} € pro gefördertem Tag · aktuell steuerfrei bis zu diesem Wert`}
            />
            <InputField
              label="Geförderte Tage Essenszuschuss (pro Jahr)"
              value={betrieb.benefits.essenszuschussTageProJahr}
              onChange={(v) => updateBenefits("essenszuschussTageProJahr", v)}
              suffix="Tage/Jahr"
              hint="Anzahl der Tage mit Essenszuschuss pro Jahr"
              max={366}
            />
          </div>
        )}
      </div>

      {/* Strategieessen */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="strategieessenAktiv"
            checked={betrieb.benefits.strategieessenAktiv ?? true}
            onChange={(e) => toggleBenefitAktiv("strategieessenAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="strategieessenAktiv" className="text-sm text-gray-700">Strategieessen aktiv</label>
        </div>
        {(betrieb.benefits.strategieessenAktiv ?? true) && (
          <div className="pl-7">
            <InputField
              label="Strategieessen (€/Jahr)"
              value={betrieb.benefits.strategieessen}
              onChange={(v) => updateBenefits("strategieessen", v)}
              suffix="€/Jahr"
              hint="Voll abzugsfähige Betriebsausgabe"
            />
          </div>
        )}
      </div>

      {/* Gesundheitsförderung (§ 3 Nr. 34 EStG) */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="gesundheitsfoerderungAktiv"
            checked={betrieb.benefits.gesundheitsfoerderungAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("gesundheitsfoerderungAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="gesundheitsfoerderungAktiv" className="text-sm text-gray-700">
            Gesundheitsförderung aktiv (§ 3 Nr. 34 EStG)
          </label>
        </div>
        {(betrieb.benefits.gesundheitsfoerderungAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="Gesundheitsförderung (€/Jahr)"
              value={betrieb.benefits.gesundheitsfoerderungJaehrlich ?? 0}
              onChange={(v) => updateBenefits("gesundheitsfoerderungJaehrlich", v)}
              suffix="€/Jahr"
              hint="Max. 600 €/Jahr steuer- und SV-frei"
              max={600}
            />
          </div>
        )}
      </div>

      {/* Kinderbetreuung (§ 3 Nr. 33 EStG) */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="kinderbetreuungAktiv"
            checked={betrieb.benefits.kinderbetreuungAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("kinderbetreuungAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="kinderbetreuungAktiv" className="text-sm text-gray-700">
            Kinderbetreuung aktiv (§ 3 Nr. 33 EStG)
          </label>
        </div>
        {(betrieb.benefits.kinderbetreuungAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="Kinderbetreuungszuschuss (€/Monat)"
              value={betrieb.benefits.kinderbetreuungMonatlich ?? 0}
              onChange={(v) => updateBenefits("kinderbetreuungMonatlich", v)}
              suffix="€/Monat"
              hint="Steuer- und SV-freier Zuschuss für nicht schulpflichtige Kinder"
            />
          </div>
        )}
      </div>

      {/* Mitarbeiterbeteiligung (§ 3 Nr. 39 EStG) */}
      <div className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="checkbox"
            id="mitarbeiterbeteiligungAktiv"
            checked={betrieb.benefits.mitarbeiterbeteiligungAktiv ?? false}
            onChange={(e) => toggleBenefitAktiv("mitarbeiterbeteiligungAktiv", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="mitarbeiterbeteiligungAktiv" className="text-sm text-gray-700">
            Mitarbeiterbeteiligung aktiv (§ 3 Nr. 39 EStG)
          </label>
        </div>
        {(betrieb.benefits.mitarbeiterbeteiligungAktiv ?? false) && (
          <div className="pl-7">
            <InputField
              label="Mitarbeiterbeteiligung (€/Jahr)"
              value={betrieb.benefits.mitarbeiterbeteiligungJaehrlich ?? 0}
              onChange={(v) => updateBenefits("mitarbeiterbeteiligungJaehrlich", v)}
              suffix="€/Jahr"
              hint="Max. 2.000 €/Jahr steuerfrei"
              max={2000}
            />
          </div>
        )}
      </div>

      {mealSubsidyExceedsReferenceValue && (betrieb.benefits.essenszuschussAktiv ?? true) && (
        <p
          className="text-xs text-amber-700 mt-3"
          role="alert"
          aria-label="Warnhinweis zur steuerlichen Behandlung des Essenszuschusses"
        >
          Hinweis: Über {formattedEssenszuschussReferenzwert} €/Tag
          kann die steuerliche Behandlung abweichen. Der eingegebene Wert wird hier bewusst unverändert übernommen.
        </p>
      )}
    </div>
  );
}

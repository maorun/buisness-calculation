"use client";

import { useCalculatorStore } from "@/store/calculatorStore";
import { DEFAULT_KAPITALERTRAGSTEUER_SATZ } from "@/lib/calculations/betrieb";
import { KostenListe } from "./KostenListe";
import { EingabeWarnungen } from "./EingabeWarnungen";
import { SteuerjahrLaufzeitSection } from "./betrieb/SteuerjahrLaufzeitSection";
import { KapitalEtfSection } from "./betrieb/KapitalEtfSection";
import { DarlehenSection } from "./betrieb/DarlehenSection";
import { BenefitsSection } from "./betrieb/BenefitsSection";
import { FirmenhandySection } from "./betrieb/FirmenhandySection";
import { StillerGesellschafterSection } from "./betrieb/StillerGesellschafterSection";
import { InvestitionenSection } from "./betrieb/InvestitionenSection";
import { ZielnettoSection } from "./betrieb/ZielnettoSection";
import { BetriebErgebnisSection } from "./betrieb/BetriebErgebnisSection";

export function BetriebSection() {
  const {
    betrieb,
    ende,
    setBetrieb,
    addBetriebskosten,
    updateBetriebskosten,
    removeBetriebskosten,
    addInvestition,
    updateInvestition,
    removeInvestition,
    getBetriebsErgebnisse,
    getEndeErgebnisse,
  } = useCalculatorStore();

  const ergebnisse = getBetriebsErgebnisse();
  const endeErgebnisse = getEndeErgebnisse();
  const kapitalertragsteuerSatz = Math.max(
    0,
    Math.min(100, betrieb.kapitalertragsteuerSatz ?? DEFAULT_KAPITALERTRAGSTEUER_SATZ)
  );

  return (
    <div className="space-y-6 pb-24 md:pb-0">
      <EingabeWarnungen betrieb={betrieb} ende={ende} />
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Betrieb</h2>
        <p className="text-sm text-slate-600">
          Operative Phase der GmbH mit ETF-Investment aus Einlage, Gesellschafterdarlehen und freien Überschüssen sowie separatem Cash-Puffer
        </p>
      </div>

      <SteuerjahrLaufzeitSection betrieb={betrieb} setBetrieb={setBetrieb} />

      <KapitalEtfSection
        betrieb={betrieb}
        setBetrieb={setBetrieb}
        kapitalertragsteuerSatz={kapitalertragsteuerSatz}
      />

      <DarlehenSection betrieb={betrieb} setBetrieb={setBetrieb} />

      <BenefitsSection betrieb={betrieb} setBetrieb={setBetrieb} />

      <FirmenhandySection betrieb={betrieb} setBetrieb={setBetrieb} />

      <StillerGesellschafterSection betrieb={betrieb} setBetrieb={setBetrieb} />

      <InvestitionenSection
        betrieb={betrieb}
        addInvestition={addInvestition}
        updateInvestition={updateInvestition}
        removeInvestition={removeInvestition}
      />

      {/* Operating costs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-1">Laufende Betriebskosten (jährlich)</h3>
        <p className="text-xs text-gray-400 mb-4">
          Alle Positionen reduzieren den steuerpflichtigen Gewinn direkt. Das Firmenhandy
          wird – sofern aktiv – nur im jeweiligen Ersatzjahr als Betriebsausgabe berücksichtigt
          (Sofortabschreibung).
        </p>
        <KostenListe
          kosten={betrieb.kosten}
          onAdd={addBetriebskosten}
          onUpdate={updateBetriebskosten}
          onRemove={removeBetriebskosten}
          showPeriode
        />
      </div>

      <ZielnettoSection betrieb={betrieb} setBetrieb={setBetrieb} ergebnisse={ergebnisse} />

      <BetriebErgebnisSection
        betrieb={betrieb}
        ende={ende}
        ergebnisse={ergebnisse}
        endeErgebnisse={endeErgebnisse}
        kapitalertragsteuerSatz={kapitalertragsteuerSatz}
      />
    </div>
  );
}

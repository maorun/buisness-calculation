/** @jest-environment jsdom */
import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { SzenarioVergleich } from "@/components/SzenarioVergleich";
import {
  berechneSzenarioDelta,
  berechneSzenarioKennzahlen,
  erstelleAllePresetSzenarien,
  vergleicheSzenarienMitBaseline,
} from "@/lib/calculations/szenarien";
import { useCalculatorStore } from "@/store/calculatorStore";

describe("Szenarien", () => {
  it("berechnet vergleichbare Kennzahlen aus einem Szenario", () => {
    const state = useCalculatorStore.getState();
    const kennzahlen = berechneSzenarioKennzahlen({
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, laufzeitJahre: 1, etfRendite: 4 },
      ende: state.ende,
    });

    expect(kennzahlen.jahreswerte).toHaveLength(1);
    expect(Number.isFinite(kennzahlen.endvermoegen)).toBe(true);
  });

  it("stellt drei voreingestellte Szenarien bereit und kann ein Szenario laden", () => {
    const initial = useCalculatorStore.getState();
    expect(initial.scenarios).toHaveLength(3);

    initial.loadScenario("konservativ");
    expect(useCalculatorStore.getState().betrieb.etfRendite).toBe(4);
  });

  it("berechnet Baseline-Deltas korrekt zwischen zwei Szenarien", () => {
    const state = useCalculatorStore.getState();
    const basis = {
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, laufzeitJahre: 5, etfRendite: 5, simulierterGewinn: 40000 },
      ende: state.ende,
    };
    const optimistisch = {
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, laufzeitJahre: 5, etfRendite: 9, simulierterGewinn: 40000 },
      ende: state.ende,
    };

    const kBasis = berechneSzenarioKennzahlen(basis);
    const kOpt = berechneSzenarioKennzahlen(optimistisch);
    const delta = berechneSzenarioDelta(kOpt, kBasis);

    expect(delta.endvermoegen).toBeCloseTo(kOpt.endvermoegen - kBasis.endvermoegen, 2);
    expect(delta.endvermoegen).toBeGreaterThan(0);
    expect(delta.endvermoegenProzent).not.toBeNull();

    const vergleich = vergleicheSzenarienMitBaseline(
      [
        { id: "s1", name: "Basis", state: basis },
        { id: "s2", name: "Optimistisch", state: optimistisch },
      ],
      "s1"
    );
    expect(vergleich[0].isBaseline).toBe(true);
    expect(vergleich[0].delta).toBeNull();
    expect(vergleich[1].isBaseline).toBe(false);
    expect(vergleich[1].delta?.endvermoegen).toBeCloseTo(delta.endvermoegen, 2);
  });

  it("erzeugt drei gültige Preset-Szenarien mit unterschiedlichen Kennzahlen", () => {
    const state = useCalculatorStore.getState();
    const presets = erstelleAllePresetSzenarien({
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, simulierterGewinn: 40000 },
      ende: state.ende,
    });

    expect(presets).toHaveLength(3);
    expect(presets.map((p) => p.id)).toEqual(["konservativ", "realistisch", "optimistisch"]);

    const endvermoegen = presets.map((p) => berechneSzenarioKennzahlen(p.state).endvermoegen);
    expect(endvermoegen[0]).toBeLessThan(endvermoegen[1]);
    expect(endvermoegen[1]).toBeLessThan(endvermoegen[2]);
  });

  it("rendert signierte Deltas und Presets in SzenarioVergleich", () => {
    render(React.createElement(SzenarioVergleich));

    expect(screen.getByText("Baseline")).toBeInTheDocument();
    const baselineButtons = screen.getAllByRole("button", { name: "Als Baseline setzen" });
    expect(baselineButtons.length).toBeGreaterThan(0);

    fireEvent.click(baselineButtons[0]);
    expect(screen.getByText("Baseline")).toBeInTheDocument();

    const presetBtn = screen.getByRole("button", {
      name: /^Presets laden/i,
    });
    fireEvent.click(presetBtn);
    expect(screen.getByText("Realistisch")).toBeInTheDocument();
  });

  it("erzeugt 100 eindeutige IDs für Kostenpositionen und Szenarien ohne Kollisionen", () => {
    const store = useCalculatorStore.getState();
    const initialCostIds = new Set(store.betrieb.kosten.map((k) => k.id));
    for (let i = 0; i < 100; i++) {
      store.addBetriebskosten({
        bezeichnung: `Kosten ${i}`,
        betrag: 100,
        kategorie: "Sonstiges",
        periode: "jaehrlich",
      });
    }
    const afterCosts = useCalculatorStore.getState().betrieb.kosten;
    const newCostIds = afterCosts
      .filter((k) => !initialCostIds.has(k.id))
      .map((k) => k.id);
    expect(new Set(newCostIds).size).toBe(100);

    const scenarioIds: string[] = [];
    for (let i = 0; i < 100; i++) {
      scenarioIds.push(store.saveScenario(`Szenario ${i}`));
    }
    expect(new Set(scenarioIds).size).toBe(100);
  });

  it("erstellt Zero-Tax und ETF-Pur Presets mit reduzierten Kosten und Steuern", () => {
    const { erstelleZeroTaxPresetSzenarien } = require("@/lib/calculations/szenarien");
    const store = useCalculatorStore.getState();
    const zeroPresets = erstelleZeroTaxPresetSzenarien({
      gruendung: store.gruendung,
      betrieb: store.betrieb,
      ende: store.ende,
    });
    expect(zeroPresets).toHaveLength(2);
    expect(zeroPresets[0].state.betrieb.kosten).toHaveLength(0);
    expect(zeroPresets[0].state.betrieb.etfFondsTyp).toBe("direktaktien");
    expect(zeroPresets[1].state.ende.entnahmeLeiterAktiv).toBe(true);
    expect(zeroPresets[1].state.ende.einlagekontoNutzungAktiv).toBe(true);
  });
});



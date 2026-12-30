/** @jest-environment jsdom */
import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  berechneMinimalenGeldeinsatz,
  ermittleSteuerOptimierungsVorschlaege,
  exportiereOptimiererEmpfehlungen,
} from "@/lib/calculations/optimierer";
import { SteuerOptimiererPanel } from "@/components/SteuerOptimiererPanel";
import { useCalculatorStore } from "@/store/calculatorStore";

describe("Steuer-Optimierer & Minimaler Geldeinsatz", () => {
  beforeEach(() => {
    localStorage.clear();
    useCalculatorStore.getState().reset();
  });

  it("recommends parameter changes that strictly reduce total tax on a high-tax baseline", () => {
    const store = useCalculatorStore.getState();
    const state = {
      gruendung: store.gruendung,
      betrieb: {
        ...store.betrieb,
        startkapital: 150000,
        simulierterGewinn: 50000,
        geschaeftsfuehrergehalt: 25000,
        etfFondsTyp: "aktien" as const,
      },
      ende: {
        ...store.ende,
        gewinnausschuettung: 20000,
        ausschuettungVerfahren: "abgeltung" as const,
      },
    };

    const analyse = ermittleSteuerOptimierungsVorschlaege(state);
    expect(analyse.gesamtSteuernAktuell).toBeGreaterThan(0);
    expect(analyse.effektiveSteuerquoteProzent).toBeGreaterThan(0);
    expect(analyse.vorschlaege.length).toBeGreaterThan(0);
    expect(analyse.vorschlaege[0].steuerersparnisGeschaetzt).toBeGreaterThan(0);

    const exportJson = exportiereOptimiererEmpfehlungen(analyse);
    const parsed = JSON.parse(exportJson);
    expect(parsed.vorschlaege.length).toBe(analyse.vorschlaege.length);
  });

  it("computes lower minimalerGeldeinsatz when operating costs are lower or ETF return is higher", () => {
    const store = useCalculatorStore.getState();
    const baseState = {
      gruendung: store.gruendung,
      betrieb: {
        ...store.betrieb,
        etfRendite: 6,
        kosten: [{ id: "k1", bezeichnung: "Kosten", betrag: 3000, periode: "jaehrlich" as const }],
      },
      ende: store.ende,
    };

    const lowCostState = {
      ...baseState,
      betrieb: {
        ...baseState.betrieb,
        kosten: [{ id: "k1", bezeichnung: "Kosten", betrag: 500, periode: "jaehrlich" as const }],
      },
    };

    const highReturnState = {
      ...baseState,
      betrieb: {
        ...baseState.betrieb,
        etfRendite: 10,
      },
    };

    const baseMin = berechneMinimalenGeldeinsatz(baseState);
    const lowCostMin = berechneMinimalenGeldeinsatz(lowCostState);
    const highReturnMin = berechneMinimalenGeldeinsatz(highReturnState);

    expect(lowCostMin.fuerLaufendeKosten).toBeLessThan(baseMin.fuerLaufendeKosten);
    expect(highReturnMin.fuerGrundfreibetragEntnahme).toBeLessThan(
      baseMin.fuerGrundfreibetragEntnahme
    );
  });

  it("renders SteuerOptimiererPanel and applies recommendation on click", () => {
    useCalculatorStore.getState().setBetrieb({
      startkapital: 150000,
      geschaeftsfuehrergehalt: 24000,
    });

    render(React.createElement(SteuerOptimiererPanel));

    expect(screen.getAllByText(/Minimaler Geldeinsatz/i).length).toBeGreaterThan(0);
    const applyButtons = screen.getAllByRole("button", { name: "Vorschlag anwenden" });
    expect(applyButtons.length).toBeGreaterThan(0);

    fireEvent.click(applyButtons[0]);
    const nextState = useCalculatorStore.getState();
    expect(
      nextState.betrieb.geschaeftsfuehrergehalt === 0 ||
        nextState.betrieb.etfFondsTyp === "direktaktien" ||
        nextState.ende.entnahmeLeiterAktiv === true
    ).toBe(true);
  });

  it("evaluates multi-lever search, capital-vs-time curve, threshold capital, and sensitivity", () => {
    const {
      sucheMultiHebelKombinationen,
      berechneKapitalZeitKurve,
      berechneKritischesSchwellenkapital,
      berechneSensitivitaet,
    } = require("@/lib/calculations/optimierer");

    const store = useCalculatorStore.getState();
    const state = {
      gruendung: store.gruendung,
      betrieb: {
        ...store.betrieb,
        startkapital: 150000,
        simulierterGewinn: 40000,
        geschaeftsfuehrergehalt: 20000,
        gewerbesteuerSatz: 14,
      },
      ende: {
        ...store.ende,
        gewinnausschuettung: 15000,
        ausschuettungVerfahren: "abgeltung" as const,
      },
    };

    const kombi = sucheMultiHebelKombinationen(state);
    expect(kombi.kombinierteSteuer).toBeLessThanOrEqual(kombi.einzelBesteSteuer);

    const minSplit = berechneMinimalenGeldeinsatz(state, 1200, 50);
    expect(minSplit.fuerZielNettoMonatlich).toBeGreaterThan(0);
    expect(minSplit.mitDarlehensSplit?.darlehen).toBeGreaterThan(0);

    const kurve = berechneKapitalZeitKurve(state, 250000);
    expect(kurve.length).toBe(5);
    expect(kurve[4].minKapital).toBeLessThan(kurve[0].minKapital);

    const schwelleLow = berechneKritischesSchwellenkapital({
      ...state,
      betrieb: { ...state.betrieb, kosten: [{ id: "k1", bezeichnung: "K", betrag: 500, periode: "jaehrlich" as const }] },
    });
    const schwelleHigh = berechneKritischesSchwellenkapital({
      ...state,
      betrieb: { ...state.betrieb, kosten: [{ id: "k1", bezeichnung: "K", betrag: 3000, periode: "jaehrlich" as const }] },
    });
    expect(schwelleHigh).toBeGreaterThan(schwelleLow);

    const sens = berechneSensitivitaet(state);
    expect(sens.length).toBeGreaterThan(0);
    expect(Math.abs(sens[0].steuerAenderungEuro)).toBeGreaterThanOrEqual(
      Math.abs(sens[sens.length - 1].steuerAenderungEuro)
    );
  });
});


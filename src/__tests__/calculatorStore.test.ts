/** @jest-environment jsdom */

import { useCalculatorStore } from "@/store/calculatorStore";

describe("calculatorStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useCalculatorStore.getState().reset();
  });

  it("updates gruendung, betrieb, and ende slices", () => {
    const store = useCalculatorStore.getState();

    store.setGruendung({ kosten: [{ id: "g1", bezeichnung: "Notar", betrag: 2222 }] });
    store.setBetrieb({ startkapital: 50000, etfRendite: 8 });
    store.setEnde({ laufzeitJahre: 12, persoenlicherSteuersatz: 38 });

    const next = useCalculatorStore.getState();
    expect(next.gruendung.kosten[0].betrag).toBe(2222);
    expect(next.betrieb.startkapital).toBe(50000);
    expect(next.betrieb.etfRendite).toBe(8);
    expect(next.ende.laufzeitJahre).toBe(12);
    expect(next.ende.persoenlicherSteuersatz).toBe(38);
  });

  it("manages scenario CRUD (save, load, delete, loadPresetScenarios)", () => {
    const store = useCalculatorStore.getState();
    store.setBetrieb({ startkapital: 99000, etfRendite: 6.5 });

    const id = store.saveScenario("Mein Test-Szenario", "Beschreibung");
    let current = useCalculatorStore.getState();
    expect(current.scenarios.some((s) => s.id === id && s.name === "Mein Test-Szenario")).toBe(true);

    // Mutate state, then load saved scenario back
    store.setBetrieb({ startkapital: 1000, etfRendite: 2 });
    store.loadScenario(id);
    current = useCalculatorStore.getState();
    expect(current.betrieb.startkapital).toBe(99000);
    expect(current.betrieb.etfRendite).toBe(6.5);

    // Delete scenario
    store.deleteScenario(id);
    expect(useCalculatorStore.getState().scenarios.some((s) => s.id === id)).toBe(false);

    // Load presets adds missing preset ("realistisch")
    store.loadPresetScenarios();
    expect(useCalculatorStore.getState().scenarios.some((s) => s.id === "realistisch")).toBe(true);
  });

  it("manages gruendung and betrieb cost items", () => {
    const store = useCalculatorStore.getState();
    const initialCount = store.betrieb.kosten.length;

    store.addBetriebskosten({
      bezeichnung: "Steuerberater",
      betrag: 1800,
      kategorie: "Beratung",
      periode: "jaehrlich",
    });
    let kosten = useCalculatorStore.getState().betrieb.kosten;
    expect(kosten).toHaveLength(initialCount + 1);
    const added = kosten[kosten.length - 1];

    store.updateBetriebskosten(added.id, { betrag: 2000 });
    expect(useCalculatorStore.getState().betrieb.kosten.find((k) => k.id === added.id)?.betrag).toBe(2000);

    store.removeBetriebskosten(added.id);
    expect(useCalculatorStore.getState().betrieb.kosten).toHaveLength(initialCount);
  });

  it("loads valid state via loadState, rejects invalid payloads, and persists to localStorage", () => {
    const store = useCalculatorStore.getState();
    store.loadState({
      betrieb: {
        ...store.betrieb,
        startkapital: 123456,
      },
    });
    expect(useCalculatorStore.getState().betrieb.startkapital).toBe(123456);

    const persistedRaw = localStorage.getItem("gmbh-kalkulator");
    expect(persistedRaw).not.toBeNull();
    expect(persistedRaw).toContain("123456");

    expect(() => store.loadState({ betrieb: { startkapital: "ungültig" } } as never)).toThrow();

    store.reset();
    expect(useCalculatorStore.getState().betrieb.startkapital).toBe(12500);
  });
});

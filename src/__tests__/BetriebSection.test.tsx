/** @jest-environment jsdom */

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BetriebSection } from "@/components/BetriebSection";
import { useCalculatorStore } from "@/store/calculatorStore";
import {
  berechneGesamtvergleichKpi,
  formatSignedEuro,
  formatSignedPercent,
} from "@/lib/calculations/gesamtvergleich";

function setStoreState() {
  useCalculatorStore.setState({
    gruendung: {
      kosten: [],
    },
    betrieb: {
      startkapital: 12500,
      jaehrlicherCashZuschuss: 2400,
      simulierterGewinn: 0,
      persoenlicherGrenzsteuersatz: undefined,
      zielnettoGesellschafter: 36000,
      geschaeftsfuehrergehalt: 17000,
      darlehen: {
        betrag: 47500,
        zinssatz: 3,
        monatlicherZuschuss: 0,
        endfaellig: true,
      },
      etfRendite: 5,
      laufzeitJahre: 10,
      kosten: [],
      benefits: {
        tankgutschein: 50,
        strategieessen: 0,
        essenszuschussProTag: 0,
        essenszuschussTageProJahr: 0,
      },
      firmenhandy: {
        aktiv: true,
        anschaffungskosten: 1000,
        restwertQuote: 0.1,
        ersatzzyklusJahre: 3,
        erstanschaffungJahr: 1,
      },
      stillerGesellschafter: {
        aktiv: false,
        typ: "typisch",
        einlage: 25000,
        gewinnbeteiligungProzent: 20,
        zinssatz: 4,
      },
    },
    ende: {
      geschaeftsfuehrergehalt: 0,
      stammkapitalErhoehungEtf: 0,
      gehaltBereich1: 0,
      teiltilgungBereich1: 0,
      gewinnausschuettung: 0,
      tilgungsrate: 0,
      laufzeitJahre: 5,
      zielnettoBereich1: 17000,
      zielnettoBereich2: 17000,
    },
  });
}

describe("BetriebSection", () => {
  beforeEach(() => {
    localStorage.clear();
    setStoreState();
  });

  it("shows Geldentwicklung im Betrieb (Gesamt) for full runtime without Gesellschafter income", () => {
    render(<BetriebSection />);

    expect(screen.getByText("Geldentwicklung im Betrieb (Gesamt)")).toBeTruthy();
    // Should NOT show the old labels
    expect(screen.queryByText("GmbH-Geldentwicklung (Jahr 1)")).toBeNull();
    expect(screen.queryByText("Geldentwicklung im Betrieb (Jahr 1)")).toBeNull();
    // The aria-label should reflect the GmbH net asset direction
    const ariaEl =
      screen.queryByLabelText("GmbH-Nettovermögen ist gewachsen") ??
      screen.queryByLabelText("GmbH-Nettovermögen ist geschrumpft");
    expect(ariaEl).not.toBeNull();
  });

  it("renders the personal marginal tax rate input for private comparison", () => {
    render(<BetriebSection />);
    expect(screen.getByText("Persönlicher Grenzsteuersatz des Gesellschafters (%)")).toBeTruthy();
  });

  it("renders the capital gains tax input for private comparison", () => {
    render(<BetriebSection />);
    expect(screen.getByText("Kapitalertragsteuer für Privatvergleich (%)")).toBeTruthy();
  });

  it("renders meal subsidy inputs", () => {
    render(<BetriebSection />);
    expect(screen.getByText("Essenszuschuss (€/Tag)")).toBeTruthy();
    expect(screen.getByText("Geförderte Tage Essenszuschuss (pro Jahr)")).toBeTruthy();
    expect(screen.getByText("Default: 7,67 € pro gefördertem Tag · aktuell steuerfrei bis zu diesem Wert")).toBeTruthy();
  });

  it("shows a hint when the meal subsidy exceeds the current reference value", () => {
    useCalculatorStore.setState((state) => ({
      ...state,
      betrieb: {
        ...state.betrieb,
        benefits: {
          ...state.betrieb.benefits,
          essenszuschussProTag: 8,
        },
      },
    }));

    render(<BetriebSection />);

    expect(
      screen.getByText(/Hinweis: Über 7,67 €\/Tag kann die steuerliche Behandlung abweichen\./)
    ).toBeTruthy();
  });

  it("lists the most important drivers with euro and percentage impact", () => {
    render(<BetriebSection />);

    const treiberBlock = screen.getByText("Wichtigste Treiber").closest("div");
    expect(treiberBlock).not.toBeNull();
    expect(treiberBlock?.textContent).toMatch(/Steuerlast/);
    expect(treiberBlock?.textContent).toMatch(/\d+,\d{2} €/);
    expect(treiberBlock?.textContent).toMatch(/\d+,\d{2}% des Gesamtvorteils/);
  });

  it("merges the overall Betrieb-und-Ende KPI into the existing decision area", () => {
    const state = useCalculatorStore.getState();
    const gesamtvergleich = berechneGesamtvergleichKpi(
      state.betrieb,
      state.ende.laufzeitJahre,
      state.getEndeErgebnisse(),
      state.getBetriebsErgebnisse()
    );

    render(<BetriebSection />);

    expect(screen.getByText("Entscheidungsfläche: Lohnt sich die GmbH?")).toBeTruthy();
    expect(screen.getByText(/Vorteilhaftigkeitskennzahl gesamt \(Betrieb \+ Ende\):/)).toBeTruthy();
    expect(screen.getByText(`Vorteilhaftigkeitskennzahl gesamt (Betrieb + Ende): ${formatSignedEuro(gesamtvergleich.vorteil)} gegenüber Privat`)).toBeTruthy();
    expect(screen.getByText(new RegExp(`${gesamtvergleich.gewinnerText}.*${formatSignedPercent(gesamtvergleich.vorteilProzent).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`))).toBeTruthy();
    expect(screen.getByText("Gesamtvergleich Betrieb + Ende")).toBeTruthy();
  });

  it("adds Steuerberater & Jahresabschluss cost preset to betrieb.kosten", () => {
    render(<BetriebSection />);
    const presetButton = screen.getByRole("button", {
      name: /\+ Steuerberater \/ Jahresabschluss \(klein: 1\.500 €\)/,
    });
    fireEvent.click(presetButton);

    const kosten = useCalculatorStore.getState().betrieb.kosten;
    expect(kosten.some((k) => k.bezeichnung === "Steuerberater & Jahresabschluss" && k.betrag === 1500)).toBe(true);
  });

  it("updates gewerbesteuerSatz to 14 % when entering Hebesatz 400 %", () => {
    render(<BetriebSection />);
    const hebesatzLabel = screen.getByText("Gewerbesteuer-Hebesatz (%)");
    const container = hebesatzLabel.closest("div");
    const input = container?.querySelector("input");
    expect(input).not.toBeNull();

    fireEvent.change(input!, { target: { value: "450" } });
    expect(useCalculatorStore.getState().betrieb.gewerbesteuerSatz).toBe(15.75);
    fireEvent.change(input!, { target: { value: "400" } });
    expect(useCalculatorStore.getState().betrieb.gewerbesteuerSatz).toBe(14);
  });

  it("resets operating costs to 0 € when clicking Minimal-Kosten (0 €)", () => {
    useCalculatorStore.getState().addBetriebskosten({
      bezeichnung: "Testkosten",
      betrag: 1200,
      kategorie: "Sonstiges",
      periode: "jaehrlich",
    });
    render(<BetriebSection />);
    fireEvent.click(screen.getByRole("button", { name: "Minimal-Kosten (0 €)" }));
    expect(useCalculatorStore.getState().betrieb.kosten.every((k) => k.betrag === 0)).toBe(true);
  });

  it("sets salary, target net, and benefits to 0 when clicking Reine Thesaurierung", () => {
    render(<BetriebSection />);
    fireEvent.click(screen.getByRole("button", { name: /Reine Thesaurierung/i }));
    const b = useCalculatorStore.getState().betrieb;
    expect(b.geschaeftsfuehrergehalt).toBe(0);
    expect(b.zielnettoGesellschafter).toBe(0);
    expect(b.benefits.tankgutscheinAktiv).toBe(false);
  });
});


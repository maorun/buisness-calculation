/** @jest-environment jsdom */

import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import Home from "@/app/page";
import { useCalculatorStore } from "@/store/calculatorStore";

function resetStoreState() {
  useCalculatorStore.setState({
    gruendung: {
      kosten: [],
    },
    betrieb: {
      startkapital: 12500,
      jaehrlicherCashZuschuss: 2400,
      simulierterGewinn: 0,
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

describe("Dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreState();
  });

  it("renders the summary dashboard with the key KPI labels on the main page", () => {
    render(<Home />);

    expect(screen.getByText("Dashboard")).toBeTruthy();
    expect(screen.getByText("Kritische Kennzahlen")).toBeTruthy();
    expect(screen.getByText("Endvermögen")).toBeTruthy();
    expect(screen.getByText("GmbH-Vorteil")).toBeTruthy();
    expect(screen.getByText("Break-even")).toBeTruthy();
    expect(screen.getByText("Nettogewinn")).toBeTruthy();
    expect(screen.getByText("Steuerlast")).toBeTruthy();
    expect(screen.getByText("Liquidität")).toBeTruthy();
    expect(screen.getByText("Darlehensentwicklung")).toBeTruthy();
    expect(screen.getByText("Annualized Cashflow")).toBeTruthy();
  });

  it("updates the dashboard values when the underlying store changes", () => {
    render(<Home />);

    const endCard = screen.getByText("Endvermögen").closest("div");
    const previousValue = endCard?.textContent ?? "";

    act(() => {
      useCalculatorStore.setState((state) => ({
        ...state,
        betrieb: {
          ...state.betrieb,
          startkapital: 250000,
        },
      }));
    });

    const updatedCard = screen.getByText("Endvermögen").closest("div");
    const nextValue = updatedCard?.textContent ?? "";

    expect(nextValue).not.toBe(previousValue);
  });

  it("provides direct access to documented tax assumptions", () => {
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: "Steuerannahmen" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Steuersätze und Freibeträge")).toBeTruthy();
    expect(screen.getByText("Steuerjahr", { exact: true })).toBeTruthy();
    expect(screen.getByText("Die Vorabpauschale verwendet 70 % des jeweiligen Basiszinses; negative Werte werden nicht angesetzt.")).toBeTruthy();
  });

  it("exports parameters as JSON and restores gruendung, betrieb, and ende state on JSON file import", async () => {
    let exportedBlob: Blob | null = null;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn((blob: Blob) => {
      exportedBlob = blob;
      return "blob:mock-url";
    });
    URL.revokeObjectURL = jest.fn();

    try {
      act(() => {
        useCalculatorStore.setState((state) => ({
          ...state,
          gruendung: {
            kosten: [{ id: "k1", bezeichnung: "Notar", betrag: 1999 }],
          },
          betrieb: {
            ...state.betrieb,
            startkapital: 77777,
          },
          ende: {
            ...state.ende,
            laufzeitJahre: 12,
          },
        }));
      });

      render(<Home />);
      fireEvent.click(screen.getByRole("button", { name: "JSON exportieren" }));

      expect(exportedBlob).not.toBeNull();
      const exportedText = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(exportedBlob!);
      });
      const exportedPayload = JSON.parse(exportedText);
      expect(exportedPayload.gruendung.kosten[0].betrag).toBe(1999);
      expect(exportedPayload.betrieb.startkapital).toBe(77777);
      expect(exportedPayload.ende.laufzeitJahre).toBe(12);

      // Reset store to different values, then import exported JSON file
      act(() => {
        resetStoreState();
      });
      expect(useCalculatorStore.getState().betrieb.startkapital).toBe(12500);

      const fileInput = screen.getByLabelText("JSON-Datei importieren") as HTMLInputElement;
      const mockFile = new File([exportedText], "gmbh-kalkulator-parameter.json", {
        type: "application/json",
      });
      Object.defineProperty(mockFile, "text", {
        value: async () => exportedText,
      });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [mockFile] } });
      });

      const restored = useCalculatorStore.getState();
      expect(restored.gruendung.kosten[0].betrag).toBe(1999);
      expect(restored.betrieb.startkapital).toBe(77777);
      expect(restored.ende.laufzeitJahre).toBe(12);
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });

  it("closes Steuerannahmen and Parameter laden dialogs on Escape and restores focus", () => {
    render(<Home />);

    const steuerBtn = screen.getByRole("button", { name: "Steuerannahmen" });
    fireEvent.click(steuerBtn);
    expect(screen.getByRole("dialog", { name: "Steuerannahmen und Modellregeln" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Steuerannahmen und Modellregeln" })).toBeNull();
    expect(document.activeElement).toBe(steuerBtn);

    const loadBtn = screen.getByRole("button", { name: "Parameter laden" });
    fireEvent.click(loadBtn);
    expect(screen.getByRole("dialog", { name: "Parameter laden" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Parameter laden" })).toBeNull();
    expect(document.activeElement).toBe(loadBtn);
  });

  it("toggles light/dark theme class and persists preference in localStorage", () => {
    render(<Home />);
    const toggleBtn = screen.getByRole("button", { name: "Farbschema wechseln" });
    fireEvent.click(toggleBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("gmbh-kalkulator-theme")).toBe("dark");

    fireEvent.click(toggleBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("gmbh-kalkulator-theme")).toBe("light");
  });
});


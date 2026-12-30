import { berechneBetriebsErgebnisse } from "./betrieb";
import { CalculatorScenario, CalculatorState } from "../types";

export interface SzenarioKennzahlen {
  endvermoegen: number;
  steuerlast: number;
  jaehrlicherCashflow: number;
  jahreswerte: { jahr: number; endvermoegen: number }[];
}

export interface SzenarioDelta {
  endvermoegen: number;
  endvermoegenProzent: number | null;
  steuerlast: number;
  steuerlastProzent: number | null;
  jaehrlicherCashflow: number;
  jaehrlicherCashflowProzent: number | null;
}

export type SzenarioPresetTyp = "konservativ" | "realistisch" | "optimistisch";

export function berechneSzenarioKennzahlen(state: CalculatorState): SzenarioKennzahlen {
  const ergebnisse = berechneBetriebsErgebnisse(state.betrieb);
  const jahreswerte = ergebnisse.map((ergebnis) => ({
    jahr: ergebnis.jahr,
    endvermoegen: ergebnis.details.nettovermoegen ?? ergebnis.gesamtvermoegen,
  }));
  return {
    endvermoegen: jahreswerte.at(-1)?.endvermoegen ?? 0,
    steuerlast: ergebnisse.reduce((sum, ergebnis) => sum + ergebnis.steuer, 0),
    jaehrlicherCashflow: ergebnisse.length
      ? ergebnisse.reduce((sum, ergebnis) => sum + ergebnis.nettogewinn, 0) / ergebnisse.length
      : 0,
    jahreswerte,
  };
}

function berechneProzentDelta(ziel: number, baseline: number): number | null {
  if (Math.abs(baseline) < 0.01) {
    return null;
  }
  return ((ziel - baseline) / Math.abs(baseline)) * 100;
}

export function berechneSzenarioDelta(
  ziel: SzenarioKennzahlen,
  baseline: SzenarioKennzahlen
): SzenarioDelta {
  return {
    endvermoegen: ziel.endvermoegen - baseline.endvermoegen,
    endvermoegenProzent: berechneProzentDelta(ziel.endvermoegen, baseline.endvermoegen),
    steuerlast: ziel.steuerlast - baseline.steuerlast,
    steuerlastProzent: berechneProzentDelta(ziel.steuerlast, baseline.steuerlast),
    jaehrlicherCashflow: ziel.jaehrlicherCashflow - baseline.jaehrlicherCashflow,
    jaehrlicherCashflowProzent: berechneProzentDelta(
      ziel.jaehrlicherCashflow,
      baseline.jaehrlicherCashflow
    ),
  };
}

export function vergleicheSzenarien(szenarien: CalculatorScenario[]) {
  return szenarien.map((szenario) => ({
    ...szenario,
    kennzahlen: berechneSzenarioKennzahlen(szenario.state),
  }));
}

export function vergleicheSzenarienMitBaseline(
  szenarien: CalculatorScenario[],
  baselineId?: string
) {
  const mitKennzahlen = vergleicheSzenarien(szenarien);
  const baseline =
    mitKennzahlen.find((s) => s.id === baselineId) ?? mitKennzahlen[0] ?? null;

  return mitKennzahlen.map((szenario) => ({
    ...szenario,
    isBaseline: baseline ? szenario.id === baseline.id : false,
    delta:
      baseline && szenario.id !== baseline.id
        ? berechneSzenarioDelta(szenario.kennzahlen, baseline.kennzahlen)
        : null,
  }));
}

const PRESET_DEFINITIONEN: Record<
  SzenarioPresetTyp,
  {
    id: string;
    name: string;
    beschreibung: string;
    etfRendite: number;
    inflationsrate: number;
  }
> = {
  konservativ: {
    id: "konservativ",
    name: "Konservativ",
    beschreibung: "Vorsichtige Annahme: 4 % ETF-Rendite, 2,5 % Inflation.",
    etfRendite: 4,
    inflationsrate: 2.5,
  },
  realistisch: {
    id: "realistisch",
    name: "Realistisch",
    beschreibung: "Ausgewogene Annahme: 7 % ETF-Rendite, 2,0 % Inflation.",
    etfRendite: 7,
    inflationsrate: 2,
  },
  optimistisch: {
    id: "optimistisch",
    name: "Optimistisch",
    beschreibung: "Wachstumsannahme: 9 % ETF-Rendite, 1,5 % Inflation.",
    etfRendite: 9,
    inflationsrate: 1.5,
  },
};

export function erstellePresetSzenario(
  typ: SzenarioPresetTyp,
  basisState: CalculatorState
): CalculatorScenario {
  const def = PRESET_DEFINITIONEN[typ];
  return {
    id: def.id,
    name: def.name,
    beschreibung: def.beschreibung,
    state: {
      ...basisState,
      gruendung: {
        ...basisState.gruendung,
        kosten: basisState.gruendung.kosten.map((k) => ({ ...k })),
      },
      betrieb: {
        ...basisState.betrieb,
        etfRendite: def.etfRendite,
        inflationsrate: def.inflationsrate,
        kosten: basisState.betrieb.kosten.map((k) => ({ ...k })),
        darlehen: { ...basisState.betrieb.darlehen },
        benefits: {
          ...basisState.betrieb.benefits,
          dienstwagen: basisState.betrieb.benefits.dienstwagen
            ? { ...basisState.betrieb.benefits.dienstwagen }
            : undefined,
        },
        firmenhandy: basisState.betrieb.firmenhandy
          ? { ...basisState.betrieb.firmenhandy }
          : undefined,
        stillerGesellschafter: basisState.betrieb.stillerGesellschafter
          ? { ...basisState.betrieb.stillerGesellschafter }
          : undefined,
        holding: basisState.betrieb.holding
          ? { ...basisState.betrieb.holding }
          : undefined,
      },
      ende: {
        ...basisState.ende,
        holding: basisState.ende.holding
          ? { ...basisState.ende.holding }
          : undefined,
        benefitAktiv: basisState.ende.benefitAktiv
          ? { ...basisState.ende.benefitAktiv }
          : undefined,
      },
    },
  };
}

export function erstelleAllePresetSzenarien(
  basisState: CalculatorState
): CalculatorScenario[] {
  return [
    erstellePresetSzenario("konservativ", basisState),
    erstellePresetSzenario("realistisch", basisState),
    erstellePresetSzenario("optimistisch", basisState),
  ];
}

export function erstelleZeroTaxPresetSzenarien(
  basisState: CalculatorState
): CalculatorScenario[] {
  const etfPur: CalculatorScenario = {
    id: "etf-pur",
    name: "ETF-Pur (Minimal-Kosten)",
    beschreibung: "Reine Thesaurierung: 0 € Gehalt, 0 € Benefits, minimale Fixkosten & Direktaktien (§ 8b KStG).",
    state: {
      ...basisState,
      betrieb: {
        ...basisState.betrieb,
        geschaeftsfuehrergehalt: 0,
        zielnettoGesellschafter: 0,
        simulierterGewinn: 0,
        etfFondsTyp: "direktaktien",
        ihkBefreiungAktiv: true,
        kosten: [],
        benefits: {
          ...basisState.betrieb.benefits,
          tankgutscheinAktiv: false,
          essenszuschussAktiv: false,
          strategieessenAktiv: false,
          bavAktiv: false,
          internetPauschaleAktiv: false,
          vermoegenswirksameLeistungenAktiv: false,
          dienstwagen: basisState.betrieb.benefits.dienstwagen
            ? { ...basisState.betrieb.benefits.dienstwagen, aktiv: false }
            : undefined,
        },
        firmenhandy: {
          ...(basisState.betrieb.firmenhandy ?? { anschaffungskosten: 1000, restwertQuote: 0.1, ersatzzyklusJahre: 3, aktiv: false }),
          aktiv: false,
        },
      },
    },
  };

  const nullSteuerEntnahme: CalculatorScenario = {
    id: "null-steuer-entnahme",
    name: "0-€-Steuer-Entnahme",
    beschreibung: "Entnahme-Leiter im Grundfreibetrag + Einlagekonto + Teileinkünfteverfahren.",
    state: {
      ...basisState,
      ende: {
        ...basisState.ende,
        entnahmeLeiterAktiv: true,
        einlagekontoNutzungAktiv: true,
        ausschuettungVerfahren: "teileinkuenfte",
      },
    },
  };

  return [etfPur, nullSteuerEntnahme];
}

export function erstelleStressTestSzenarien(
  basisState: CalculatorState
): CalculatorScenario[] {
  const crashSequenz = [-25, -10, 4, 7, 7, 7, 7, 7, 7, 7];
  const stagnationSequenz = [0, 1, 1, 0, 2, 7, 7, 7, 7, 7];

  return [
    {
      id: "stress-crash-frueh",
      name: "Stresstest: Früher Crash (-25 % / -10 %)",
      beschreibung: "Testet Verlustvortrag und 0 € Vorabpauschale bei einem frühen Markteinbruch.",
      state: {
        ...basisState,
        betrieb: {
          ...basisState.betrieb,
          renditeSequenz: crashSequenz,
        },
      },
    },
    {
      id: "stress-stagnation",
      name: "Stresstest: 5 Jahre Stagnation",
      beschreibung: "Testet Fixkosten-Deckung und minimalen Geldeinsatz bei 5 Jahren Seitwärtsmarkt.",
      state: {
        ...basisState,
        betrieb: {
          ...basisState.betrieb,
          renditeSequenz: stagnationSequenz,
        },
      },
    },
  ];
}



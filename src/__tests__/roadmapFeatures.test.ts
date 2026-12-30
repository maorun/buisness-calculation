import {
  berechneAtypischStilleVsDarlehen,
  berechneFamilienFreibetragKapazitaet,
} from "@/lib/calculations/steuer";
import { berechneBetriebsErgebnisse } from "@/lib/calculations/betrieb";
import {
  berechneGesundheitsfoerderungJaehrlich,
  berechneKinderbetreuungJaehrlich,
  berechneMitarbeiterbeteiligungJaehrlich,
  bewerteBenefitEffizienz,
} from "@/lib/calculations/benefits";
import {
  berechneParagraph23PrivatBenchmark,
  berechneParagraph34aVergleich,
} from "@/lib/calculations/privatvergleich";
import {
  berechneFreiwilligeGkvAufAusschuettung,
  berechneGuenstigerpruefungAusschuettung,
  berechneHoldingDarlehensRecyclingKaskade,
  berechneMehrjahresLiquidationsSolver,
  berechneSabbaticalNullSteuerAusschuettung,
} from "@/lib/calculations/ende";
import { erstelleStressTestSzenarien } from "@/lib/calculations/szenarien";
import { useCalculatorStore } from "@/store/calculatorStore";

describe("Erweiterte 0-€-Steuer- & Optimierungs-Funktionen", () => {
  beforeEach(() => {
    useCalculatorStore.getState().reset();
  });

  it("models § 6a Pensionszusage, § 10d loss carryback, family shifting, and Streubesitz dividends in betrieb", () => {
    const base = useCalculatorStore.getState().betrieb;

    const normal = berechneBetriebsErgebnisse({
      ...base,
      simulierterGewinn: 40000,
      geschaeftsfuehrergehalt: 0,
      laufzeitJahre: 2,
    });
    const mitPension = berechneBetriebsErgebnisse({
      ...base,
      simulierterGewinn: 40000,
      geschaeftsfuehrergehalt: 0,
      pensionszusageJaehrlich: 15000,
      laufzeitJahre: 2,
    });
    expect(mitPension[0].steuer).toBeLessThan(normal[0].steuer);
    expect(mitPension[0].details.kumuliertePensionsrueckstellung).toBe(15000);

    const mitFamilie = berechneBetriebsErgebnisse({
      ...base,
      geschaeftsfuehrergehalt: 24000,
      familienFreibetragPersonen: 1,
      laufzeitJahre: 1,
    });
    const ohneFamilie = berechneBetriebsErgebnisse({
      ...base,
      geschaeftsfuehrergehalt: 24000,
      familienFreibetragPersonen: 0,
      laufzeitJahre: 1,
    });
    expect(mitFamilie[0].details.gesellschafterSteuerGesamt).toBeLessThan(
      ohneFamilie[0].details.gesellschafterSteuerGesamt
    );
    expect(berechneFamilienFreibetragKapazitaet(2026, false, 1)).toBeGreaterThan(20000);

    const mitStreubesitz = berechneBetriebsErgebnisse({
      ...base,
      etfFondsTyp: "direktaktien",
      startkapital: 100000,
      etfRendite: 10,
      direktaktienDividendenAnteil: 30,
      laufzeitJahre: 1,
    });
    expect(mitStreubesitz[0].details.direktaktienStreubesitzDividende).toBeGreaterThan(0);

    const mitSequenz = berechneBetriebsErgebnisse({
      ...base,
      startkapital: 100000,
      renditeSequenz: [-20, 10],
      verlustruecktragAktiv: true,
      laufzeitJahre: 2,
    });
    expect(mitSequenz[0].details.vorabpauschale ?? 0).toBe(0);
  });

  it("evaluates stacked tax-free benefits, benefit efficiency, and atypisch stille Gesellschaft", () => {
    const baseBenefits = useCalculatorStore.getState().betrieb.benefits;
    const benefits = {
      ...baseBenefits,
      gesundheitsfoerderungAktiv: true,
      gesundheitsfoerderungJaehrlich: 600,
      kinderbetreuungAktiv: true,
      kinderbetreuungMonatlich: 200,
      mitarbeiterbeteiligungAktiv: true,
      mitarbeiterbeteiligungJaehrlich: 2000,
    };
    expect(berechneGesundheitsfoerderungJaehrlich(benefits)).toBe(600);
    expect(berechneKinderbetreuungJaehrlich(benefits)).toBe(2400);
    expect(berechneMitarbeiterbeteiligungJaehrlich(benefits)).toBe(2000);
    expect(bewerteBenefitEffizienz(benefits).length).toBeGreaterThan(0);

    const { berechneBenefitsKosten, berechneKonsumNutzenwertProJahr } = require("@/lib/calculations/benefits");
    const kosten2027 = berechneBenefitsKosten(
      {
        ...benefits,
        tankgutscheinAktiv: false,
        essenszuschussAktiv: false,
        strategieessenAktiv: false,
        bavAktiv: true,
        bavBeitragJaehrlich: 10000,
      },
      2027
    );
    // 8% of 2027 BBG (106,200) = 8,496 + 600 + 2,400 + 2,000 = 13,496
    expect(kosten2027).toBe(13496);

    const konsumMitAuto = berechneKonsumNutzenwertProJahr(1, {
      ...baseBenefits,
      tankgutscheinAktiv: false,
      essenszuschussAktiv: false,
      strategieessenAktiv: false,
      dienstwagen: {
        aktiv: true,
        bruttolistenpreis: 50000,
        methode: "pauschal",
        antriebsart: "elektro",
        jaehrlicheGesamtkosten: 6000,
        anteilPrivatProzent: 40,
        entfernungWohnungArbeitsstaetteKm: 0,
      },
    }, { aktiv: false, anschaffungskosten: 1000, restwertQuote: 0.1, ersatzzyklusJahre: 3 });
    expect(konsumMitAuto).toBe(2400);

    const st = berechneAtypischStilleVsDarlehen(20000, 25, 14, 20);
    expect(st.genutzterGewStFreibetrag).toBe(20000);
    expect(st.vorteilAtypisch).toBeGreaterThan(0);
  });

  it("evaluates § 34a EStG, § 23 EStG, sabbatical zero-tax, voluntary GKV, multi-year liquidation, and holding recycling", () => {
    const p34 = berechneParagraph34aVergleich(100000);
    expect(p34.paragraph34aSteuer).toBeGreaterThan(0);

    const p23 = berechneParagraph23PrivatBenchmark(50000, 7, 10);
    expect(p23.steuer).toBe(0);
    expect(p23.endwertPrivatSteuerfrei).toBeGreaterThan(50000);

    const sab = berechneSabbaticalNullSteuerAusschuettung(2026, false);
    expect(sab.steuer).toBe(0);
    expect(sab.bruttoAusschuettung).toBeGreaterThan(20000);

    const gkvDiv = berechneFreiwilligeGkvAufAusschuettung(20000, 0, 2026, 0);
    expect(gkvDiv).toBeGreaterThan(0);

    const guenst = berechneGuenstigerpruefungAusschuettung(15000, 0.42, 2026, 0, false, 0);
    expect(guenst.steuer).toBe(0);

    const liq = berechneMehrjahresLiquidationsSolver(120000, 25000, 3, 0.42, 2026, false);
    expect(liq.mehrjahresSteuer).toBeLessThan(liq.einjahresSteuer);

    const rec = berechneHoldingDarlehensRecyclingKaskade(100000, 20000, 7, 10);
    expect(rec.holdingEndvermoegen).toBeGreaterThan(300000);

    const state = useCalculatorStore.getState();
    const stress = erstelleStressTestSzenarien({
      gruendung: state.gruendung,
      betrieb: state.betrieb,
      ende: state.ende,
    });
    expect(stress.length).toBe(2);
    expect(stress[0].state.betrieb.renditeSequenz?.[0]).toBeLessThan(0);
  });
});

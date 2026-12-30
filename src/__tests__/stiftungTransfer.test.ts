import {
  FAMILY_FOUNDATION_URL,
  erstelleFamilyFoundationPayload,
  erstelleFamilyFoundationUrl,
} from "@/lib/calculations/stiftungTransfer";
import { BetriebState, EndeState, JahresErgebnis } from "@/lib/types";

const baseBetrieb: BetriebState = {
  steuerjahr: 2025,
  startkapital: 25000,
  jaehrlicherCashZuschuss: 0,
  simulierterGewinn: 0,
  geschaeftsfuehrergehalt: 0,
  darlehen: {
    betrag: 50000,
    zinssatz: 3,
    monatlicherZuschuss: 0,
    endfaellig: true,
  },
  etfRendite: 7.5,
  inflationsrate: 2.2,
  laufzeitJahre: 10,
  sparerpauschbetrag: 1000,
  kosten: [],
  benefits: {
    tankgutschein: 50,
    strategieessen: 0,
    essenszuschussProTag: 7.67,
    essenszuschussTageProJahr: 220,
  },
};

const baseEnde: EndeState = {
  geschaeftsfuehrergehalt: 12000,
  simulierterGewinn: 0,
  persoenlicherSteuersatz: 42,
  stammkapitalErhoehungEtf: 0,
  gehaltBereich1: 0,
  teiltilgungBereich1: 0,
  gewinnausschuettung: 0,
  tilgungsrate: 0,
  laufzeitJahre: 15,
  zielnettoBereich1: 17000,
  zielnettoBereich2: 0,
};

describe("stiftungTransfer", () => {
  it("maps remaining Ende net assets and assumptions into the family-foundation payload", () => {
    const endeErgebnisse: JahresErgebnis[] = [
      {
        jahr: 1,
        gesamtvermoegen: 250000,
        gewinn: 15000,
        steuer: 3000,
        nettogewinn: 12000,
        details: {
          nettovermoegen: 245123.456,
        },
      },
    ];

    const payload = erstelleFamilyFoundationPayload(
      baseBetrieb,
      baseEnde,
      { gmbhGesamtwert: 300000 },
      endeErgebnisse
    );

    expect(payload).toEqual({
      source: "buisness-calculation",
      initialCapital: 245123.46,
      etfReturnRate: 7.5,
      inflationRate: 2.2,
      etfBasisInterestRate: 2.53,
      saverAllowance: 1000,
      projectionYears: 15,
    });
  });

  it("falls back to gmbhGesamtwert and clamps negative values to zero", () => {
    const payload = erstelleFamilyFoundationPayload(
      { ...baseBetrieb, etfRendite: -2, inflationsrate: -1 },
      { ...baseEnde, laufzeitJahre: 0 },
      { gmbhGesamtwert: -5000 },
      []
    );

    expect(payload.initialCapital).toBe(0);
    expect(payload.etfReturnRate).toBe(0);
    expect(payload.inflationRate).toBe(0);
    expect(payload.projectionYears).toBe(1);
  });

  it("builds a valid family-foundation URL with query parameters", () => {
    const payload = erstelleFamilyFoundationPayload(
      baseBetrieb,
      baseEnde,
      { gmbhGesamtwert: 180000 }
    );
    const urlString = erstelleFamilyFoundationUrl(payload);
    const parsed = new URL(urlString);

    expect(urlString.startsWith(FAMILY_FOUNDATION_URL)).toBe(true);
    expect(parsed.searchParams.get("source")).toBe("buisness-calculation");
    expect(parsed.searchParams.get("initialCapital")).toBe("180000");
    expect(parsed.searchParams.get("etfReturnRate")).toBe("7.5");
    expect(parsed.searchParams.get("inflationRate")).toBe("2.2");
    expect(parsed.searchParams.get("etfBasisInterestRate")).toBe("2.53");
    expect(parsed.searchParams.get("saverAllowance")).toBe("1000");
    expect(parsed.searchParams.get("projectionYears")).toBe("15");
  });

  it("computes 0 € gift tax for transfers within ErbStG family allowances", () => {
    const { berechneErbStGTransferKapazitaet } = require("@/lib/calculations/stiftungTransfer");
    const res = berechneErbStGTransferKapazitaet(700000, 1, true);
    expect(res.freibetragGesamt).toBe(900000);
    expect(res.steuerfreiUebertragbar).toBe(700000);
    expect(res.geschaetzteSchenkungsteuer).toBe(0);
  });

  it("flags ETF-only GmbHs with >= 90 % financial assets under § 13b ErbStG", () => {
    const { pruefeErbStGVerwaltungsvermoegen } = require("@/lib/calculations/stiftungTransfer");
    const etfOnly = pruefeErbStGVerwaltungsvermoegen(500000, 0);
    expect(etfOnly.finanzmittelQuoteProzent).toBe(100);
    expect(etfOnly.beunstigungMoeglich).toBe(false);

    const operating = pruefeErbStGVerwaltungsvermoegen(100000, 400000);
    expect(operating.finanzmittelQuoteProzent).toBe(20);
    expect(operating.beunstigungMoeglich).toBe(true);
  });
});

import { BetriebState, CalculatorState, EndeState } from "../types";
import { berechneBetriebsErgebnisse, berechneBetriebskosten, berechneGmbhSteuerRaten } from "./betrieb";
import { berechneEndeErgebnisse } from "./ende";
import { berechneGesamtvergleichKpi } from "./gesamtvergleich";
import { getEtfTeilfreistellung, getGrundfreibetrag } from "./steuer";

export interface SteuerOptimierungsVorschlag {
  id: string;
  titel: string;
  beschreibung: string;
  rechtsgrundlage: string;
  steuerersparnisGeschaetzt: number;
  patch: {
    betrieb?: Partial<BetriebState>;
    ende?: Partial<EndeState>;
  };
}

export interface MinimalerGeldeinsatzErgebnis {
  fuerLaufendeKosten: number;
  fuerGrundfreibetragEntnahme: number;
  fuerBreakEvenVsPrivat: number | null;
  fuerZielNettoMonatlich?: number;
  kritischesSchwellenkapital?: number;
  mitDarlehensSplit?: {
    eigenkapital: number;
    darlehen: number;
    gesamtKapital: number;
  };
}

export interface KapitalZeitPunkt {
  jahre: number;
  minKapital: number;
}

export interface MultiHebelKombination {
  titel: string;
  beschreibung: string;
  kombinierteSteuer: number;
  einzelBesteSteuer: number;
  zusaetzlicheErsparnis: number;
  hebelIds: string[];
  patch: {
    betrieb: Partial<BetriebState>;
    ende: Partial<EndeState>;
  };
}

export interface SensitivitaetsHebel {
  parameter: string;
  deltaBeschreibung: string;
  steuerAenderungEuro: number;
}

export interface SteuerOptimiererAnalyse {
  effektiveSteuerquoteProzent: number;
  gesamtSteuernAktuell: number;
  vorschlaege: SteuerOptimierungsVorschlag[];
  minimalerGeldeinsatz: MinimalerGeldeinsatzErgebnis;
}

function simuliereGesamtSteuern(state: CalculatorState): {
  steuerGesamt: number;
  bruttoErtragGesamt: number;
  vorteilVsPrivat: number;
} {
  const betriebsErgebnisse = berechneBetriebsErgebnisse(state.betrieb);
  const letztes = betriebsErgebnisse.at(-1);
  const { gmbhSteuerGesamt, kstGesamt, gewerbesteuer } = berechneGmbhSteuerRaten(
    state.betrieb.koerperschaftsteuerSatz ?? 15,
    state.betrieb.solidaritaetszuschlagSatz ?? 5.5,
    state.betrieb.gewerbesteuerSatz ?? 14
  );
  const endeErgebnisse = berechneEndeErgebnisse(
    state.ende,
    letztes?.etfLots ?? (letztes?.details.etfWert ?? 0),
    letztes?.details.offenesDarlehen ?? Math.max(0, state.betrieb.darlehen.betrag),
    state.betrieb.darlehen.zinssatz,
    letztes?.details.aufgelaufeneZinsen ?? 0,
    state.betrieb.darlehen.endfaellig,
    state.betrieb.etfRendite,
    state.betrieb.kosten,
    { ...state.betrieb.benefits, ...state.ende.benefitAktiv },
    state.betrieb.firmenhandy,
    gmbhSteuerGesamt,
    kstGesamt,
    gewerbesteuer,
    state.betrieb.steuerjahr,
    letztes?.details.verlustvortrag ?? 0,
    state.betrieb.anzahlKinder,
    state.betrieb.investitionen ?? [],
    undefined,
    undefined,
    letztes?.details.steuerlichesEinlagekonto ?? 0
  );

  const steuerBetrieb = betriebsErgebnisse.reduce(
    (s, e) => s + e.steuer + (e.details.gesellschafterSteuerGesamt ?? 0),
    0
  );
  const steuerEnde = endeErgebnisse.reduce((s, e) => s + e.steuer, 0);
  const steuerGesamt = steuerBetrieb + steuerEnde;

  const bruttoBetrieb = betriebsErgebnisse.reduce(
    (s, e) => s + Math.max(0, e.details.theoretischerEtfErtrag ?? 0) + Math.max(0, e.details.simulierterGewinn ?? 0),
    0
  );
  const bruttoEnde = endeErgebnisse.reduce(
    (s, e) => s + Math.max(0, e.details.theoretischerEtfErtrag ?? 0) + Math.max(0, e.gewinn),
    0
  );
  const kpi = berechneGesamtvergleichKpi(
    state.betrieb,
    state.ende.laufzeitJahre,
    endeErgebnisse,
    betriebsErgebnisse
  );

  return {
    steuerGesamt,
    bruttoErtragGesamt: bruttoBetrieb + bruttoEnde,
    vorteilVsPrivat: kpi.vorteil,
  };
}

/**
 * Computes the analytical critical threshold capital above which GmbH tax savings
 * outweigh annual GmbH fixed operating costs.
 */
export function berechneKritischesSchwellenkapital(state: CalculatorState): number {
  const jaehrlicheKosten = berechneBetriebskosten(state.betrieb.kosten);
  if (jaehrlicheKosten <= 0) return 0;
  const r = Math.max(0.001, state.betrieb.etfRendite / 100);
  const { gmbh: teilGmbh, privat: teilPrivat } = getEtfTeilfreistellung(state.betrieb.etfFondsTyp);
  const { gmbhSteuerGesamt } = berechneGmbhSteuerRaten(
    state.betrieb.koerperschaftsteuerSatz ?? 15,
    state.betrieb.solidaritaetszuschlagSatz ?? 5.5,
    state.betrieb.gewerbesteuerSatz ?? 14
  );
  const privatSatz = (state.betrieb.kapitalertragsteuerSatz ?? 26.375) / 100;
  const privatDrag = r * (1 - teilPrivat) * privatSatz;
  const gmbhDrag = r * (1 - teilGmbh) * gmbhSteuerGesamt;
  const steuerVorteilQuote = Math.max(0.001, privatDrag - gmbhDrag);
  return Math.round(jaehrlicheKosten / steuerVorteilQuote);
}

/**
 * Computes the minimum initial capital deployment (Startkapital) needed for:
 * 1) Self-sustaining annual operating costs from after-tax ETF return,
 * 2) Zero-tax Grundfreibetrag payout from after-tax ETF return,
 * 3) GmbH-vs-Privat break-even over the configured horizon,
 * 4) Optional monthly net income target and equity/loan split.
 */
export function berechneMinimalenGeldeinsatz(
  state: CalculatorState,
  zielNettoMonatlich: number = 0,
  darlehensAnteilProzent: number = 0
): MinimalerGeldeinsatzErgebnis {
  const r = Math.max(0.001, state.betrieb.etfRendite / 100);
  const { gmbh: teilfreistellung } = getEtfTeilfreistellung(state.betrieb.etfFondsTyp);
  const { gmbhSteuerGesamt } = berechneGmbhSteuerRaten(
    state.betrieb.koerperschaftsteuerSatz ?? 15,
    state.betrieb.solidaritaetszuschlagSatz ?? 5.5,
    state.betrieb.gewerbesteuerSatz ?? 14
  );
  const effektiveSteuer = gmbhSteuerGesamt * (1 - teilfreistellung);
  const nettoRendite = Math.max(0.0005, r * (1 - effektiveSteuer));

  const jaehrlicheKosten = berechneBetriebskosten(state.betrieb.kosten);
  const grundfreibetrag = getGrundfreibetrag(
    state.betrieb.steuerjahr,
    state.betrieb.zusammenveranlagung
  );

  const fuerLaufendeKosten = jaehrlicheKosten > 0 ? jaehrlicheKosten / nettoRendite : 0;
  const fuerGrundfreibetragEntnahme = grundfreibetrag / nettoRendite;
  const fuerZielNettoMonatlich =
    zielNettoMonatlich > 0
      ? (Math.max(0, zielNettoMonatlich) * 12) / nettoRendite
      : 0;

  // Binary search for minimum Startkapital where GmbH >= Privat
  let low = 0;
  let high = 1_000_000;
  let found: number | null = null;

  const evalAt = (kap: number) =>
    simuliereGesamtSteuern({
      ...state,
      betrieb: { ...state.betrieb, startkapital: kap },
    }).vorteilVsPrivat;

  if (evalAt(high) >= 0) {
    for (let step = 0; step < 18; step++) {
      const mid = (low + high) / 2;
      if (evalAt(mid) >= 0) {
        found = mid;
        high = mid;
      } else {
        low = mid;
      }
    }
  }

  const quote = Math.min(0.9, Math.max(0, darlehensAnteilProzent / 100));
  const basisFuerSplit = fuerZielNettoMonatlich > 0 ? fuerZielNettoMonatlich : fuerGrundfreibetragEntnahme;
  const zinsSatz = Math.max(0, state.betrieb.darlehen.zinssatz) / 100;
  // Loan interest reduces corporate taxable profit, slightly lowering required gross capital
  const steuerSchildFaktor = Math.max(0.85, 1 - quote * zinsSatz * gmbhSteuerGesamt);
  const gesamtKapitalSplit = Math.round(basisFuerSplit * steuerSchildFaktor);
  const darlehenSplit = Math.round(gesamtKapitalSplit * quote);
  const eigenkapitalSplit = Math.max(0, gesamtKapitalSplit - darlehenSplit);

  return {
    fuerLaufendeKosten: Math.round(fuerLaufendeKosten),
    fuerGrundfreibetragEntnahme: Math.round(fuerGrundfreibetragEntnahme),
    fuerBreakEvenVsPrivat: found !== null ? Math.round(found) : null,
    fuerZielNettoMonatlich: Math.round(fuerZielNettoMonatlich),
    kritischesSchwellenkapital: berechneKritischesSchwellenkapital(state),
    mitDarlehensSplit: {
      eigenkapital: eigenkapitalSplit,
      darlehen: darlehenSplit,
      gesamtKapital: gesamtKapitalSplit,
    },
  };
}

/**
 * Evaluates required minimum initial capital to reach a target net wealth across
 * 5, 10, 15, 20, and 30 year horizons.
 */
export function berechneKapitalZeitKurve(
  state: CalculatorState,
  zielVermoegen: number = 250_000
): KapitalZeitPunkt[] {
  const r = Math.max(0.001, state.betrieb.etfRendite / 100);
  const { gmbh: teilfreistellung } = getEtfTeilfreistellung(state.betrieb.etfFondsTyp);
  const { gmbhSteuerGesamt } = berechneGmbhSteuerRaten(
    state.betrieb.koerperschaftsteuerSatz ?? 15,
    state.betrieb.solidaritaetszuschlagSatz ?? 5.5,
    state.betrieb.gewerbesteuerSatz ?? 14
  );
  const nettoRendite = Math.max(0.001, r * (1 - gmbhSteuerGesamt * (1 - teilfreistellung)));
  const laufzeitListe = [5, 10, 15, 20, 30];

  return laufzeitListe.map((jahre) => ({
    jahre,
    minKapital: Math.round(Math.max(0, zielVermoegen) / Math.pow(1 + nettoRendite, jahre)),
  }));
}

/**
 * Evaluates CalculatorState and generates ranked deterministic recommendations
 * to minimize corporate & personal taxes and operating expenses toward 0 €.
 */
export function ermittleSteuerOptimierungsVorschlaege(
  state: CalculatorState
): SteuerOptimiererAnalyse {
  const aktuell = simuliereGesamtSteuern(state);
  const effektiveSteuerquoteProzent =
    aktuell.bruttoErtragGesamt > 0
      ? Number(((aktuell.steuerGesamt / aktuell.bruttoErtragGesamt) * 100).toFixed(2))
      : 0;

  const kandidaten: Omit<SteuerOptimierungsVorschlag, "steuerersparnisGeschaetzt">[] = [
    {
      id: "reine-thesaurierung",
      titel: "Reine ETF-Thesaurierung (0 € Gehalt / 0 € Entnahme)",
      beschreibung:
        "Verzichtet in der Betriebsphase auf Gehalt und Zielnetto-Entnahmen, sodass keine persönliche ESt/GKV anfällt und 100 % des Kapitals im ETF arbeiten.",
      rechtsgrundlage: "§ 32a EStG / Thesaurierung",
      patch: {
        betrieb: {
          geschaeftsfuehrergehalt: 0,
          zielnettoGesellschafter: 0,
        },
      },
    },
    {
      id: "direktaktien-8b",
      titel: "Direktaktien statt ETF (95 % steuerfrei, 0 € Vorabpauschale)",
      beschreibung:
        "Nutzt das Körperschafts-Privileg des § 8b Abs. 2 KStG (effektiv ~1,5 % auf Veräußerungsgewinne) und vermeidet die jährliche Vorabpauschale vollständig.",
      rechtsgrundlage: "§ 8b Abs. 2 KStG",
      patch: {
        betrieb: {
          etfFondsTyp: "direktaktien",
        },
      },
    },
    {
      id: "entnahme-leiter-zero-tax",
      titel: "0-€-ESt-Entnahme-Leiter & Einlagenrückgewähr",
      beschreibung:
        "Begrenzt Gehalt und Zinsen auf den Grundfreibetrag (0 € ESt) und nutzt vorrangig steuerfreie Darlehenstilgung sowie das Einlagekonto (§ 27 KStG).",
      rechtsgrundlage: "§ 32a EStG, § 27 KStG",
      patch: {
        ende: {
          entnahmeLeiterAktiv: true,
          einlagekontoNutzungAktiv: true,
          ausschuettungVerfahren: "teileinkuenfte",
        },
      },
    },
    {
      id: "hebesatz-200-arbitrage",
      titel: "Gewerbesteuer-Hebesatz-Arbitrage (200 % = 7,0 % GewSt)",
      beschreibung:
        "Senkt die Gewerbesteuer durch Sitzwahl in einer 200-%-Hebesatz-Gemeinde (z. B. Monheim, Zossen, Grünwald) von 14 % auf 7,0 %.",
      rechtsgrundlage: "§ 16 GewStG",
      patch: {
        betrieb: {
          gewerbesteuerSatz: 7,
        },
      },
    },
    {
      id: "ihk-kleinbetrieb-befreiung",
      titel: "IHK-Kleinbetriebs-Befreiung aktivieren",
      beschreibung:
        "Befreit die vermögensverwaltende GmbH vom IHK-Beitrag in Jahren mit einem Gewerbeertrag bis 5.200 €.",
      rechtsgrundlage: "§ 3 Abs. 3 IHKG",
      patch: {
        betrieb: {
          ihkBefreiungAktiv: true,
        },
      },
    },
  ];

  const vorschlaege: SteuerOptimierungsVorschlag[] = [];
  for (const kandidat of kandidaten) {
    const simState: CalculatorState = {
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, ...(kandidat.patch.betrieb ?? {}) },
      ende: { ...state.ende, ...(kandidat.patch.ende ?? {}) },
    };
    const sim = simuliereGesamtSteuern(simState);
    const ersparnis = Math.max(0, aktuell.steuerGesamt - sim.steuerGesamt);
    if (ersparnis > 1 || kandidat.id === "ihk-kleinbetrieb-befreiung") {
      vorschlaege.push({
        ...kandidat,
        steuerersparnisGeschaetzt: Math.round(ersparnis),
      });
    }
  }

  vorschlaege.sort((a, b) => b.steuerersparnisGeschaetzt - a.steuerersparnisGeschaetzt);

  return {
    effektiveSteuerquoteProzent,
    gesamtSteuernAktuell: Math.round(aktuell.steuerGesamt),
    vorschlaege,
    minimalerGeldeinsatz: berechneMinimalenGeldeinsatz(state),
  };
}

/**
 * Deterministic multi-lever combination search evaluating combined 0-EUR-tax strategies
 * against the best single-lever result.
 */
export function sucheMultiHebelKombinationen(
  state: CalculatorState
): MultiHebelKombination {
  const analyse = ermittleSteuerOptimierungsVorschlaege(state);
  const einzelBesteSteuer =
    analyse.vorschlaege.length > 0
      ? Math.max(0, analyse.gesamtSteuernAktuell - analyse.vorschlaege[0].steuerersparnisGeschaetzt)
      : analyse.gesamtSteuernAktuell;

  const kandidatenPatches: {
    hebelIds: string[];
    betrieb: Partial<BetriebState>;
    ende: Partial<EndeState>;
  }[] = [
    {
      hebelIds: [
        "reine-thesaurierung",
        "direktaktien-8b",
        "hebesatz-200-arbitrage",
        "ihk-kleinbetrieb-befreiung",
        "entnahme-leiter-zero-tax",
      ],
      betrieb: {
        geschaeftsfuehrergehalt: 0,
        zielnettoGesellschafter: 0,
        etfFondsTyp: "direktaktien",
        gewerbesteuerSatz: 7,
        ihkBefreiungAktiv: true,
      },
      ende: {
        entnahmeLeiterAktiv: true,
        einlagekontoNutzungAktiv: true,
        guenstigerpruefungAktiv: true,
        ausschuettungVerfahren: "auto",
      },
    },
    {
      hebelIds: [
        "direktaktien-8b",
        "hebesatz-200-arbitrage",
        "ihk-kleinbetrieb-befreiung",
        "entnahme-leiter-zero-tax",
      ],
      betrieb: {
        etfFondsTyp: "direktaktien",
        gewerbesteuerSatz: 7,
        ihkBefreiungAktiv: true,
      },
      ende: {
        entnahmeLeiterAktiv: true,
        einlagekontoNutzungAktiv: true,
        guenstigerpruefungAktiv: true,
        ausschuettungVerfahren: "auto",
      },
    },
  ];

  let bestPatch = kandidatenPatches[0];
  let bestSteuer = Infinity;
  for (const cand of kandidatenPatches) {
    const sim = simuliereGesamtSteuern({
      gruendung: state.gruendung,
      betrieb: { ...state.betrieb, ...cand.betrieb },
      ende: { ...state.ende, ...cand.ende },
    });
    if (sim.steuerGesamt < bestSteuer) {
      bestSteuer = sim.steuerGesamt;
      bestPatch = cand;
    }
  }

  const kombinierteSteuer = Math.round(Math.min(bestSteuer, einzelBesteSteuer));

  return {
    titel: "Kombinierte 0-€-Steuer-Roadmap (Multi-Hebel)",
    beschreibung:
      "Kombiniert 0 € Betriebs-Gehalt, Direktaktien (§ 8b KStG), 200-%-Hebesatz (7 % GewSt), IHK-Befreiung und Grundfreibetrag-Entnahme-Leiter + Einlagekonto.",
    kombinierteSteuer,
    einzelBesteSteuer: Math.round(einzelBesteSteuer),
    zusaetzlicheErsparnis: Math.max(0, Math.round(einzelBesteSteuer - kombinierteSteuer)),
    hebelIds: bestPatch.hebelIds,
    patch: {
      betrieb: bestPatch.betrieb,
      ende: bestPatch.ende,
    },
  };
}

/**
 * Computes sensitivity deltas for key tax & expense levers sorted by absolute tax impact.
 */
export function berechneSensitivitaet(state: CalculatorState): SensitivitaetsHebel[] {
  const basisSteuer = simuliereGesamtSteuern(state).steuerGesamt;
  const szenarien: { parameter: string; deltaBeschreibung: string; nextState: CalculatorState }[] = [
    {
      parameter: "ETF-Rendite",
      deltaBeschreibung: "+1,0 % p.a.",
      nextState: { ...state, betrieb: { ...state.betrieb, etfRendite: state.betrieb.etfRendite + 1 } },
    },
    {
      parameter: "Gewerbesteuersatz",
      deltaBeschreibung: "-3,5 % (niedriger Hebesatz)",
      nextState: {
        ...state,
        betrieb: {
          ...state.betrieb,
          gewerbesteuerSatz: Math.max(7, (state.betrieb.gewerbesteuerSatz ?? 14) - 3.5),
        },
      },
    },
    {
      parameter: "Startkapital",
      deltaBeschreibung: "+10.000 €",
      nextState: {
        ...state,
        betrieb: { ...state.betrieb, startkapital: state.betrieb.startkapital + 10_000 },
      },
    },
    {
      parameter: "GF-Gehalt (Betrieb)",
      deltaBeschreibung: "-5.000 € / Jahr",
      nextState: {
        ...state,
        betrieb: {
          ...state.betrieb,
          geschaeftsfuehrergehalt: Math.max(0, (state.betrieb.geschaeftsfuehrergehalt ?? 0) - 5_000),
        },
      },
    },
  ];

  return szenarien
    .map((s) => ({
      parameter: s.parameter,
      deltaBeschreibung: s.deltaBeschreibung,
      steuerAenderungEuro: Math.round(simuliereGesamtSteuern(s.nextState).steuerGesamt - basisSteuer),
    }))
    .sort((a, b) => Math.abs(b.steuerAenderungEuro) - Math.abs(a.steuerAenderungEuro));
}

export function exportiereOptimiererEmpfehlungen(
  analyse: SteuerOptimiererAnalyse
): string {
  return JSON.stringify(
    {
      quelle: "GmbH-Kalkulator Steuer-Optimierer",
      effektiveSteuerquoteProzent: analyse.effektiveSteuerquoteProzent,
      gesamtSteuernAktuellEuro: analyse.gesamtSteuernAktuell,
      minimalerGeldeinsatz: analyse.minimalerGeldeinsatz,
      vorschlaege: analyse.vorschlaege.map((v) => ({
        titel: v.titel,
        rechtsgrundlage: v.rechtsgrundlage,
        steuerersparnisGeschaetztEuro: v.steuerersparnisGeschaetzt,
        beschreibung: v.beschreibung,
      })),
    },
    null,
    2
  );
}


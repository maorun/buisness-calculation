import { JahresErgebnis } from "../../types";

export interface HoldingSzenarioVergleich {
  mitHolding: {
    kumulierteSteuer: number;
    nettoAusschuettungGesamt: number;
    gesamtwertFinal: number;
  };
  ohneHolding: {
    kumulierteSteuer: number;
    nettoAusschuettungGesamt: number;
    gesamtwertFinal: number;
  };
  steuervorteil: number;
  steuervorteilProzent: number;
}

export function berechneHoldingSzenarioVergleich(
  mitHolding: JahresErgebnis[],
  ohneHolding: JahresErgebnis[],
): HoldingSzenarioVergleich {
  const aggregiere = (ergebnisse: JahresErgebnis[]) => ({
    kumulierteSteuer: ergebnisse.reduce((summe, ergebnis) => summe + ergebnis.steuer, 0),
    nettoAusschuettungGesamt: ergebnisse.reduce(
      (summe, ergebnis) => summe + (ergebnis.details.nettoAusschuettung ?? 0),
      0
    ),
    gesamtwertFinal: ergebnisse[ergebnisse.length - 1]?.gesamtvermoegen ?? 0,
  });
  const mit = aggregiere(mitHolding);
  const ohne = aggregiere(ohneHolding);
  const steuervorteil = ohne.kumulierteSteuer - mit.kumulierteSteuer;

  return {
    mitHolding: mit,
    ohneHolding: ohne,
    steuervorteil,
    steuervorteilProzent: ohne.kumulierteSteuer > 0
      ? (steuervorteil / ohne.kumulierteSteuer) * 100
      : 0,
  };
}

export interface HoldingReinvestitionsKaskadeErgebnis {
  holdingEndvermoegen: number;
  privatEndvermoegen: number;
  mehrwertDurchHolding: number;
  holdingEffektivSteuersatzProzent: number;
}

/**
 * Compares continuous multi-year reinvestment of realized gains in a Holding
 * (~1.5 % effective corporate tax via 95 % § 8b KStG exemption) vs. private
 * taxation (~26.375 % Abgeltungsteuer) without intermediate private payouts.
 */
export function berechneHoldingReinvestitionsKaskade(
  startkapital: number,
  renditeProzent: number,
  jahre: number,
  holdingSteuerfreibetragProzent: number = 95,
  privatAbgeltungSatzProzent: number = 26.375
): HoldingReinvestitionsKaskadeErgebnis {
  const kap = Math.max(0, startkapital);
  const r = Math.max(0, renditeProzent) / 100;
  const n = Math.max(1, Math.round(jahre));
  const steuerfreiAnteil = Math.max(0, Math.min(1, holdingSteuerfreibetragProzent / 100));
  const holdingSteuersatz = 0.29825 * (1 - steuerfreiAnteil);
  const privatSteuersatz = Math.max(0, Math.min(1, privatAbgeltungSatzProzent / 100));

  const holdingNettoRendite = r * (1 - holdingSteuersatz);
  const privatNettoRendite = r * (1 - privatSteuersatz);

  const holdingEndvermoegen = kap * Math.pow(1 + holdingNettoRendite, n);
  const privatEndvermoegen = kap * Math.pow(1 + privatNettoRendite, n);

  return {
    holdingEndvermoegen,
    privatEndvermoegen,
    mehrwertDurchHolding: holdingEndvermoegen - privatEndvermoegen,
    holdingEffektivSteuersatzProzent: Number((holdingSteuersatz * 100).toFixed(3)),
  };
}

export interface HoldingRecyclingErgebnis {
  holdingEndvermoegen: number;
  kumulierteHoldingSteuer: number;
  recyceltesDarlehensKapital: number;
}

/**
 * Models distributing annual operating profits from an operational GmbH into a Holding
 * (~1.5 % effective § 8b KStG tax) and immediately recycling the net proceeds as a 0 % loan
 * into the ETF depot.
 */
export function berechneHoldingDarlehensRecyclingKaskade(
  startkapital: number,
  jaehrlicherOperativerGewinn: number,
  renditeProzent: number,
  jahre: number,
  gmbhSteuerSatzProzent: number = 29.825
): HoldingRecyclingErgebnis {
  let vermoegen = Math.max(0, startkapital);
  let kumulierteHoldingSteuer = 0;
  let recyceltesDarlehensKapital = 0;
  const r = Math.max(0, renditeProzent) / 100;
  const n = Math.max(1, Math.round(jahre));
  const operativerGewinn = Math.max(0, jaehrlicherOperativerGewinn);
  const holdingAusschuettungsSteuer = (gmbhSteuerSatzProzent / 100) * 0.05;

  for (let i = 0; i < n; i++) {
    vermoegen *= 1 + r;
    const steuer = operativerGewinn * holdingAusschuettungsSteuer;
    const nettoZufluss = operativerGewinn - steuer;
    kumulierteHoldingSteuer += steuer;
    recyceltesDarlehensKapital += nettoZufluss;
    vermoegen += nettoZufluss;
  }

  return {
    holdingEndvermoegen: vermoegen,
    kumulierteHoldingSteuer,
    recyceltesDarlehensKapital,
  };
}



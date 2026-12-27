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

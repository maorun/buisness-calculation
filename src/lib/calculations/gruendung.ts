import { KostenPosition } from "../types";

/**
 * Sum all founding cost positions.
 */
export function berechneGruendungskosten(kosten: KostenPosition[]): number {
  return kosten.reduce((sum, k) => sum + k.betrag, 0);
}

/**
 * Alias for clarity – total of all costs in the list.
 */
export function berechneGesamtkosten(kosten: KostenPosition[]): number {
  return berechneGruendungskosten(kosten);
}

/**
 * Group costs by category and return summed amounts per category.
 */
export function berechneKostenNachKategorie(
  kosten: KostenPosition[]
): Record<string, number> {
  return kosten.reduce<Record<string, number>>((acc, k) => {
    const key = k.kategorie ?? "Sonstige";
    acc[key] = (acc[key] ?? 0) + k.betrag;
    return acc;
  }, {});
}

/**
 * Ultra-low-cost UG (haftungsbeschränkt) formation using Musterprotokoll (§ 2 Abs. 1a GmbHG).
 * Keeps total formation cash outlay below 1,000 €.
 */
export function erstelleUgMusterprotokollKosten(stammkapital: number = 300): KostenPosition[] {
  return [
    { id: "ug-notar", bezeichnung: "Notar (Musterprotokoll UG)", betrag: 400, kategorie: "Notar" },
    { id: "ug-hr", bezeichnung: "Handelsregister-Eintragung", betrag: 150, kategorie: "Amtsgericht" },
    { id: "ug-stammkapital", bezeichnung: "Stammkapital UG (Einlage)", betrag: Math.max(1, stammkapital), kategorie: "Kapital" },
    { id: "ug-gewerbe", bezeichnung: "Gewerbeanmeldung", betrag: 30, kategorie: "Ämter" },
  ];
}


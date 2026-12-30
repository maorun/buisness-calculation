import React from "react";
import { JahresErgebnis } from "@/lib/types";

export function formatEuro(value: number): string {
  return value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

export function formatCsvNumber(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

export function serializeJahresErgebnisseCsv(ergebnisse: JahresErgebnis[]): string {
  const header = [
    "Jahr",
    "Gewinn nach Kosten (vor St.)",
    "Steuern (Finanzamt)",
    "Netto-Gewinn",
    "Gesamtvermögen",
  ].join(";");

  const rows = ergebnisse.map((e) =>
    [
      `Jahr ${e.jahr}`,
      formatCsvNumber(e.gewinn),
      formatCsvNumber(e.steuer),
      formatCsvNumber(e.nettogewinn),
      formatCsvNumber(e.gesamtvermoegen),
    ].join(";")
  );

  return [header, ...rows].join("\n");
}

/** A single row inside the Bilanz detail block */
export function BilanzRow({
  label,
  value,
  bold = false,
  colorClass = "text-gray-700",
  indent = false,
  prefix,
}: {
  label: string;
  value: number;
  bold?: boolean;
  colorClass?: string;
  indent?: boolean;
  prefix?: string;
}) {
  const formatted = prefix !== undefined
    ? prefix + " " + Math.abs(value).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"
    : formatEuro(value);
  return (
    <div className={`flex justify-between ${indent ? "pl-3" : ""}`}>
      <span className={bold ? "font-semibold " + colorClass : colorClass}>{label}</span>
      <span className={bold ? "font-semibold " + colorClass : colorClass}>{formatted}</span>
    </div>
  );
}

export function Divider() {
  return <div className="border-t border-gray-300 my-1" />;
}

export function SectionHeader({ label }: { label: string }) {
  return <p className="font-semibold text-slate-600 uppercase tracking-wide text-[10px] mt-3 mb-1">{label}</p>;
}

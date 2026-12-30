"use client";

import React, { useMemo, useState } from "react";
import {
  berechneKapitalZeitKurve,
  berechneMinimalenGeldeinsatz,
  berechneSensitivitaet,
  ermittleSteuerOptimierungsVorschlaege,
  exportiereOptimiererEmpfehlungen,
  SteuerOptimierungsVorschlag,
  sucheMultiHebelKombinationen,
} from "@/lib/calculations/optimierer";
import { pruefeSteuerRisikoHinweise } from "@/lib/validations";
import { useCalculatorStore } from "@/store/calculatorStore";

function formatEuro(val: number): string {
  return `${val.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €`;
}

type WizardZiel = "etf-pur" | "zero-entnahme" | "min-geldeinsatz";

export function SteuerOptimiererPanel() {
  const gruendung = useCalculatorStore((state) => state.gruendung);
  const betrieb = useCalculatorStore((state) => state.betrieb);
  const ende = useCalculatorStore((state) => state.ende);
  const setBetrieb = useCalculatorStore((state) => state.setBetrieb);
  const setEnde = useCalculatorStore((state) => state.setEnde);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [wizardZiel, setWizardZiel] = useState<WizardZiel>("etf-pur");
  const [zielNettoMonatlich, setZielNettoMonatlich] = useState<number>(1000);
  const [darlehensAnteilProzent, setDarlehensAnteilProzent] = useState<number>(50);

  const fullState = useMemo(
    () => ({ gruendung, betrieb, ende }),
    [gruendung, betrieb, ende]
  );

  const analyse = useMemo(
    () => ermittleSteuerOptimierungsVorschlaege(fullState),
    [fullState]
  );
  const minGeldeinsatz = useMemo(
    () => berechneMinimalenGeldeinsatz(fullState, zielNettoMonatlich, darlehensAnteilProzent),
    [fullState, zielNettoMonatlich, darlehensAnteilProzent]
  );
  const multiHebel = useMemo(
    () => sucheMultiHebelKombinationen(fullState),
    [fullState]
  );
  const kapitalZeitKurve = useMemo(
    () => berechneKapitalZeitKurve(fullState, 250_000),
    [fullState]
  );
  const sensitivitaet = useMemo(
    () => berechneSensitivitaet(fullState),
    [fullState]
  );
  const risikoHinweise = useMemo(
    () => pruefeSteuerRisikoHinweise(fullState),
    [fullState]
  );

  const handleApply = (vorschlag: SteuerOptimierungsVorschlag) => {
    if (vorschlag.patch.betrieb) {
      setBetrieb(vorschlag.patch.betrieb);
    }
    if (vorschlag.patch.ende) {
      setEnde(vorschlag.patch.ende);
    }
  };

  const handleApplyMultiHebel = () => {
    setBetrieb(multiHebel.patch.betrieb);
    setEnde(multiHebel.patch.ende);
  };

  const handleApplyWizard = () => {
    if (wizardZiel === "etf-pur") {
      setBetrieb({
        geschaeftsfuehrergehalt: 0,
        zielnettoGesellschafter: 0,
        etfFondsTyp: "direktaktien",
        ihkBefreiungAktiv: true,
        gewerbesteuerSatz: 7,
      });
    } else if (wizardZiel === "zero-entnahme") {
      setEnde({
        entnahmeLeiterAktiv: true,
        einlagekontoNutzungAktiv: true,
        guenstigerpruefungAktiv: true,
        ausschuettungVerfahren: "teileinkuenfte",
      });
    } else {
      const zielKapital = minGeldeinsatz.mitDarlehensSplit?.gesamtKapital ?? minGeldeinsatz.fuerGrundfreibetragEntnahme;
      const ek = minGeldeinsatz.mitDarlehensSplit?.eigenkapital ?? zielKapital;
      const darlehen = minGeldeinsatz.mitDarlehensSplit?.darlehen ?? 0;
      setBetrieb({
        startkapital: ek,
        darlehen: { ...betrieb.darlehen, betrag: darlehen },
        etfFondsTyp: "direktaktien",
        ihkBefreiungAktiv: true,
      });
    }
  };

  const handleExport = () => {
    const json = exportiereOptimiererEmpfehlungen(analyse);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "steuer-optimierer-vorschlaege.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportStatus("Vorschläge exportiert.");
  };

  return (
    <section
      aria-label="Steuer-Optimierer"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 print:break-inside-avoid print:border-slate-400 print:shadow-none"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
            0-€-Steuer-Optimierer &amp; Minimaler Geldeinsatz
          </p>
          <h2 className="text-lg font-bold text-slate-900">
            Steuerlast &amp; Ausgaben minimieren
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Aktuelle effektive Steuerquote:{" "}
            <strong className="text-slate-900">
              {analyse.effektiveSteuerquoteProzent.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              %
            </strong>{" "}
            ({formatEuro(analyse.gesamtSteuernAktuell)} Gesamtsteuern)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleApplyMultiHebel}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            0-€-Steuer-Roadmap anwenden
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Vorschläge exportieren
          </button>
          {exportStatus && (
            <span className="text-xs text-emerald-700" role="status">
              {exportStatus}
            </span>
          )}
        </div>
      </div>

      {/* Zero-Tax Recipe Wizard */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-emerald-900">
            0-€-Steuer-Rezept-Wizard (Ziel wählen):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "etf-pur" as const, label: "Reine ETF-GmbH" },
              { id: "zero-entnahme" as const, label: "0-€-Entnahme" },
              { id: "min-geldeinsatz" as const, label: "Minimaler Geldeinsatz" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setWizardZiel(item.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  wizardZiel === item.id
                    ? "bg-emerald-700 text-white"
                    : "bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleApplyWizard}
              className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Rezept übernehmen
            </button>
          </div>
        </div>
        <p className="text-xs text-emerald-900">
          Multi-Hebel-Potenzial: Reduziert Gesamtsteuern auf ca.{" "}
          <strong>{formatEuro(multiHebel.kombinierteSteuer)}</strong> (weitere{" "}
          <strong>{formatEuro(multiHebel.zusaetzlicheErsparnis)}</strong> Ersparnis gegenüber bestem Einzelhebel).
        </p>
      </div>

      {/* Minimum Capital Solver Inputs */}
      <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-3 print:hidden">
        <label className="block text-xs font-medium text-slate-700">
          Ziel-Nettoeinkommen pro Monat (€)
          <input
            type="number"
            min={0}
            value={zielNettoMonatlich}
            onChange={(e) => setZielNettoMonatlich(Math.max(0, parseFloat(e.target.value) || 0))}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Darlehens-Anteil am Startkapital (%)
          <input
            type="number"
            min={0}
            max={90}
            value={darlehensAnteilProzent}
            onChange={(e) => setDarlehensAnteilProzent(Math.min(90, Math.max(0, parseFloat(e.target.value) || 0)))}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Min. Kapital für Betriebskosten</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {formatEuro(minGeldeinsatz.fuerLaufendeKosten)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Min. Kapital für 0-€-Grundfreibetrag</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {formatEuro(minGeldeinsatz.fuerGrundfreibetragEntnahme)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Min. Kapital für Break-even vs. Privat</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {minGeldeinsatz.fuerBreakEvenVsPrivat !== null
              ? formatEuro(minGeldeinsatz.fuerBreakEvenVsPrivat)
              : "Nicht erreicht"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-600">Schwellenkapital &amp; Ziel-Netto-Split</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {formatEuro(minGeldeinsatz.kritischesSchwellenkapital ?? 0)}
          </p>
          {minGeldeinsatz.mitDarlehensSplit && (
            <p className="mt-0.5 text-[11px] text-slate-600">
              Split: {formatEuro(minGeldeinsatz.mitDarlehensSplit.eigenkapital)} EK +{" "}
              {formatEuro(minGeldeinsatz.mitDarlehensSplit.darlehen)} Darlehen
            </p>
          )}
        </div>
      </div>

      {/* Capital-vs-Time Trade-off & Sensitivity */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Kapital-vs.-Zeit-Kurve (Ziel: 250.000 €)
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {kapitalZeitKurve.map((pt) => (
              <div key={pt.jahre} className="rounded bg-slate-50 px-2.5 py-1 text-xs">
                <span className="font-semibold">{pt.jahre} J.:</span> {formatEuro(pt.minKapital)}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Sensitivitäts-Hebel (Steuer-Auswirkung)
          </h3>
          <ul className="mt-2 space-y-1 text-xs text-slate-700">
            {sensitivitaet.map((s) => (
              <li key={s.parameter} className="flex justify-between">
                <span>
                  {s.parameter} ({s.deltaBeschreibung})
                </span>
                <span className="font-semibold">
                  {s.steuerAenderungEuro >= 0 ? "+" : ""}
                  {formatEuro(s.steuerAenderungEuro)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {risikoHinweise.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
          {risikoHinweise.map((hinweis) => (
            <p key={hinweis}>{hinweis}</p>
          ))}
        </div>
      )}

      <div className="space-y-2">
        {analyse.vorschlaege.length === 0 ? (
          <p className="text-sm text-emerald-700 font-medium">
            Steuerlast bereits optimal reduziert – keine weiteren Einsparpotenziale gefunden.
          </p>
        ) : (
          analyse.vorschlaege.map((v) => (
            <div
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
            >
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{v.titel}</h3>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    {v.rechtsgrundlage}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{v.beschreibung}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-emerald-700">
                  Ersparnis: ca. {formatEuro(v.steuerersparnisGeschaetzt)}
                </span>
                <button
                  type="button"
                  onClick={() => handleApply(v)}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 print:hidden"
                >
                  Vorschlag anwenden
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

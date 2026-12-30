"use client";

import React, { useEffect, useRef, useState } from "react";
import { GruendungSection } from "@/components/GruendungSection";
import { BetriebSection } from "@/components/BetriebSection";
import { EndeSection } from "@/components/EndeSection";
import { useCalculatorStore } from "@/store/calculatorStore";
import { berechneGesamtvergleichKpi, formatSignedEuro, formatSignedPercent } from "@/lib/calculations/gesamtvergleich";
import { Steuerannahmen } from "@/components/Steuerannahmen";
import { SzenarioVergleich } from "@/components/SzenarioVergleich";
import { SensitivitaetsMatrix } from "@/components/SensitivitaetsMatrix";
import { SteuerOptimiererPanel } from "@/components/SteuerOptimiererPanel";

type Tab = "gruendung" | "betrieb" | "ende" | "szenarien";
const COPY_STATUS_RESET_DELAY_MS = 2500;
const LOAD_STATUS_RESET_DELAY_MS = 2500;

const tabs: { id: Tab; label: string }[] = [
  { id: "gruendung", label: "Gründung" },
  { id: "betrieb", label: "Betrieb" },
  { id: "ende", label: "Ende" },
  { id: "szenarien", label: "Szenarien" },
];

function DashboardCard({
  label,
  value,
  subtext,
  tone,
}: {
  label: string;
  value: string;
  subtext?: string;
  tone: "blue" | "green" | "amber" | "violet" | "rose" | "slate";
}) {
  const toneClasses: Record<typeof tone, string> = {
    blue: "border-blue-200 bg-blue-50 text-blue-900",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    violet: "border-violet-200 bg-violet-50 text-violet-900",
    rose: "border-rose-200 bg-rose-50 text-rose-900",
    slate: "border-slate-200 bg-slate-50 text-slate-900",
  };

  return (
    <div className={`rounded-xl border p-3 ${toneClasses[tone]}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600">{label}</p>
      <p className="mt-2 text-lg font-bold leading-none">{value}</p>
      {subtext && <p className="mt-1.5 text-xs text-slate-600">{subtext}</p>}
    </div>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("gruendung");
  const [copyStatus, setCopyStatus] = useState<"idle" | "success" | "error">("idle");
  const [loadStatus, setLoadStatus] = useState<"idle" | "success" | "error">("idle");
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [loadJsonText, setLoadJsonText] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const resetCopyStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetLoadStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wasLoadDialogOpenRef = useRef(false);
  const gruendung = useCalculatorStore((state) => state.gruendung);
  const betrieb = useCalculatorStore((state) => state.betrieb);
  const ende = useCalculatorStore((state) => state.ende);
  const scenarios = useCalculatorStore((state) => state.scenarios);
  const loadState = useCalculatorStore((state) => state.loadState);

  const { betriebsErgebnisse, endeErgebnisse, gesamtvergleich } = React.useMemo(() => {
    const currentStore = useCalculatorStore.getState();
    const betriebsErgebnisse = currentStore.getBetriebsErgebnisse();
    const endeErgebnisse = currentStore.getEndeErgebnisse();
    const gesamtvergleich = berechneGesamtvergleichKpi(
      currentStore.betrieb,
      currentStore.ende.laufzeitJahre,
      endeErgebnisse,
      betriebsErgebnisse
    );

    return { betriebsErgebnisse, endeErgebnisse, gesamtvergleich };
  }, [betrieb, ende.laufzeitJahre]);

  const letzesBetriebsErgebnis = betriebsErgebnisse[betriebsErgebnisse.length - 1];
  const letzesEndeErgebnis = endeErgebnisse[endeErgebnisse.length - 1];
  const letztesErgebnis = letzesEndeErgebnis ?? letzesBetriebsErgebnis;
  const annualizedCashflow = betriebsErgebnisse.length > 0
    ? betriebsErgebnisse.reduce((sum, ergebnis) => sum + (ergebnis.nettogewinn ?? 0), 0) / betriebsErgebnisse.length
    : 0;
  const liquiditaet = letztesErgebnis?.details.cashReserve ?? letztesErgebnis?.details.nettovermoegen ?? 0;
  const darlehensentwicklung = (betrieb.darlehen.betrag ?? 0) - (letzesEndeErgebnis?.details.restdarlehen ?? letzesBetriebsErgebnis?.details.offenesDarlehen ?? 0);
  const breakEvenText =
    gesamtvergleich.breakEvenJahr !== null
      ? `Jahr ${gesamtvergleich.breakEvenJahr}`
      : "Nicht erreicht";
  const dashboardCards: {
    label: string;
    value: string;
    subtext?: string;
    tone: "blue" | "green" | "amber" | "violet" | "rose" | "slate";
  }[] = [
    { label: "Endvermögen", value: formatSignedEuro(gesamtvergleich.gmbhGesamtwert), tone: "blue" },
    {
      label: "GmbH-Vorteil",
      value: formatSignedEuro(gesamtvergleich.vorteil),
      subtext: formatSignedPercent(gesamtvergleich.vorteilProzent),
      tone: gesamtvergleich.vorteil >= 0 ? "green" : "amber",
    },
    {
      label: "Break-even",
      value: breakEvenText,
      subtext: `Zeitraum ${gesamtvergleich.zeitraumJahre} Jahre`,
      tone: gesamtvergleich.breakEvenJahr !== null ? "blue" : "slate",
    },
    { label: "Nettogewinn", value: formatSignedEuro(letztesErgebnis?.nettogewinn ?? 0), tone: "green" },
    {
      label: "Steuerlast",
      value: formatSignedEuro(letztesErgebnis?.steuer ?? 0),
      subtext: `Effektive Steuerquote: ${gesamtvergleich.effektiveSteuerquoteProzent.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`,
      tone: "amber",
    },
    { label: "Liquidität", value: formatSignedEuro(liquiditaet), tone: "violet" },
    { label: "Darlehensentwicklung", value: formatSignedEuro(darlehensentwicklung), tone: "rose" },
    { label: "Annualized Cashflow", value: formatSignedEuro(annualizedCashflow), tone: "slate" },
  ];

  useEffect(() => {
    return () => {
      if (resetCopyStatusTimerRef.current) {
        clearTimeout(resetCopyStatusTimerRef.current);
      }
      if (resetLoadStatusTimerRef.current) {
        clearTimeout(resetLoadStatusTimerRef.current);
      }
    };
  }, []);

  const handleCopyParameters = async () => {
    const payload = {
      gruendung,
      betrieb,
      ende,
      scenarios,
    };
    const text = JSON.stringify(payload, null, 2);

    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("success");
    } catch {
      setCopyStatus("error");
    }

    if (resetCopyStatusTimerRef.current) {
      clearTimeout(resetCopyStatusTimerRef.current);
    }
    resetCopyStatusTimerRef.current = setTimeout(
      () => setCopyStatus("idle"),
      COPY_STATUS_RESET_DELAY_MS
    );
  };

  const handleDownloadParameters = () => {
    const payload = {
      gruendung,
      betrieb,
      ende,
      scenarios,
    };
    const text = JSON.stringify(payload, null, 2);
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gmbh-kalkulator-parameter.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      loadState(parsed);
      setLoadStatus("success");
      setShowLoadDialog(false);
    } catch {
      setLoadStatus("error");
    } finally {
      event.target.value = "";
    }

    if (resetLoadStatusTimerRef.current) {
      clearTimeout(resetLoadStatusTimerRef.current);
    }
    resetLoadStatusTimerRef.current = setTimeout(
      () => setLoadStatus("idle"),
      LOAD_STATUS_RESET_DELAY_MS
    );
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("gmbh-kalkulator-theme");
    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme: "light" | "dark" =
      saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
    document.documentElement.classList.toggle("light", initialTheme === "light");
  }, []);

  const handleToggleTheme = () => {
    const nextTheme: "light" | "dark" = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", nextTheme === "dark");
      document.documentElement.classList.toggle("light", nextTheme === "light");
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("gmbh-kalkulator-theme", nextTheme);
    }
  };

  useEffect(() => {
    if (showLoadDialog) {
      wasLoadDialogOpenRef.current = true;
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setShowLoadDialog(false);
          setLoadStatus("idle");
        }
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    } else if (wasLoadDialogOpenRef.current) {
      wasLoadDialogOpenRef.current = false;
      loadTriggerRef.current?.focus();
    }
  }, [showLoadDialog]);

  const handleOpenLoadDialog = () => {
    setLoadJsonText("");
    setLoadStatus("idle");
    setShowLoadDialog(true);
  };

  const handleConfirmLoad = () => {
    try {
      const parsed = JSON.parse(loadJsonText);
      loadState(parsed);
      setLoadStatus("success");
      setShowLoadDialog(false);
      setLoadJsonText("");
    } catch {
      setLoadStatus("error");
    }

    if (resetLoadStatusTimerRef.current) {
      clearTimeout(resetLoadStatusTimerRef.current);
    }
    resetLoadStatusTimerRef.current = setTimeout(
      () => setLoadStatus("idle"),
      LOAD_STATUS_RESET_DELAY_MS
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800"
            >
              BC
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight">GmbH-Kalkulator</h1>
              <p className="text-xs text-slate-600">Vermögensaufbau via GmbH</p>
            </div>
          </div>
          <div className="no-print flex flex-col items-end gap-1">
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label="Farbschema wechseln"
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {theme === "dark" ? "Hellmodus" : "Dunkelmodus"}
              </button>
              <button
                type="button"
                onClick={handleCopyParameters}
                className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors"
              >
                Parameter kopieren
              </button>
              <button
                type="button"
                onClick={handleDownloadParameters}
                className="inline-flex items-center rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 transition-colors"
              >
                JSON exportieren
              </button>
              <button
                ref={loadTriggerRef}
                type="button"
                onClick={handleOpenLoadDialog}
                className="inline-flex items-center rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-100 transition-colors"
              >
                Parameter laden
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center rounded-lg border border-green-200 bg-white px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-50 transition-colors"
              >
                JSON importieren
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="JSON-Datei importieren"
              />
              <Steuerannahmen />
            </div>
            <div className="text-right text-[11px]" role="status" aria-live="polite">
              {copyStatus === "success" && (
                <p className="text-green-700">In Zwischenablage kopiert.</p>
              )}
              {copyStatus === "error" && (
                <p className="text-red-700">Kopieren fehlgeschlagen.</p>
              )}
              {loadStatus === "success" && (
                <p className="text-green-700">Parameter geladen.</p>
              )}
              {loadStatus === "error" && (
                <p className="text-red-700">Ungültiges JSON.</p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Load dialog */}
      {showLoadDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="load-dialog-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl p-6 flex flex-col gap-4">
            <h2 id="load-dialog-title" className="text-base font-semibold text-gray-900">
              Parameter laden
            </h2>
            <p className="text-sm text-slate-600">
              JSON hier einfügen oder eingeben:
            </p>
            <textarea
              className="w-full h-48 rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-400 resize-y"
              value={loadJsonText}
              onChange={(e) => setLoadJsonText(e.target.value)}
              placeholder='{ "gruendung": { ... }, "betrieb": { ... }, "ende": { ... } }'
              autoFocus
            />
            {loadStatus === "error" && (
              <p className="text-xs text-red-700" role="alert">Ungültiges JSON. Bitte prüfen.</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setShowLoadDialog(false); setLoadStatus("idle"); }}
                className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleConfirmLoad}
                disabled={loadJsonText.trim() === ""}
                className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Laden
              </button>
            </div>
          </div>
        </div>
      )}

      <section aria-label="Dashboard" className="max-w-4xl mx-auto px-4 pt-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Dashboard</p>
              <h2 className="text-lg font-bold text-slate-900">Kritische Kennzahlen</h2>
            </div>
            <div
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                gesamtvergleich.vorteil > 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : gesamtvergleich.vorteil < 0
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              {gesamtvergleich.gewinnerText} · {formatSignedPercent(gesamtvergleich.vorteilProzent)}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardCards.map((card) => (
              <DashboardCard
                key={card.label}
                label={card.label}
                value={card.value}
                subtext={card.subtext}
                tone={card.tone}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Tab navigation */}
      <div className="bg-white border-b border-gray-200 sticky top-[57px] z-10">
        <div className="max-w-4xl mx-auto px-4">
          <nav className="flex gap-1" aria-label="Abschnitte" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                id={`tab-${tab.id}`}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`tab-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-600 hover:text-slate-800 hover:border-gray-300"
                }`}
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {activeTab === "gruendung" && (
          <div id="tab-panel-gruendung" role="tabpanel" aria-labelledby="tab-gruendung">
            <GruendungSection />
          </div>
        )}
        {activeTab === "betrieb" && (
          <div id="tab-panel-betrieb" role="tabpanel" aria-labelledby="tab-betrieb">
            <BetriebSection />
          </div>
        )}
        {activeTab === "ende" && (
          <div id="tab-panel-ende" role="tabpanel" aria-labelledby="tab-ende">
            <EndeSection />
          </div>
        )}
        {activeTab === "szenarien" && (
          <div id="tab-panel-szenarien" role="tabpanel" aria-labelledby="tab-szenarien" className="space-y-6">
            <SteuerOptimiererPanel />
            <SzenarioVergleich />
            <SensitivitaetsMatrix />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-slate-600 border-t border-gray-200 mt-8">
        <p>GmbH-Kalkulator · Alle Angaben ohne Gewähr · Keine Steuerberatung</p>
        <p className="mt-1">Steuerparameter basieren auf deutschen Steuer- und Sozialgesetzen (wählbar 2024, 2025, 2026, 2027)</p>
      </footer>
    </div>
  );
}

"use client";

import {
  DEFAULT_ZIELNETTO_BEREICH1,
  REINVESTIERTES_DARLEHEN_ZINSSATZ,
  berechneDarlehensZinsenSteuer,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneNettoGehalt,
} from "@/lib/calculations/ende";
import { EndeState, JahresErgebnis } from "@/lib/types";
import { JahresUebersicht } from "../JahresUebersicht";
import { EndeInputField } from "./EndeFormFields";

interface Bereich1SectionProps {
  ende: EndeState;
  setEnde: (partial: Partial<EndeState>) => void;
  offeneDarlehensschuld: number;
  aufgelaufeneZinsen: number;
  bereich1Ergebnisse: JahresErgebnis[];
}

export function Bereich1Section({
  ende,
  setEnde,
  offeneDarlehensschuld,
  aufgelaufeneZinsen,
  bereich1Ergebnisse,
}: Bereich1SectionProps) {
  const bereich1Details = bereich1Ergebnisse[0]?.details;

  const kirchensteuerSatz = ende.kirchensteuerSatz ?? 0;
  const gehaltBereich1 = bereich1Details?.bruttoGehalt ?? Math.max(0, ende.gehaltBereich1);
  const nettoGehaltBereich1 = bereich1Details?.nettoGehalt ?? berechneNettoGehalt(gehaltBereich1, undefined, kirchensteuerSatz);
  const zinsSteuerBereich1 =
    bereich1Details?.zinsSteuerBereich1 ??
    berechneDarlehensZinsenSteuer(aufgelaufeneZinsen, gehaltBereich1, undefined, kirchensteuerSatz);
  const zinsenNettoBereich1 =
    bereich1Details?.zinsenNettoBereich1 ?? aufgelaufeneZinsen - zinsSteuerBereich1;
  const zielnettoBereich1 = ende.zielnettoBereich1 ?? DEFAULT_ZIELNETTO_BEREICH1;
  const gkvBereich1 =
    bereich1Details?.gesetzlicheKrankenversicherungBeitrag ??
    berechneGesetzlicheKrankenversicherungBeitrag(gehaltBereich1 + aufgelaufeneZinsen);
  const teiltilgungBereich1 =
    bereich1Details?.teiltilgungBereich1 ??
    Math.min(
      offeneDarlehensschuld,
      Math.max(
        0,
        zielnettoBereich1 - (nettoGehaltBereich1 + zinsenNettoBereich1 - gkvBereich1)
      )
    );
  const einkommensteuerBereich1 = bereich1Details?.einkommensteuer ?? 0;
  const soliBereich1 = bereich1Details?.soli ?? 0;
  const konsumierbaresBereich1 =
    bereich1Details?.konsumierbaresNettoBereich1 ??
    nettoGehaltBereich1 + zinsenNettoBereich1 + teiltilgungBereich1 - gkvBereich1;
  const gesamtSteuerBereich1 =
    bereich1Ergebnisse[0]?.steuer ??
    zinsSteuerBereich1 + einkommensteuerBereich1 + soliBereich1;
  const neuesDarlehenBereich1 =
    bereich1Details?.neuesDarlehenStart ??
    Math.max(0, offeneDarlehensschuld - teiltilgungBereich1);
  const bereich1ZielDiff = konsumierbaresBereich1 - zielnettoBereich1;

  return (
    <>
      <div className="bg-amber-50 border border-amber-300 rounded-xl p-4">
        <p className="text-sm font-semibold text-amber-800 mb-1">⚠ Endfälliges Darlehen aktiv</p>
        <p className="text-xs text-amber-700">
          Da das Darlehen in der Betriebsphase endfällig gestellt ist, werden die aufgelaufenen Zinsen
          ({aufgelaufeneZinsen.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €) im ersten
          Schritt versteuert. Anschließend wird die Rückzahlung als neues Gesellschafterdarlehen
          mit {REINVESTIERTES_DARLEHEN_ZINSSATZ.toLocaleString("de-DE")} % in der GmbH weitergeführt.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">1</span>
            <p className="text-sm font-semibold text-amber-900">Ebene 1 / Bereich 1</p>
          </div>
          <p className="text-xs text-amber-800">
            Rückzahlung des alten Gesellschafterdarlehens, Versteuerung der aufgelaufenen Zinsen
            und Aufbau des neuen 3%-Darlehens in der GmbH.
          </p>
        </div>
        <div className="rounded-xl border-2 border-blue-300 bg-blue-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">2</span>
            <p className="text-sm font-semibold text-blue-900">Ebene 2 / Bereich 2</p>
          </div>
          <p className="text-xs text-blue-800">
            Laufende Zinsphase des neuen Gesellschafterdarlehens mit frei wählbarem GF-Gehalt und
            flexibler Tilgung nur bei Zielnetto-Lücke.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border-2 border-amber-300 p-4 md:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-600 mb-2">Ebene 1</p>
        <h3 className="font-semibold text-amber-800 mb-1">Bereich 1 – Rückzahlung & Neustart Gesellschafterdarlehen</h3>
        <p className="text-xs text-slate-500 mb-4">
          Die GmbH zahlt das bisherige Gesellschafterdarlehen steuerfrei zurück. Die aufgelaufenen Zinsen
          werden mit Einkommensteuer belastet. Das GF-Gehalt ist frei wählbar; die Teil-Tilgung wird
          automatisch auf die benötigte Rate gesetzt. Zusammen mit den netto verbleibenden Darlehenszinsen
          soll so das Zielnetto erreicht werden. Die restliche Darlehenssumme wird anschließend als neues Gesellschafterdarlehen für
          Bereich 2 weitergeführt.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="space-y-4">
            <EndeInputField
              label="Zielnetto Bereich 1 (€/Jahr)"
              value={zielnettoBereich1}
              onChange={(v) => setEnde({ zielnettoBereich1: Math.max(0, parseFloat(v) || 0) })}
              suffix="€/Jahr"
              hint={`Angestrebtes Netto des Gesellschafters zur freien Verfügung für das Abrechnungsjahr - ohne das in Bereich 2 reinvestierte Darlehen (default ${DEFAULT_ZIELNETTO_BEREICH1.toLocaleString("de-DE")} €)`}
              min={0}
            />
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-4">
              <EndeInputField
                label="GF-Gehalt Bereich 1"
                value={gehaltBereich1}
                onChange={(value) => {
                  const parsed = parseFloat(value);
                  setEnde({ gehaltBereich1: Math.max(0, Number.isFinite(parsed) ? parsed : 0) });
                }}
                suffix="€/Jahr"
                hint="Frei wählbar ohne Unter- und Obergrenze."
                min={0}
              />
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-medium text-slate-600">Automatische Teil-Tilgung Bereich 1</p>
                <p className="mt-1 text-lg font-bold text-slate-800">
                  {teiltilgungBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Wird automatisch auf die benötigte Rate gesetzt, um das Zielnetto möglichst zu erreichen (max. bis zur offenen Darlehenssumme).
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                <p className="text-xs font-medium text-slate-600">Gesamteinkommen & Steuern (Bereich 1)</p>
                <p className="text-xs text-slate-700">
                  Gesamteinkommen (brutto):{" "}
                  <span className="font-semibold">
                    {(gehaltBereich1 + aufgelaufeneZinsen).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
                  </span>
                  <span className="text-slate-400 ml-1">(Gehalt + Zinsen)</span>
                </p>
                <p className="text-xs text-slate-700">
                  Gesamtsteuern:{" "}
                  <span className={`font-semibold ${gesamtSteuerBereich1 > 0 ? "text-red-700" : "text-green-700"}`}>
                    {gesamtSteuerBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
                  </span>
                  <span className="text-slate-400 ml-1">(Zinsen-ESt + Gehalt-ESt/SolZ)</span>
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <p className="text-xs font-medium text-slate-600">Bereich-1 Zielabgleich</p>
                <p className="mt-1 text-lg font-bold text-slate-800">
                  {konsumierbaresBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € netto
                </p>
                <p className={`text-xs mt-1 ${bereich1ZielDiff >= 0 ? "text-green-700" : "text-red-700"}`}>
                  {bereich1ZielDiff >= 0 ? "Überschuss" : "Fehlbetrag"}: {Math.abs(bereich1ZielDiff).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
                </p>
              </div>
            </div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
            <p className="text-xs text-amber-700 font-medium">Gesellschafter Bereich-1 Übersicht</p>
            <p className="text-xs text-amber-700 border-b border-amber-200 pb-1 mb-1 font-medium">Einnahmen</p>
            <p className="text-xs text-amber-700">Gesamte Darlehensrückzahlung alt: <span className="font-semibold text-blue-700">+ {offeneDarlehensschuld.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Davon Teil-Tilgung privat verfügbar: <span className="font-semibold text-blue-700">+ {teiltilgungBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Zinsen brutto Darlehen: <span className="font-semibold">+ {aufgelaufeneZinsen.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">GF-Gehalt brutto: <span className="font-semibold">+ {gehaltBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700 border-b border-amber-200 pb-1 mb-1 font-medium mt-2">Steuern (Gesamtlast)</p>
            <p className="text-xs text-amber-700">Einkommensteuer auf Zinsen (progressiv): <span className="font-semibold text-red-700">− {zinsSteuerBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Einkommensteuer + SolZ Gehalt: <span className="font-semibold text-red-700">− {(einkommensteuerBereich1 + soliBereich1).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Gesetzliche Kranken- & Pflegeversicherung (aus Netto): <span className="font-semibold text-red-700">− {gkvBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs font-semibold text-amber-800">Steuern gesamt: <span className="text-red-700">− {gesamtSteuerBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Netto-Zinsen für Zielnetto: <span className="font-semibold text-green-700">+ {zinsenNettoBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-xs text-amber-700">Neues Gesellschafterdarlehen für Bereich 2: <span className="font-semibold text-blue-700">+ {neuesDarlehenBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €</span></p>
            <p className="text-sm font-bold text-amber-900 border-t border-amber-300 pt-1 mt-1">
              Frei verfügbares Netto Gesellschafter: {konsumierbaresBereich1.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              {" "}
              <span className={konsumierbaresBereich1 >= zielnettoBereich1 ? "text-green-700" : "text-red-700"}>
                ({konsumierbaresBereich1 >= zielnettoBereich1 ? "≥" : "<"} Zielnetto {zielnettoBereich1.toLocaleString("de-DE")} €)
              </span>
            </p>
            <p className="text-xs text-amber-600">
              Für das Zielnetto zählen das Netto-GF-Gehalt, die Netto-Darlehenszinsen und die steuerfreie Teil-Tilgung.
              Der Rest des Darlehens bleibt als Vermögenswert in der GmbH gebunden.
            </p>
          </div>
        </div>
        {bereich1Ergebnisse.length > 0 && (
          <JahresUebersicht ergebnisse={bereich1Ergebnisse} title="Bereich 1 – Gesellschafterzufluss, GmbH-GuV und GmbH-Bilanz" variant="betrieb" />
        )}
      </div>
    </>
  );
}

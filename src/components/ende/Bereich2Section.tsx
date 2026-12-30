"use client";

import {
  DEFAULT_ZIELNETTO_BEREICH2,
  REINVESTIERTES_DARLEHEN_ZINSSATZ,
  berechneDarlehensAuszahlung,
  berechneDarlehensZinsenSteuer,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneGewinnausschuettungsteuer,
  berechneMaxSteuerfreieAusschuettungTeileinkuenfte,
  berechneGehaltEffizienzPunkte,
  berechneNettoGehalt,
} from "@/lib/calculations/ende";
import { BetriebState, EndeState, JahresErgebnis } from "@/lib/types";
import { JahresUebersicht } from "../JahresUebersicht";
import { EndeInputField } from "./EndeFormFields";

interface Bereich2SectionProps {
  betrieb: BetriebState;
  ende: EndeState;
  setEnde: (partial: Partial<EndeState>) => void;
  offeneDarlehensschuld: number;
  betriebDarlehenEndfaellig: boolean;
  endeDarlehenEndfaellig: boolean;
  bereich2Ergebnisse: JahresErgebnis[];
}

export function Bereich2Section({
  betrieb,
  ende,
  setEnde,
  offeneDarlehensschuld,
  betriebDarlehenEndfaellig,
  endeDarlehenEndfaellig,
  bereich2Ergebnisse,
}: Bereich2SectionProps) {
  const bereich2Details = bereich2Ergebnisse[0]?.details;
  const letzterBereich2Details = bereich2Ergebnisse[bereich2Ergebnisse.length - 1]?.details;

  const zinssatz = Math.max(0, betrieb.darlehen.zinssatz);
  const { zinsertragBrutto: zinsertragProJahr, tilgungsanteil: tilgungProJahr } =
    berechneDarlehensAuszahlung(
      offeneDarlehensschuld,
      zinssatz,
      Math.max(1, ende.laufzeitJahre),
      ende.tilgungsrate
    );
  const kirchensteuerSatz = ende.kirchensteuerSatz ?? 0;
  const zinsensteuerProJahr = berechneDarlehensZinsenSteuer(
    zinsertragProJahr,
    ende.geschaeftsfuehrergehalt,
    undefined,
    kirchensteuerSatz
  );
  const nettoDarlehensauszahlungProJahr =
    tilgungProJahr + (zinsertragProJahr - zinsensteuerProJahr);

  const nettoGehalt = berechneNettoGehalt(ende.geschaeftsfuehrergehalt, undefined, kirchensteuerSatz);
  const persoenlicherSteuersatz = (ende.persoenlicherSteuersatz ?? 42) / 100;
  const { steuer: ausschuettungsteuer, methode } = berechneGewinnausschuettungsteuer(
    ende.gewinnausschuettung,
    persoenlicherSteuersatz,
    undefined,
    kirchensteuerSatz,
    ende.ausschuettungVerfahren ?? "auto"
  );

  const bereich2DarlehenZinsen = bereich2Details?.darlehenZinsen ?? 0;
  const bereich2DarlehenZinsenSteuer = bereich2Details?.darlehenZinsenSteuer ?? 0;
  const bereich2DarlehenZinsenNetto = bereich2Details?.darlehenZinsenNetto ?? 0;
  const bereich2AutoGehalt = bereich2Details?.bruttoGehalt ?? 0;
  const bereich2NettoGehalt = bereich2Details?.nettoGehalt ?? 0;
  const bereich2Gkv = bereich2Details?.gesetzlicheKrankenversicherungBeitrag ?? 0;
  const bereich2FlexibleTilgung = bereich2Details?.darlehenTilgung ?? 0;
  const zielnettoBereich2 = ende.zielnettoBereich2 ?? DEFAULT_ZIELNETTO_BEREICH2;
  const bereich2KonsumVorTilgung =
    bereich2Details?.konsumVorTilgung ?? bereich2NettoGehalt + bereich2DarlehenZinsenNetto;
  const bereich2GesamtNetto =
    bereich2Ergebnisse[0]?.nettogewinn ?? bereich2KonsumVorTilgung + bereich2FlexibleTilgung;
  const bereich2ZielDiff = bereich2GesamtNetto - zielnettoBereich2;

  return (
    <div className={`bg-white rounded-xl shadow-sm p-4 md:p-6 ${betriebDarlehenEndfaellig ? "border-2 border-blue-300" : "border border-gray-200"}`}>
      {betriebDarlehenEndfaellig && (
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600 mb-2">Ebene 2</p>
      )}
      <h3 className="font-semibold text-gray-700 mb-1">
        {betriebDarlehenEndfaellig ? "Bereich 2 – Laufende Auszahlungsphase" : "Auszahlungsphase"}
      </h3>
      {betriebDarlehenEndfaellig && (
        <p className="text-xs text-slate-500 mb-4">
          Das neue Gesellschafterdarlehen aus Bereich 1 bleibt in der GmbH, verzinst sich mit {REINVESTIERTES_DARLEHEN_ZINSSATZ.toLocaleString("de-DE")} %
          und wird nur soweit getilgt, wie das Zielnetto sonst nicht erreicht würde.
        </p>
      )}

      {/* Zielnetto Bereich 2 */}
      {!endeDarlehenEndfaellig && (
        <div className="mb-4 max-w-xs">
          <EndeInputField
            label="Zielnetto Bereich 2 (€/Jahr)"
            value={zielnettoBereich2}
            onChange={(v) => setEnde({ zielnettoBereich2: Math.max(0, parseFloat(v) || 0) })}
            suffix="€/Jahr"
            hint={`Angestrebtes Netto-Jahreseinkommen für die laufende Auszahlungsphase (Default ${DEFAULT_ZIELNETTO_BEREICH2.toLocaleString("de-DE")} €)`}
            min={0}
          />
        </div>
      )}
      {endeDarlehenEndfaellig && (
        <p className="mb-4 text-xs text-slate-500">
          Zielnetto Bereich 2 ist bei endfälligem Ende-Darlehen deaktiviert, da Tilgung und Zinsen erst im letzten Jahr ausgezahlt werden.
        </p>
      )}

      {/* GF Salary */}
      <div className="mb-4">
        <h4 className="font-semibold text-gray-600 mb-3">
          Geschäftsführergehalt {betriebDarlehenEndfaellig ? "Bereich 2" : ""}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <EndeInputField
            label="Brutto-Jahresgehalt (€)"
            value={ende.geschaeftsfuehrergehalt}
            onChange={(v) => {
              const parsed = parseFloat(v);
              const normalized = Number.isFinite(parsed) ? parsed : 0;
              setEnde({ geschaeftsfuehrergehalt: Math.max(0, normalized) });
            }}
            suffix="€/Jahr"
            hint="Frei wählbar ohne Unter- und Obergrenze."
            min={0}
          />
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-xs text-green-600 font-medium">Netto-Gehalt (geschätzt)</p>
            <p className="text-lg font-bold text-green-800">
              {nettoGehalt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr
            </p>
            <p className="text-xs text-green-600 mt-1">
              {(nettoGehalt / 12).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Monat
            </p>
          </div>
        </div>
      </div>

      {/* Simulated profit */}
      <div className="mb-4">
        <h4 className="font-semibold text-gray-600 mb-3">Simulierter Gewinn</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <EndeInputField
            label="Simulierter Gewinn (€/Jahr)"
            value={ende.simulierterGewinn ?? 0}
            onChange={(v) => setEnde({ simulierterGewinn: Math.max(0, parseFloat(v) || 0) })}
            suffix="€/Jahr"
            hint="Betriebsgewinn vor Betriebsausgaben und Benefits"
            min={0}
          />
        </div>
      </div>

      {betriebDarlehenEndfaellig && (
        <div className="mb-4">
          <h4 className="font-semibold text-gray-600 mb-3">Bereich 2 (erstes Jahr)</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-xs text-green-600 font-medium">GF-Gehalt Bereich 2</p>
              <p className="text-lg font-bold text-green-800">
                {bereich2AutoGehalt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr
              </p>
              <p className="text-xs text-green-600 mt-1">
                Netto-Gehalt: {bereich2NettoGehalt.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-700 font-medium">Zinsen neues Darlehen ({REINVESTIERTES_DARLEHEN_ZINSSATZ.toLocaleString("de-DE")} %)</p>
              <p className="text-lg font-bold text-amber-900">
                {bereich2DarlehenZinsen.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr brutto
              </p>
              <p className="text-xs text-amber-600 mt-1">
                Steuer: {bereich2DarlehenZinsenSteuer.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € · Netto: {bereich2DarlehenZinsenNetto.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
              <p className="text-xs text-amber-600 mt-1">
                GKV-Beitrag: {bereich2Gkv.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-700 font-medium">Flexible Tilgung</p>
              <p className="text-lg font-bold text-blue-900">
                {bereich2FlexibleTilgung.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Vor Tilgung: {bereich2KonsumVorTilgung.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € netto
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
        <p className="text-xs font-semibold text-emerald-900">0-€-Steuer-Entnahme-Optionen</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={ende.entnahmeLeiterAktiv ?? false}
              onChange={(e) => setEnde({ entnahmeLeiterAktiv: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            Entnahme-Leiter (0 € ESt)
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={ende.einlagekontoNutzungAktiv ?? false}
              onChange={(e) => setEnde({ einlagekontoNutzungAktiv: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            Einlagekonto (§ 27 KStG) nutzen
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={ende.zusammenveranlagung ?? false}
              onChange={(e) => setEnde({ zusammenveranlagung: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            Zusammenveranlagung (2× Freibetrag)
          </label>
        </div>
        <p className="text-[11px] text-emerald-800">
          Steuerfreie Ausschüttung im Teileinkünfteverfahren (0 € ESt bei sonstigen Einkünften = 0 €): bis zu{" "}
          <strong>
            {berechneMaxSteuerfreieAusschuettungTeileinkuenfte(
              betrieb.steuerjahr,
              ende.zusammenveranlagung
            ).toLocaleString("de-DE", { maximumFractionDigits: 0 })}{" "}
            €/Jahr
          </strong>{" "}
          · Gehalts-Sweet-Spot (0 % ESt):{" "}
          <strong>
            {berechneGehaltEffizienzPunkte(
              betrieb.steuerjahr,
              ende.zusammenveranlagung,
              betrieb.anzahlKinder
            ).sweetSpot.bruttoGehalt.toLocaleString("de-DE")}{" "}
            €/Jahr
          </strong>
        </p>
      </div>
      {!endeDarlehenEndfaellig && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-600">
            {betriebDarlehenEndfaellig ? "Bereich-2 Zielabgleich" : "Zielabgleich Auszahlungsphase"}
          </p>
          <p className="mt-1 text-lg font-bold text-slate-800">
            {bereich2GesamtNetto.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € netto
          </p>
          <p className={`text-xs mt-1 ${bereich2ZielDiff >= 0 ? "text-green-700" : "text-red-700"}`}>
            {bereich2ZielDiff >= 0 ? "Überschuss" : "Fehlbetrag"}: {Math.abs(bereich2ZielDiff).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
          </p>
        </div>
      )}

      {/* Darlehensauszahlung – only relevant when not endfaellig */}
      {!endeDarlehenEndfaellig && (
        <div className="mb-4">
          <h4 className="font-semibold text-gray-600 mb-1">Darlehensauszahlung (aus GmbH an Gesellschafter)</h4>
          <p className="text-xs text-slate-500 mb-3">
            Die jährliche Auszahlung wird in Zinsertrag und Darlehensrückzahlung aufgeteilt.
            Der Zinsanteil wird mit progressiver Einkommensteuer besteuert (§ 32d Abs. 2 Nr. 1b EStG).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <EndeInputField
              label="Tilgungsrate pro Jahr (€)"
              value={ende.tilgungsrate}
              onChange={(v) => setEnde({ tilgungsrate: Math.max(0, parseFloat(v) || 0) })}
              suffix="€/Jahr"
              hint="0 = lineare Tilgung über die verbleibenden Jahre"
              min={0}
            />
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-700 font-medium">Ausgangswerte Jahr 1</p>
              <p className="text-lg font-bold text-amber-900">
                {nettoDarlehensauszahlungProJahr.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr netto
              </p>
              <p className="text-xs text-amber-600 mt-1">
                Restschuld: {offeneDarlehensschuld.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € · Zinssatz: {zinssatz.toLocaleString("de-DE", { minimumFractionDigits: 2 })}%
              </p>
              <p className="text-xs text-amber-600 mt-1">
                Zinsanteil: {zinsertragProJahr.toLocaleString("de-DE", { minimumFractionDigits: 2 })} € · Tilgung: {tilgungProJahr.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
              <p className="text-xs text-amber-600 mt-1">
                Einkommensteuer Zinsanteil: {zinsensteuerProJahr.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
              <p className="text-xs text-amber-600 mt-1">
                GKV- & PV-Beitrag (aus Netto): {berechneGesetzlicheKrankenversicherungBeitrag(ende.geschaeftsfuehrergehalt + zinsertragProJahr + ende.gewinnausschuettung).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-xs text-slate-700 font-medium">Logik</p>
              <p className="text-xs text-slate-600 mt-1">
                Die Tilgungsrate kann frei angegeben werden. Bei 0 erfolgt lineare Tilgung über die verbleibenden Jahre.
                Auf die jeweilige Restschuld fällt zusätzlich der Zinsanteil an.
              </p>
            </div>
          </div>
        </div>
      )}
      {endeDarlehenEndfaellig && (
        <div className="mb-4">
          <h4 className="font-semibold text-gray-600 mb-1">Darlehensauszahlung (endfällig am Laufzeitende)</h4>
          <p className="text-xs text-slate-500 mb-3">
            Während der Ende-Phase erfolgen keine laufenden Auszahlungen aus dem Darlehen. Zinsen werden bis zum letzten Jahr aufgestaut und dann zusammen mit der Darlehenstilgung ausgezahlt.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-700 font-medium">Ausgangswerte Endjahr</p>
            <p className="text-lg font-bold text-amber-900">
              {((letzterBereich2Details?.darlehenGesamtauszahlungNetto ?? 0)).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr netto
            </p>
            <p className="text-xs text-amber-600 mt-1">
              Endfällige Tilgung: {(letzterBereich2Details?.darlehenTilgung ?? 0).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
            <p className="text-xs text-amber-600 mt-1">
              Aufgelaufene Zinsen: {(letzterBereich2Details?.darlehenZinsen ?? 0).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
          </div>
        </div>
      )}

      {/* Profit distribution */}
      <div className="mb-4">
        <h4 className="font-semibold text-gray-600 mb-3">Gewinnausschüttung</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <EndeInputField
            label="Jährliche Ausschüttung (€)"
            value={ende.gewinnausschuettung}
            onChange={(v) => setEnde({ gewinnausschuettung: parseFloat(v) || 0 })}
            suffix="€/Jahr"
            hint="Gewinn nach GmbH-Steuern"
          />
          <EndeInputField
            label="Persönlicher Steuersatz (%)"
            value={ende.persoenlicherSteuersatz ?? 42}
            onChange={(v) => setEnde({ persoenlicherSteuersatz: Math.max(0, Math.min(100, parseFloat(v) || 0)) })}
            suffix="%"
            hint="Relevant für das Teileinkünfteverfahren (Default 42 %)"
            min={0}
            max={100}
          />
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <p className="text-xs text-purple-600 font-medium">Ausschüttungsteuer ({methode})</p>
            <p className="text-lg font-bold text-purple-800">
              {ausschuettungsteuer.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €/Jahr
            </p>
            <p className="text-xs text-purple-600 mt-1">
              Netto: {(ende.gewinnausschuettung - ausschuettungsteuer).toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
            </p>
          </div>
        </div>
        <div className="mt-3 max-w-sm">
          <label htmlFor="ausschuettungVerfahren" className="block text-sm font-medium text-gray-700 mb-1">
            Besteuerungsverfahren (§ 3 Nr. 40 EStG)
          </label>
          <select
            id="ausschuettungVerfahren"
            value={ende.ausschuettungVerfahren ?? "auto"}
            onChange={(e) => {
              const val = e.target.value;
              const verfahren =
                val === "abgeltung" || val === "teileinkuenfte" ? val : "auto";
              setEnde({ ausschuettungVerfahren: verfahren });
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="auto">Automatisch (Günstigerprüfung)</option>
            <option value="abgeltung">Abgeltungssteuer (25 % + SolZ)</option>
            <option value="teileinkuenfte">Teileinkünfteverfahren (60 % zum pers. Steuersatz)</option>
          </select>
        </div>
      </div>

      {/* Duration */}
      <div className="mb-4">
        <h4 className="font-semibold text-gray-600 mb-3">Zeitraum {betriebDarlehenEndfaellig ? "Bereich 2" : ""}</h4>
        <div className="max-w-xs">
          <EndeInputField
            label="Laufzeit Auszahlungsphase (Jahre)"
            value={ende.laufzeitJahre}
            onChange={(v) => setEnde({ laufzeitJahre: parseInt(v) || 1 })}
            suffix="Jahre"
          />
        </div>
      </div>

      {/* Results Bereich 2 */}
      {bereich2Ergebnisse.length > 0 && (
        <JahresUebersicht
          ergebnisse={bereich2Ergebnisse}
          title={betriebDarlehenEndfaellig ? "Bereich 2 – Laufende Zins- und Tilgungsphase" : "Jahresergebnisse Auszahlungsphase"}
          variant="betrieb"
        />
      )}
    </div>
  );
}

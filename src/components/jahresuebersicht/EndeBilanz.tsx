"use client";

import React from "react";
import { JahresErgebnis } from "@/lib/types";
import { BilanzRow, Divider, SectionHeader } from "./formatters";

function EndeBereich1Bilanz({ e }: { e: JahresErgebnis }) {
  const d = e.details as Record<string, number>;
  const betriebskostenPosten = e.betriebskostenPosten ?? [];
  return (
    <div className="space-y-0.5 text-xs">
      <SectionHeader label="Bereich 1 – Gesellschafter" />
      <SectionHeader label="Einnahmen (brutto)" />
      {d.bruttoGehalt !== undefined && (
        <BilanzRow label="Brutto-Gehalt" value={d.bruttoGehalt} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.darlehenZinsen !== undefined && d.darlehenZinsen > 0 && (
        <BilanzRow label="Zinsanteil Darlehen (brutto)" value={d.darlehenZinsen} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.darlehenTilgung !== undefined && d.darlehenTilgung > 0 && (
        <BilanzRow label="Darlehensrückzahlung (Tilgung)" value={d.darlehenTilgung} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.gewinnausschuettung !== undefined && d.gewinnausschuettung > 0 && (
        <BilanzRow label="Gewinnausschüttung (brutto)" value={d.gewinnausschuettung} prefix="+" colorClass="text-gray-700" indent />
      )}

      <SectionHeader label="Steuern (Privat)" />
      {d.einkommensteuer !== undefined && (
        <BilanzRow label="− Einkommensteuer" value={d.einkommensteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.soli !== undefined && d.soli > 0 && (
        <BilanzRow label="− Solidaritätszuschlag" value={d.soli} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.darlehenZinsenSteuer !== undefined && d.darlehenZinsenSteuer > 0 && (
        <BilanzRow label="− Einkommensteuer auf Zinsanteil" value={d.darlehenZinsenSteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.kstSteuer !== undefined && d.kstSteuer > 0 && (
        <BilanzRow label="− Körperschaftsteuer (Finanzamt)" value={d.kstSteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.ausschuettungsteuer !== undefined && d.ausschuettungsteuer > 0 && (
        <BilanzRow label="− Steuer auf Ausschüttung" value={d.ausschuettungsteuer} prefix="−" colorClass="text-red-600" indent />
      )}

      <SectionHeader label="Netto beim Gesellschafter" />
      {d.nettoGehalt !== undefined && (
        <BilanzRow label="Netto-Gehalt" value={d.nettoGehalt} prefix="+" colorClass="text-green-700" indent />
      )}
      <Divider />
      <BilanzRow
        label="= Frei verfügbares Netto"
        value={d.konsumierbaresNettoBereich1}
        prefix={d.konsumierbaresNettoBereich1 >= 0 ? "+" : "−"}
        bold
        colorClass="text-green-700"
      />
      <BilanzRow
        label="= Frei verfügbares Netto pro Monat"
        value={d.konsumierbaresNettoBereich1 / 12}
        prefix={d.konsumierbaresNettoBereich1 >= 0 ? "+" : "−"}
        bold
        colorClass="text-green-700"
      />

      <SectionHeader label="Reinvestition in Bereich 2" />
      <BilanzRow label="Neues Gesellschafterdarlehen" value={d.neuesDarlehenStart} prefix="+" colorClass="text-blue-700" indent />
      <BilanzRow label="Davon Tilgung Alt-Darlehen" value={d.darlehenTilgung} prefix="+" colorClass="text-blue-600" indent />
      {d.darlehenZinsenNetto !== undefined && d.darlehenZinsenNetto > 0 && (
        <BilanzRow label="Davon Zinsen nach Steuern" value={d.darlehenZinsenNetto} prefix="+" colorClass="text-blue-600" indent />
      )}

      <SectionHeader label="Bereich 1 – Gewinn- und Verlustrechnung der GmbH" />
      {d.simulierterGewinn !== undefined && d.simulierterGewinn > 0 && (
        <BilanzRow label="+ Simulierter Betriebsgewinn" value={d.simulierterGewinn} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.theoretischerEtfErtrag !== undefined && (
        <BilanzRow label="+ ETF-Ertrag (theoretisch)" value={d.theoretischerEtfErtrag} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.betriebsausgabenGesamt !== undefined && (
        <BilanzRow label={d.bruttoGehalt > 0 ? "− Betriebsausgaben (ohne Gehalt)" : "− Betriebsausgaben"} value={d.betriebsausgabenGesamt} prefix="−" colorClass="text-gray-600" indent />
      )}
      {betriebskostenPosten.map((posten, index) => (
        <BilanzRow
          key={`${posten.label}-${index}`}
          label={`• ${posten.label}`}
          value={posten.wert}
          colorClass="text-gray-500"
          indent
        />
      ))}
      {d.investitionsGewinnVerlustProJahr !== 0 && d.investitionsGewinnVerlustProJahr !== undefined && (
        <BilanzRow
          label={`${d.investitionsGewinnVerlustProJahr >= 0 ? "+" : "−"} Investitions-Gewinn/Verlust`}
          value={d.investitionsGewinnVerlustProJahr}
          prefix={d.investitionsGewinnVerlustProJahr >= 0 ? "+" : "−"}
          colorClass={d.investitionsGewinnVerlustProJahr >= 0 ? "text-green-700" : "text-red-600"}
          indent
        />
      )}
      {d.investitionsZinsaufwandProJahr > 0 && (
        <BilanzRow label="− Zinsen auf Investitionskredite" value={d.investitionsZinsaufwandProJahr} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.investitionsTilgungProJahr > 0 && (
        <BilanzRow label="− Tilgung Investitionskredite" value={d.investitionsTilgungProJahr} prefix="−" colorClass="text-gray-600" indent />
      )}
      {(d.investitionsZinsaufwandProJahr > 0 || d.investitionsTilgungProJahr > 0) && d.investitionsNettoCashflowProJahr !== undefined && d.investitionsNettoCashflowProJahr !== 0 && (
        <BilanzRow
          label={`= Investitions-Cashflow (netto)`}
          value={d.investitionsNettoCashflowProJahr}
          prefix={d.investitionsNettoCashflowProJahr >= 0 ? "+" : "−"}
          colorClass={d.investitionsNettoCashflowProJahr >= 0 ? "text-teal-700" : "text-red-600"}
          bold
          indent
        />
      )}
      {d.bruttoGehalt !== undefined && d.bruttoGehalt > 0 && (
        <BilanzRow label="− GF-Gehalt (brutto, Betriebsausgabe)" value={d.bruttoGehalt} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.firmenGuVZinsaufwand !== undefined && d.firmenGuVZinsaufwand > 0 && (
        <BilanzRow label="− Zinsaufwand auf Darlehen" value={d.firmenGuVZinsaufwand} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.verlustVortragGenutzt !== undefined && d.verlustVortragGenutzt > 0 && (
        <BilanzRow label="− Verlustvortrag verrechnet" value={d.verlustVortragGenutzt} prefix="−" colorClass="text-emerald-600" indent />
      )}
      {d.steuerpflichtigerGewinn !== undefined && d.steuerpflichtigerGewinn > 0 && (
        <>
          <Divider />
          <BilanzRow label="= Steuerpflichtiger Gewinn (Bemessungsgrundlage)" value={d.steuerpflichtigerGewinn} prefix="=" bold colorClass="text-gray-700" indent />
        </>
      )}
      {d.verlustvortrag !== undefined && d.verlustvortrag > 0 && (
        <BilanzRow label="Verbleibender Verlustvortrag" value={d.verlustvortrag} colorClass="text-amber-600" indent />
      )}
      {d.vorabpauschalesteuer !== undefined && d.vorabpauschalesteuer > 0 && (
        <BilanzRow label="− Steuer auf Vorabpauschale" value={d.vorabpauschalesteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.gmbhSteuerKst !== undefined && d.gmbhSteuerKst > 0 && (
        <BilanzRow label="− Körperschaftsteuer inkl. Soli (KSt, 15,825 %)" value={d.gmbhSteuerKst} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.gmbhSteuerGewSt !== undefined && d.gmbhSteuerGewSt > 0 && (
        <BilanzRow label="− Gewerbesteuer (GewSt)" value={d.gmbhSteuerGewSt} prefix="−" colorClass="text-red-600" indent />
      )}
      <Divider />
      <BilanzRow
        label="= GuV-Saldo der GmbH"
        value={d.firmenGuVSaldo}
        prefix={d.firmenGuVSaldo >= 0 ? "+" : "−"}
        bold
        colorClass="text-gray-800"
      />

      {(d.firmenEtfVermoegen !== undefined && d.firmenDarlehensverbindlichkeit !== undefined) && (
        <>
          <SectionHeader label="Bereich 1 – Bilanz der GmbH" />
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide pl-0 mb-0.5">Aktiva</p>
          <BilanzRow label="ETF-/Liquiditätsbestand vor Bereich 1" value={d.firmenEtfVermoegenVorBereich1} prefix="+" colorClass="text-blue-600" indent />
          <BilanzRow label="ETF-/Liquiditätsbestand nach Bereich 1" value={d.firmenEtfVermoegen} prefix="+" colorClass="text-blue-700" bold indent />
          {d.investitionsKapitalGesamt > 0 && (
            <BilanzRow label="Investitionskapital (GmbH)" value={d.investitionsKapitalGesamt} prefix="+" colorClass="text-blue-700" bold indent />
          )}
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mt-2 mb-0.5">Passiva</p>
          <BilanzRow label="Neues Gesellschafterdarlehen nach Neustart" value={d.firmenDarlehensverbindlichkeit} prefix="−" colorClass="text-gray-600" indent />
          {d.investitionsKreditRestschuld > 0 && (
            <BilanzRow label="Investitionskredite (Restschuld)" value={d.investitionsKreditRestschuld} prefix="−" colorClass="text-gray-600" indent />
          )}
          <Divider />
          <BilanzRow
            label="= GmbH-Nettovermögen nach Bereich 1"
            value={d.firmenNettovermoegen}
            prefix={d.firmenNettovermoegen >= 0 ? "+" : "−"}
            bold
            colorClass="text-blue-800"
          />
        </>
      )}
    </div>
  );
}

function EndeBereich2Bilanz({ e }: { e: JahresErgebnis }) {
  const d = e.details as Record<string, number>;
  const betriebskostenPosten = e.betriebskostenPosten ?? [];
  return (
    <div className="space-y-0.5 text-xs">
      <SectionHeader label="Bereich 2 – Gesellschafter" />
      <SectionHeader label="Einnahmen (brutto)" />
      {d.bruttoGehalt !== undefined && (
        <BilanzRow label="Brutto-Gehalt" value={d.bruttoGehalt} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.darlehenZinsen !== undefined && d.darlehenZinsen > 0 && (
        <BilanzRow label="Zinsanteil Darlehen (brutto)" value={d.darlehenZinsen} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.darlehenTilgung !== undefined && d.darlehenTilgung > 0 && (
        <BilanzRow label="Darlehensrückzahlung (Tilgung)" value={d.darlehenTilgung} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.gewinnausschuettung !== undefined && d.gewinnausschuettung > 0 && (
        <BilanzRow label="Gewinnausschüttung (brutto)" value={d.gewinnausschuettung} prefix="+" colorClass="text-gray-700" indent />
      )}

      <SectionHeader label="Steuern (Privat)" />
      {d.einkommensteuer !== undefined && (
        <BilanzRow label="− Einkommensteuer" value={d.einkommensteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.soli !== undefined && d.soli > 0 && (
        <BilanzRow label="− Solidaritätszuschlag" value={d.soli} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.darlehenZinsenSteuer !== undefined && d.darlehenZinsenSteuer > 0 && (
        <BilanzRow label="− Einkommensteuer auf Zinsanteil" value={d.darlehenZinsenSteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.kstSteuer !== undefined && d.kstSteuer > 0 && (
        <BilanzRow label="− Körperschaftsteuer (Finanzamt)" value={d.kstSteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.ausschuettungsteuer !== undefined && d.ausschuettungsteuer > 0 && (
        <BilanzRow label="− Steuer auf Ausschüttung" value={d.ausschuettungsteuer} prefix="−" colorClass="text-red-600" indent />
      )}

      <SectionHeader label="Netto beim Gesellschafter" />
      {d.nettoGehalt !== undefined && (
        <BilanzRow label="Netto-Gehalt" value={d.nettoGehalt} prefix="+" colorClass="text-green-700" indent />
      )}
      {d.darlehenZinsenNetto !== undefined && d.darlehenZinsenNetto > 0 && (
        <BilanzRow label="Zinsanteil (netto)" value={d.darlehenZinsenNetto} prefix="+" colorClass="text-green-700" indent />
      )}
      {d.darlehenTilgung !== undefined && d.darlehenTilgung > 0 && (
        <BilanzRow label="Tilgung (steuerfrei)" value={d.darlehenTilgung} prefix="+" colorClass="text-green-700" indent />
      )}
      {d.nettoAusschuettung !== undefined && d.nettoAusschuettung > 0 && (
        <BilanzRow label="Netto-Ausschüttung" value={d.nettoAusschuettung} prefix="+" colorClass="text-green-700" indent />
      )}
      <Divider />
      <BilanzRow
        label="= Gesamt Netto"
        value={e.nettogewinn}
        prefix={e.nettogewinn >= 0 ? "+" : "−"}
        bold
        colorClass="text-green-700"
      />
      <BilanzRow
        label="= Gesamt Netto pro Monat"
        value={e.nettogewinn / 12}
        prefix={e.nettogewinn >= 0 ? "+" : "−"}
        bold
        colorClass="text-green-700"
      />

      <SectionHeader label="Bereich 2 – Gewinn- und Verlustrechnung der GmbH" />
      {d.simulierterGewinn !== undefined && d.simulierterGewinn > 0 && (
        <BilanzRow label="+ Simulierter Betriebsgewinn" value={d.simulierterGewinn} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.theoretischerEtfErtrag !== undefined && (
        <BilanzRow label="+ ETF-Ertrag (theoretisch)" value={d.theoretischerEtfErtrag} prefix="+" colorClass="text-gray-700" indent />
      )}
      {d.betriebsausgabenGesamt !== undefined && (
        <BilanzRow label={d.bruttoGehalt > 0 ? "− Betriebsausgaben (ohne Gehalt)" : "− Betriebsausgaben"} value={d.betriebsausgabenGesamt} prefix="−" colorClass="text-gray-600" indent />
      )}
      {betriebskostenPosten.map((posten, index) => (
        <BilanzRow
          key={`${posten.label}-${index}`}
          label={`• ${posten.label}`}
          value={posten.wert}
          colorClass="text-gray-500"
          indent
        />
      ))}
      {d.investitionsGewinnVerlustProJahr !== 0 && d.investitionsGewinnVerlustProJahr !== undefined && (
        <BilanzRow
          label={`${d.investitionsGewinnVerlustProJahr >= 0 ? "+" : "−"} Investitions-Gewinn/Verlust`}
          value={d.investitionsGewinnVerlustProJahr}
          prefix={d.investitionsGewinnVerlustProJahr >= 0 ? "+" : "−"}
          colorClass={d.investitionsGewinnVerlustProJahr >= 0 ? "text-green-700" : "text-red-600"}
          indent
        />
      )}
      {d.investitionsZinsaufwandProJahr > 0 && (
        <BilanzRow label="− Zinsen auf Investitionskredite" value={d.investitionsZinsaufwandProJahr} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.investitionsTilgungProJahr > 0 && (
        <BilanzRow label="− Tilgung Investitionskredite" value={d.investitionsTilgungProJahr} prefix="−" colorClass="text-gray-600" indent />
      )}
      {(d.investitionsZinsaufwandProJahr > 0 || d.investitionsTilgungProJahr > 0) && d.investitionsNettoCashflowProJahr !== undefined && d.investitionsNettoCashflowProJahr !== 0 && (
        <BilanzRow
          label={`= Investitions-Cashflow (netto)`}
          value={d.investitionsNettoCashflowProJahr}
          prefix={d.investitionsNettoCashflowProJahr >= 0 ? "+" : "−"}
          colorClass={d.investitionsNettoCashflowProJahr >= 0 ? "text-teal-700" : "text-red-600"}
          bold
          indent
        />
      )}
      {d.bruttoGehalt !== undefined && d.bruttoGehalt > 0 && (
        <BilanzRow label="− GF-Gehalt (brutto, Betriebsausgabe)" value={d.bruttoGehalt} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.darlehenZinsen !== undefined && d.darlehenZinsen > 0 && (
        <BilanzRow label="− Darlehenszinsen Gesellschafter (abzugsfähig)" value={d.darlehenZinsen} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.privatDarlehenZinsen !== undefined && d.privatDarlehenZinsen > 0 && (
        <BilanzRow label="− Privat-Darlehenszinsen (abzugsfähig)" value={d.privatDarlehenZinsen} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.verlustVortragGenutzt !== undefined && d.verlustVortragGenutzt > 0 && (
        <BilanzRow label="− Verlustvortrag verrechnet" value={d.verlustVortragGenutzt} prefix="−" colorClass="text-emerald-600" indent />
      )}
      {d.steuerpflichtigerGewinn !== undefined && d.steuerpflichtigerGewinn > 0 && (
        <>
          <Divider />
          <BilanzRow label="= Steuerpflichtiger Gewinn (Bemessungsgrundlage)" value={d.steuerpflichtigerGewinn} prefix="=" bold colorClass="text-gray-700" indent />
        </>
      )}
      {d.verlustvortrag !== undefined && d.verlustvortrag > 0 && (
        <BilanzRow label="Verbleibender Verlustvortrag" value={d.verlustvortrag} colorClass="text-amber-600" indent />
      )}
      {d.vorabpauschalesteuer !== undefined && d.vorabpauschalesteuer > 0 && (
        <BilanzRow label="− Steuer auf Vorabpauschale" value={d.vorabpauschalesteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.gmbhSteuerKst !== undefined && d.gmbhSteuerKst > 0 && (
        <BilanzRow label="− Körperschaftsteuer inkl. Soli (KSt, 15,825 %)" value={d.gmbhSteuerKst} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.gmbhSteuerGewSt !== undefined && d.gmbhSteuerGewSt > 0 && (
        <BilanzRow label="− Gewerbesteuer (GewSt)" value={d.gmbhSteuerGewSt} prefix="−" colorClass="text-red-600" indent />
      )}

      {(d.firmenEtfVermoegen !== undefined && d.firmenDarlehensverbindlichkeit !== undefined) && (
        <>
          <SectionHeader label="Bereich 2 – Bilanz der GmbH (Jahresende)" />
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide pl-0 mb-0.5">Aktiva</p>
          <BilanzRow label="ETF-/Liquiditätsbestand Firma" value={d.firmenEtfVermoegen} prefix="+" colorClass="text-blue-700" bold indent />
          {d.investitionsKapitalGesamt > 0 && (
            <BilanzRow label="Investitionskapital (GmbH)" value={d.investitionsKapitalGesamt} prefix="+" colorClass="text-blue-700" bold indent />
          )}
          {(d.firmenDarlehensverbindlichkeit > 0 || d.investitionsKreditRestschuld > 0) && (
            <>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mt-2 mb-0.5">Passiva</p>
              {d.firmenDarlehensverbindlichkeit > 0 && (
                <BilanzRow label="Restdarlehen gegenüber Gesellschafter" value={d.firmenDarlehensverbindlichkeit} prefix="−" colorClass="text-gray-600" indent />
              )}
              {d.investitionsKreditRestschuld > 0 && (
                <BilanzRow label="Investitionskredite (Restschuld)" value={d.investitionsKreditRestschuld} prefix="−" colorClass="text-gray-600" indent />
              )}
            </>
          )}
          <Divider />
          <BilanzRow
            label="= Firmen-Nettovermögen"
            value={d.firmenNettovermoegen}
            prefix={d.firmenNettovermoegen >= 0 ? "+" : "−"}
            bold
            colorClass="text-blue-800"
          />
        </>
      )}
    </div>
  );
}

/** Structured annual summary for Ende years */
export function EndeBilanz({ e }: { e: JahresErgebnis }) {
  const d = e.details as Record<string, number>;
  return d.bereich === 1 ? <EndeBereich1Bilanz e={e} /> : <EndeBereich2Bilanz e={e} />;
}

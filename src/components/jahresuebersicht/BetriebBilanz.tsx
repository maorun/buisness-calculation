"use client";

import React from "react";
import { JahresErgebnis } from "@/lib/types";
import { BilanzRow, Divider, formatEuro, SectionHeader } from "./formatters";

/** Structured annual balance sheet (Jahresbilanz) for Betrieb years */
export function BetriebBilanz({ e }: { e: JahresErgebnis }) {
  const d = e.details as Record<string, number>;
  const gesamtSteuer = (d.gmbhSteuer ?? 0) + (d.vorabpauschalesteuer ?? 0) + (d.etfVerkaufssteuer ?? 0);
  const betriebskostenPosten = e.betriebskostenPosten ?? [];
  return (
    <div className="space-y-0.5 text-xs">
      {/* ── GuV ──────────────────────────────────────── */}
      <SectionHeader label="Gewinn- und Verlustrechnung" />
      {d.jaehrlicherCashZuschuss > 0 && (
        <BilanzRow
          label="Cash-Zufluss Gesellschafter (nicht GuV-wirksam)"
          value={d.jaehrlicherCashZuschuss}
          prefix="+"
          colorClass="text-blue-600"
          indent
        />
      )}
      {d.simulierterGewinn > 0 && (
        <BilanzRow
          label="Simulierter Betriebsgewinn"
          value={d.simulierterGewinn}
          prefix="+"
          colorClass="text-gray-700"
          indent
        />
      )}
      {d.etfVerkauf !== undefined && (
        <BilanzRow label="ETF-Verkauf (realisiert)" value={d.etfVerkauf} prefix="+" colorClass="text-gray-700" indent />
      )}
      <BilanzRow label="− Betriebsausgaben" value={d.betriebsausgabenGesamt} prefix="−" colorClass="text-gray-600" indent />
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
      {d.jaehrlicheZinsen > 0 && (
        <BilanzRow label="− Darlehenszinsen (laufend)" value={d.jaehrlicheZinsen} prefix="−" colorClass="text-gray-600" indent />
      )}
      {d.verlustVortragGenutzt !== undefined && d.verlustVortragGenutzt > 0 && (
        <BilanzRow label="− Verlustvortrag verrechnet" value={d.verlustVortragGenutzt} prefix="−" colorClass="text-emerald-600" indent />
      )}
      {d.steuerpflichtigerGewinn !== undefined && d.verlustVortragGenutzt > 0 && (
        <BilanzRow label="= Versteuerter Gewinn" value={d.steuerpflichtigerGewinn} bold colorClass="text-gray-800" indent />
      )}
      <BilanzRow
        label={`− Steuer auf Vorabpauschale (Basis: ${formatEuro(d.vorabpauschale ?? 0)})`}
        value={d.vorabpauschalesteuer}
        prefix="−"
        colorClass="text-red-600"
        indent
      />
      {d.gmbhSteuer > 0 && (
        <>
          <BilanzRow label="− Körperschaftsteuer inkl. Soli (KSt)" value={d.gmbhSteuerKst} prefix="−" colorClass="text-red-600" indent />
          <BilanzRow label="− Gewerbesteuer (GewSt)" value={d.gmbhSteuerGewSt} prefix="−" colorClass="text-red-600" indent />
        </>
      )}
      {d.etfVerkaufssteuer !== undefined && (
        <BilanzRow label="− Steuer auf ETF-Verkauf" value={d.etfVerkaufssteuer} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.deckungssaldoNachAusgabenUndSteuern !== undefined && (
        <>
          <Divider />
          <BilanzRow
            label="= Saldo nach Ausgaben & Steuern"
            value={d.deckungssaldoNachAusgabenUndSteuern}
            prefix={d.deckungssaldoNachAusgabenUndSteuern >= 0 ? "+" : "−"}
            bold
            colorClass="text-gray-800"
          />
        </>
      )}
      {d.cashReserveZugang > 0 && (
        <BilanzRow label="→ als Cash-Reserve in Aktiva" value={d.cashReserveZugang} prefix="+" colorClass="text-blue-700" indent />
      )}

      <SectionHeader label="Steuern (Finanzamt)" />
      {d.gmbhSteuerKst > 0 && (
        <BilanzRow label="− Körperschaftsteuer inkl. Soli (KSt)" value={d.gmbhSteuerKst} prefix="−" colorClass="text-red-600" indent />
      )}
      {d.gmbhSteuerGewSt > 0 && (
        <BilanzRow label="− Gewerbesteuer (GewSt)" value={d.gmbhSteuerGewSt} prefix="−" colorClass="text-red-600" indent />
      )}
      <BilanzRow label="− Gesamtsteuer (KSt + GewSt + Vorabpauschale + ETF-Verkauf)" value={gesamtSteuer} prefix="−" colorClass="text-red-600" indent />
      <Divider />
      <BilanzRow
        label="= Nettogewinn (Buchgewinn)"
        value={e.nettogewinn}
        prefix={e.nettogewinn >= 0 ? "+" : "−"}
        bold
        colorClass="text-green-700"
      />

      {/* ── Cashflow ─────────────────────────────────── */}
      <SectionHeader label="Cashflow (ETF-Verkauf zur Kostendeckung)" />
      {d.jaehrlicherCashZuschuss > 0 && (
        <BilanzRow label="Jährlicher Cash-Zufluss" value={d.jaehrlicherCashZuschuss} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.ausGewinnBeglicheneBetriebsausgaben > 0 && (
        <BilanzRow label="Mit simuliertem Gewinn beglichene Betriebsausgaben" value={d.ausGewinnBeglicheneBetriebsausgaben} colorClass="text-teal-700" indent />
      )}
      {d.ausCashZuschussBeglicheneBetriebsausgaben > 0 && (
        <BilanzRow label="Betriebsausgaben aus Cash-Zuschuss" value={d.ausCashZuschussBeglicheneBetriebsausgaben} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.ausCashReserveBeglicheneBetriebsausgaben > 0 && (
        <BilanzRow label="Betriebsausgaben aus Cash-Reserve" value={d.ausCashReserveBeglicheneBetriebsausgaben} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.ausZuzahlungenBeglicheneBetriebsausgaben > 0 && (
        <BilanzRow label="Betriebsausgaben aus Darlehenszuzahlungen" value={d.ausZuzahlungenBeglicheneBetriebsausgaben} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.ausCashReserveBeglicheneSonstigeAuszahlungen > 0 && (
        <BilanzRow label="Steuern/Zinsen aus Cash-Reserve" value={d.ausCashReserveBeglicheneSonstigeAuszahlungen} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.ausDarlehensZuzahlungenBeglicheneSonstigeAuszahlungen > 0 && (
        <BilanzRow label="Steuern/Zinsen aus Darlehenszuzahlungen" value={d.ausDarlehensZuzahlungenBeglicheneSonstigeAuszahlungen} prefix="+" colorClass="text-teal-700" indent />
      )}
      {d.freieDarlehensZuzahlungen > 0 && (
        <BilanzRow label="Freie Darlehenszuzahlungen in ETF investiert" value={d.freieDarlehensZuzahlungen} prefix="+" colorClass="text-blue-700" indent />
      )}
      {d.gewinnNachSteuernEtfZufluss > 0 && (
        <BilanzRow label="Gewinnüberschuss nach Steuern in ETF investiert" value={d.gewinnNachSteuernEtfZufluss} prefix="+" colorClass="text-blue-700" indent />
      )}
      {d.etfVerkauf !== undefined && (
        <BilanzRow label="ETF-Verkauf für ungedeckte Ausgaben + Steuern" value={d.etfVerkauf} prefix="−" colorClass="text-orange-600" bold indent />
      )}

      {/* ── Bilanz ───────────────────────────────────── */}
      <SectionHeader label="Bilanz (Jahresende)" />
      <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wide pl-0 mb-0.5">Aktiva</p>
      {d.startkapitalEtfWert !== undefined && (
        <BilanzRow label="ETF-Wert aus Startkapital" value={d.startkapitalEtfWert} prefix="+" colorClass="text-blue-700" indent />
      )}
      {d.darlehenEtfWert !== undefined && (
        <BilanzRow label="ETF-Wert aus Gesellschafterdarlehen" value={d.darlehenEtfWert} prefix="+" colorClass="text-blue-700" indent />
      )}
      {d.zuzahlungenEtfWert > 0 && (
        <BilanzRow label="ETF-Wert aus freien Darlehenszuzahlungen" value={d.zuzahlungenEtfWert} prefix="+" colorClass="text-blue-700" indent />
      )}
      <Divider />
      <BilanzRow label="Gesamter ETF-Wert" value={d.etfWert ?? d.firmenEtfVermoegen ?? 0} prefix="+" colorClass="text-blue-700" bold indent />
      {d.cashReserve > 0 && (
        <BilanzRow label="Cash-Reserve" value={d.cashReserve} prefix="+" colorClass="text-blue-700" bold indent />
      )}
      {d.investitionsKapitalGesamt > 0 && (
        <BilanzRow label="Investitionskapital (GmbH)" value={d.investitionsKapitalGesamt} prefix="+" colorClass="text-blue-700" bold indent />
      )}

      {(d.offenesDarlehen > 0 || d.haftungskapitalEingeflossen > 0 || d.investitionsKreditRestschuld > 0 || d.firmenDarlehensverbindlichkeit > 0) && (
        <>
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wide mt-2 mb-0.5">Passiva</p>
          {d.haftungskapitalEingeflossen > 0 && (
            <BilanzRow label="Eingeflossenes Haftungskapital (Startkapital + Cash-Zufluss)" value={d.haftungskapitalEingeflossen} prefix="+" colorClass="text-gray-700" indent />
          )}
          {(d.offenesDarlehen > 0 || d.firmenDarlehensverbindlichkeit > 0) && (
            <BilanzRow label="Offenes Darlehen (Verbindlichkeit)" value={d.offenesDarlehen > 0 ? d.offenesDarlehen : d.firmenDarlehensverbindlichkeit} prefix="−" colorClass="text-gray-600" indent />
          )}
          {d.investitionsKreditRestschuld > 0 && (
            <BilanzRow label="Investitionskredite (Restschuld)" value={d.investitionsKreditRestschuld} prefix="−" colorClass="text-gray-600" indent />
          )}
        </>
      )}
      <Divider />
      <BilanzRow
        label="= Nettovermögen (Eigenkapital)"
        value={d.nettovermoegen ?? d.firmenNettovermoegen ?? 0}
        prefix={(d.nettovermoegen ?? d.firmenNettovermoegen ?? 0) >= 0 ? "+" : "−"}
        bold
        colorClass="text-blue-800"
      />

      {/* ── Weitere Infos ─────────────────────────────── */}
      {(d.vorabpauschale > 0 || d.aufgelaufeneZinsen > 0 || d.theoretischerEtfErtrag > 0 || d.investitionsKumulierterGewinnVerlust !== 0 || d.investitionsKumulierterNettoCashflow !== 0 || (d.verlustvortrag !== undefined && d.verlustvortrag > 0)) && (
        <>
          <SectionHeader label="Weitere Infos" />
          {d.theoretischerEtfErtrag > 0 && (
            <BilanzRow label="ETF-Ertrag (theoretisch, Vorabpauschale-Basis)" value={d.theoretischerEtfErtrag} colorClass="text-gray-500" indent />
          )}
          {d.vorabpauschale > 0 && (
            <BilanzRow label="Vorabpauschale (Bemessungsgrundlage)" value={d.vorabpauschale} colorClass="text-gray-500" indent />
          )}
          {d.verlustvortrag !== undefined && d.verlustvortrag > 0 && (
            <BilanzRow label="Verbleibender Verlustvortrag" value={d.verlustvortrag} colorClass="text-amber-600" indent />
          )}
          {d.aufgelaufeneZinsen > 0 && (
            <BilanzRow label="Aufgelaufene Zinsen (endfällig, kumuliert)" value={d.aufgelaufeneZinsen} colorClass="text-amber-600" indent />
          )}
          {d.investitionsKumulierterGewinnVerlust !== 0 && d.investitionsKumulierterGewinnVerlust !== undefined && (
            <BilanzRow
              label="Kum. Investitions-Gewinn/Verlust"
              value={d.investitionsKumulierterGewinnVerlust}
              prefix={d.investitionsKumulierterGewinnVerlust >= 0 ? "+" : "−"}
              colorClass={d.investitionsKumulierterGewinnVerlust >= 0 ? "text-green-700" : "text-red-600"}
              indent
            />
          )}
          {d.investitionsKumulierterNettoCashflow !== 0 && d.investitionsKumulierterNettoCashflow !== undefined && (
            <BilanzRow
              label="Kum. Investitions-Netto-Cashflow (nach Zins & Tilgung)"
              value={d.investitionsKumulierterNettoCashflow}
              prefix={d.investitionsKumulierterNettoCashflow >= 0 ? "+" : "−"}
              colorClass={d.investitionsKumulierterNettoCashflow >= 0 ? "text-teal-700" : "text-red-600"}
              indent
            />
          )}
        </>
      )}
    </div>
  );
}

"use client";

import React from "react";
import { useCalculatorStore } from "@/store/calculatorStore";
import {
  berechneGesamtvergleichKpi,
  berechneGesamtvergleichZeitreihe,
} from "@/lib/calculations/gesamtvergleich";
import { berechneRealwert } from "@/lib/calculations/betrieb";
import { EingabeWarnungen } from "./EingabeWarnungen";
import { GesamtvergleichTopKpi } from "./ende/GesamtvergleichTopKpi";
import { EndeSetupSection } from "./ende/EndeSetupSection";
import { Bereich1Section } from "./ende/Bereich1Section";
import { Bereich2Section } from "./ende/Bereich2Section";
import { EndeBenefitsTransferSection } from "./ende/EndeBenefitsTransferSection";

export function EndeSection() {
  const {
    ende,
    setEnde,
    betrieb,
    getEndeErgebnisse,
    getBetriebsErgebnisse,
    getHoldingSzenarioVergleich,
  } = useCalculatorStore();

  const ergebnisse = getEndeErgebnisse();
  const betriebsErgebnisse = getBetriebsErgebnisse();
  const holdingVergleich = getHoldingSzenarioVergleich();

  const letzterBetriebsstand = betriebsErgebnisse.length > 0
    ? betriebsErgebnisse[betriebsErgebnisse.length - 1]
    : undefined;
  const offeneDarlehensschuld =
    letzterBetriebsstand?.details.offenesDarlehen ?? Math.max(0, betrieb.darlehen.betrag);
  const aufgelaufeneZinsen = letzterBetriebsstand?.details.aufgelaufeneZinsen ?? 0;
  const betriebDarlehenEndfaellig = betrieb.darlehen.endfaellig;
  const endeDarlehenEndfaellig = ende.darlehenEndfaellig ?? false;

  const bereich1Ergebnisse = ergebnisse.filter((e) => e.details.bereich === 1);
  const bereich2Ergebnisse = ergebnisse.filter((e) => e.details.bereich === 2);

  const gesamtvergleich = berechneGesamtvergleichKpi(
    betrieb,
    ende.laufzeitJahre,
    ergebnisse,
    betriebsErgebnisse
  );
  const realwerteAnzeigen = betrieb.realwerteAnzeigen ?? false;
  const inflationsrate = betrieb.inflationsrate ?? 2;

  const vergleichsZeitreihe = React.useMemo(() => {
    const nominal = berechneGesamtvergleichZeitreihe(betrieb, ende.laufzeitJahre, ergebnisse, betriebsErgebnisse);
    if (!realwerteAnzeigen || inflationsrate <= 0) {
      return nominal;
    }
    return nominal.map((punkt) => ({
      jahr: punkt.jahr,
      gmbh: berechneRealwert(punkt.gmbh, inflationsrate, punkt.jahr),
      privat: berechneRealwert(punkt.privat, inflationsrate, punkt.jahr),
    }));
  }, [betrieb, ende.laufzeitJahre, ergebnisse, betriebsErgebnisse, realwerteAnzeigen, inflationsrate]);

  const endeVergleichsZeitreihe = React.useMemo(
    () => vergleichsZeitreihe.slice(betriebsErgebnisse.length),
    [vergleichsZeitreihe, betriebsErgebnisse.length]
  );

  const angezeigteErgebnisse = React.useMemo(() => {
    if (!realwerteAnzeigen || inflationsrate <= 0) {
      return ergebnisse;
    }
    const offset = betriebsErgebnisse.length;
    return ergebnisse.map((e) => {
      const gesamtesJahr = offset + e.jahr;
      return {
        ...e,
        gesamtvermoegen: berechneRealwert(e.gesamtvermoegen, inflationsrate, gesamtesJahr),
        gewinn: berechneRealwert(e.gewinn, inflationsrate, gesamtesJahr),
        steuer: berechneRealwert(e.steuer, inflationsrate, gesamtesJahr),
        nettogewinn: berechneRealwert(e.nettogewinn, inflationsrate, gesamtesJahr),
      };
    });
  }, [ergebnisse, betriebsErgebnisse.length, realwerteAnzeigen, inflationsrate]);

  return (
    <div className="space-y-6 pb-28 md:pb-32">
      <EingabeWarnungen betrieb={betrieb} ende={ende} />
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Ende / Auszahlungsphase</h2>
        <p className="text-sm text-slate-600">
          Freies GF-Gehalt, Darlehensauszahlung, Ausschüttungen, GKV- & PV-Beitrag und Gesamtergebnis
        </p>
      </div>

      <GesamtvergleichTopKpi
        gesamtvergleich={gesamtvergleich}
        vergleichsZeitreihe={vergleichsZeitreihe}
        endeVergleichsZeitreihe={endeVergleichsZeitreihe}
        ergebnisse={angezeigteErgebnisse}
      />

      <EndeSetupSection
        ende={ende}
        setEnde={setEnde}
        endeDarlehenEndfaellig={endeDarlehenEndfaellig}
        holdingVergleich={holdingVergleich}
      />

      {betriebDarlehenEndfaellig && (
        <Bereich1Section
          ende={ende}
          setEnde={setEnde}
          offeneDarlehensschuld={offeneDarlehensschuld}
          aufgelaufeneZinsen={aufgelaufeneZinsen}
          bereich1Ergebnisse={bereich1Ergebnisse}
        />
      )}

      <Bereich2Section
        betrieb={betrieb}
        ende={ende}
        setEnde={setEnde}
        offeneDarlehensschuld={offeneDarlehensschuld}
        betriebDarlehenEndfaellig={betriebDarlehenEndfaellig}
        endeDarlehenEndfaellig={endeDarlehenEndfaellig}
        bereich2Ergebnisse={bereich2Ergebnisse}
      />

      <EndeBenefitsTransferSection
        betrieb={betrieb}
        ende={ende}
        setEnde={setEnde}
        betriebsErgebnisse={betriebsErgebnisse}
        ergebnisse={ergebnisse}
        gesamtvergleich={gesamtvergleich}
        betriebDarlehenEndfaellig={betriebDarlehenEndfaellig}
      />
    </div>
  );
}

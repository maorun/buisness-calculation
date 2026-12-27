"use client";

import React from "react";
import {
  DEFAULT_FIRMENHANDY_CONFIG,
  berechneBenefitsSteuerersparnis,
  berechneEssenszuschussJaehrlich,
  berechnePrivatVergleichErgebnis,
} from "@/lib/calculations/betrieb";
import {
  GesamtvergleichKpi,
  formatSignedEuro,
  formatSignedPercent,
} from "@/lib/calculations/gesamtvergleich";
import {
  erstelleFamilyFoundationPayload,
  erstelleFamilyFoundationUrl,
} from "@/lib/calculations/stiftungTransfer";
import { getSteuerjahrParameter } from "@/lib/parameters";
import { BetriebState, EndeState, JahresErgebnis } from "@/lib/types";

interface EndeBenefitsTransferSectionProps {
  betrieb: BetriebState;
  ende: EndeState;
  setEnde: (partial: Partial<EndeState>) => void;
  betriebsErgebnisse: JahresErgebnis[];
  ergebnisse: JahresErgebnis[];
  gesamtvergleich: GesamtvergleichKpi;
  betriebDarlehenEndfaellig: boolean;
}

export function EndeBenefitsTransferSection({
  betrieb,
  ende,
  setEnde,
  betriebsErgebnisse,
  ergebnisse,
  gesamtvergleich,
  betriebDarlehenEndfaellig,
}: EndeBenefitsTransferSectionProps) {
  const [stiftungCopyStatus, setStiftungCopyStatus] = React.useState<"idle" | "success" | "error">("idle");

  const handyConfig = betrieb.firmenhandy ?? DEFAULT_FIRMENHANDY_CONFIG;
  const handyAnschaffung = handyConfig.anschaffungskosten.toLocaleString("de-DE");
  const handyZyklus = handyConfig.ersatzzyklusJahre;
  const handyVerkaufsquote = (handyConfig.restwertQuote * 100).toLocaleString("de-DE");

  const endeBenefits = { ...betrieb.benefits, ...ende.benefitAktiv };
  const essenszuschussJaehrlich = berechneEssenszuschussJaehrlich(endeBenefits);
  const benefitsSteuerersparnis = berechneBenefitsSteuerersparnis(endeBenefits);

  const stiftungPayload = React.useMemo(
    () => erstelleFamilyFoundationPayload(betrieb, ende, gesamtvergleich, ergebnisse),
    [betrieb, ende, gesamtvergleich, ergebnisse]
  );
  const stiftungUrl = React.useMemo(
    () => erstelleFamilyFoundationUrl(stiftungPayload),
    [stiftungPayload]
  );
  const handleCopyStiftungPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(stiftungPayload, null, 2));
      setStiftungCopyStatus("success");
    } catch {
      setStiftungCopyStatus("error");
    }
  };

  const privatVergleich = React.useMemo(
    () => berechnePrivatVergleichErgebnis(betrieb),
    [betrieb]
  );
  const betriebLetztesJahrDetails = betriebsErgebnisse[betriebsErgebnisse.length - 1]?.details;
  const betriebNettovermoegenStart = Math.max(0, betrieb.startkapital);
  const betriebLetztesJahrNettovermoegen =
    betriebLetztesJahrDetails?.nettovermoegen ?? betriebNettovermoegenStart;
  const betriebKumulierterKonsumwert = betriebLetztesJahrDetails?.kumulierterKonsumwert ?? 0;
  const betriebGesamtwertMitKonsum =
    betriebLetztesJahrNettovermoegen + betriebKumulierterKonsumwert;
  const differenzVergleich = betriebGesamtwertMitKonsum - privatVergleich.gesamtwertMitKonsum;
  const overlayGewinner = differenzVergleich >= 0 ? "GmbH" : "Privat";
  const kennzahlProzent = privatVergleich.gesamtwertMitKonsum !== 0
    ? (differenzVergleich / privatVergleich.gesamtwertMitKonsum) * 100
    : null;
  const overlayProzent = kennzahlProzent === null
    ? "nicht berechenbar"
    : `${kennzahlProzent >= 0 ? "+" : "-"}${Math.abs(kennzahlProzent).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
  const overlayGesamtProzent = formatSignedPercent(gesamtvergleich.vorteilProzent);

  const toggleBenefitAktiv = (field: keyof NonNullable<typeof ende.benefitAktiv>, checked: boolean) => {
    setEnde({
      benefitAktiv: { ...ende.benefitAktiv, [field]: checked },
    });
  };

  return (
    <>
      {/* Benefits overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
        <h3 className="font-semibold text-gray-700 mb-2">Benefits & Firmenhandy</h3>
        <p className="text-xs text-slate-500 mb-4">
          Reduzieren auch in der Auszahlungsphase die Steuerlast – hier unabhängig vom Betrieb aktivieren/deaktivieren
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Tankgutschein */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-3 mb-1">
              <input
                type="checkbox"
                id="endeTankgutscheinAktiv"
                checked={ende.benefitAktiv?.tankgutscheinAktiv ?? true}
                onChange={(e) => toggleBenefitAktiv("tankgutscheinAktiv", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="endeTankgutscheinAktiv" className="text-sm font-medium text-gray-700">Tankgutschein aktiv</label>
            </div>
            <p className="text-xs text-slate-600 pl-7">{betrieb.benefits.tankgutschein} €/Monat</p>
          </div>

          {/* Essenszuschuss */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-3 mb-1">
              <input
                type="checkbox"
                id="endeEssenszuschussAktiv"
                checked={ende.benefitAktiv?.essenszuschussAktiv ?? true}
                onChange={(e) => toggleBenefitAktiv("essenszuschussAktiv", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="endeEssenszuschussAktiv" className="text-sm font-medium text-gray-700">Essenszuschuss aktiv</label>
            </div>
            <p className="text-xs text-slate-600 pl-7">
              {betrieb.benefits.essenszuschussProTag.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/Tag · {betrieb.benefits.essenszuschussTageProJahr} Tage/Jahr · {essenszuschussJaehrlich.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/Jahr
            </p>
          </div>

          {/* Strategieessen */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-3 mb-1">
              <input
                type="checkbox"
                id="endeStrategieessenAktiv"
                checked={ende.benefitAktiv?.strategieessenAktiv ?? true}
                onChange={(e) => toggleBenefitAktiv("strategieessenAktiv", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="endeStrategieessenAktiv" className="text-sm font-medium text-gray-700">Strategieessen aktiv</label>
            </div>
            <p className="text-xs text-slate-600 pl-7">{betrieb.benefits.strategieessen} €/Jahr</p>
          </div>

          {/* Firmenhandy */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-3 mb-1">
              <input
                type="checkbox"
                id="endeHandyAktiv"
                checked={ende.benefitAktiv?.firmenhandyAktiv ?? true}
                onChange={(e) => toggleBenefitAktiv("firmenhandyAktiv", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="endeHandyAktiv" className="text-sm font-medium text-gray-700">Firmenhandy aktiv</label>
            </div>
            <p className="text-xs text-slate-600 pl-7">{handyAnschaffung} € alle {handyZyklus} Jahre · {handyVerkaufsquote}% Verkaufserlös</p>
          </div>

          {/* Dienstwagen */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-3 mb-1">
              <input
                type="checkbox"
                id="endeDienstwagenAktiv"
                checked={ende.benefitAktiv?.dienstwagenAktiv ?? (betrieb.benefits.dienstwagen?.aktiv ?? false)}
                onChange={(e) => toggleBenefitAktiv("dienstwagenAktiv", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="endeDienstwagenAktiv" className="text-sm font-medium text-gray-700">Dienstwagen aktiv</label>
            </div>
            <p className="text-xs text-slate-600 pl-7">
              BLP {(betrieb.benefits.dienstwagen?.bruttolistenpreis ?? 50000).toLocaleString("de-DE")} € · {(betrieb.benefits.dienstwagen?.jaehrlicheGesamtkosten ?? 6000).toLocaleString("de-DE")} €/Jahr Kosten
            </p>
          </div>
        </div>
        <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
          <p className="text-xs text-green-700 font-medium">Jährliche Steuerersparnis durch Benefits</p>
          <p className="text-base font-bold text-green-800">
            {benefitsSteuerersparnis.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €
          </p>
        </div>
      </div>

      {/* Transfer to Familienstiftung */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 md:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-indigo-950">Übertragung an Familienstiftung</h3>
            <p className="text-xs text-indigo-800 mt-1">
              Übergibt das verbleibende GmbH-Nettovermögen ({stiftungPayload.initialCapital.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €)
              sowie ETF-Rendite ({stiftungPayload.etfReturnRate} %) und Inflation ({stiftungPayload.inflationRate} %) an{" "}
              <code className="rounded bg-indigo-100 px-1 py-0.5">maorun/family-foundation</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={stiftungUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              In Familienstiftung-Rechner öffnen ↗
            </a>
            <button
              type="button"
              onClick={handleCopyStiftungPayload}
              className="inline-flex items-center rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition-colors"
            >
              {stiftungCopyStatus === "success"
                ? "Stiftungsdaten kopiert"
                : stiftungCopyStatus === "error"
                  ? "Kopieren fehlgeschlagen"
                  : "Stiftungsdaten als JSON kopieren"}
            </button>
          </div>
        </div>
      </div>

      {/* Tax info */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-slate-700 mb-2">Steuerinfo Auszahlungsphase (Referenzjahr {getSteuerjahrParameter(betrieb.steuerjahr).jahr})</p>
        <div className="text-xs text-gray-600 space-y-1">
          {betriebDarlehenEndfaellig && <p><span className="font-medium">Bereich 1 – Zinsen:</span> Progressive Einkommensteuer auf Zinsen + Gehalt (kombiniert, § 32d Abs. 2 Nr. 1b EStG)</p>}
          {betriebDarlehenEndfaellig && <p><span className="font-medium">Bereich 1 – Gehalt:</span> Frei konfigurierbar; zusammen mit Netto-Zinsen und Teil-Tilgung wird das Zielnetto abgeglichen.</p>}
          {betriebDarlehenEndfaellig && <p><span className="font-medium">Bereich 2 – Darlehen:</span> Neues Gesellschafterdarlehen mit 3 % Zins; Tilgung wird flexibel nur bei Zielnetto-Lücke ausgezahlt.</p>}
          <p><span className="font-medium">GF-Gehalt Bereich 2:</span> progressive Einkommensteuer (14%–45%) + ggf. SolZ</p>
          <p><span className="font-medium">Gesetzliche Kranken- & Pflegeversicherung:</span> Beitrag aus Gehalt + sonstigen Einnahmen (z. B. Zinsen, Ausschüttung) inkl. Pflegeversicherung (~4,0%) und vollständig aus dem Netto zu zahlen</p>
          <p><span className="font-medium">Darlehen (Zinsen):</span> Progressive Einkommensteuer (Marginalsteuersatz), Tilgungsanteil steuerfrei (§ 32d Abs. 2 Nr. 1b EStG)</p>
          <p><span className="font-medium">Teileinkünfteverfahren:</span> 60% des Betrags × persönlicher Steuersatz</p>
          <p className="text-slate-500 mt-1">Das günstigere Verfahren wird automatisch gewählt. Abgeltungssteuer gilt nur für Gewinnausschüttungen.</p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs text-slate-600">Betriebsphase</p>
            <p className={`text-sm font-bold ${differenzVergleich >= 0 ? "text-green-800" : "text-orange-800"}`}>
              {Math.abs(differenzVergleich).toLocaleString("de-DE", { minimumFractionDigits: 2 })} € mehr in {overlayGewinner}
            </p>
            <p className="text-xs text-slate-700">{overlayProzent}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-600">Gesamtvergleich Betrieb + Ende</p>
            <p className={`text-sm font-bold ${gesamtvergleich.vorteil >= 0 ? "text-green-800" : "text-orange-800"}`}>
              {formatSignedEuro(gesamtvergleich.vorteil)} Vorteil vs. Privat
            </p>
            <p className="text-xs text-slate-700">{overlayGesamtProzent}</p>
          </div>
        </div>
      </div>
    </>
  );
}

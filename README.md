# GmbH-Kalkulator

Ein interaktiver Rechner für den **Vermögensaufbau via GmbH**. Das Tool hilft dabei, die finanziellen Aspekte einer Vermögensverwaltungs-GmbH in Deutschland zu planen und zu simulieren – von der Gründung über den laufenden Betrieb bis hin zur Auszahlungsphase.

> **Hinweis:** Alle Angaben ohne Gewähr. Dieses Tool ersetzt keine professionelle Steuerberatung.

---

## Features

- 📱 **PWA mit Offline-Unterstützung** (installierbar und mit Offline-Fallback-Seite)

### 📋 Gründung
- Erfassung aller **einmaligen Gründungskosten** (z. B. Notar, Handelsregistereintrag, Stammkapital)
- Automatische Berechnung der **Gesamtgründungskosten**
- Hinweis: Das Stammkapital (mind. 25.000 €) verbleibt als investierbares GmbH-Vermögen

### 📈 Betrieb
- Simulation des **ETF-Investments** über eine frei wählbare Laufzeit
- Konfiguration eines **Gesellschafter-Darlehens** (Betrag, Zinssatz, monatlicher Zuschuss, endfällig oder mit Tilgungsdatum)
- Verwaltung **laufender Betriebskosten** (monatlich oder jährlich) mit direkter Auswirkung auf den steuerpflichtigen Gewinn
- Simulierbarer **jährlicher Betriebsgewinn**: wird zuerst mit Betriebskosten verrechnet; Überschüsse werden nach Steuern als zusätzlicher ETF-Zufluss investiert
- **Zielnetto-Abgleich im Betrieb** für den Gesellschafter (Netto-Darlehenszinsen + Netto-GF-Gehalt)
- Konfigurierbares **GF-Gehalt im Betrieb** als zusätzliche Betriebskostenposition
- Steuerliche **Benefits**: Tankgutschein (max. 50 €/Monat, steuerfrei gem. § 8 Abs. 2 EStG), Essenszuschuss (bis zu 7,67 € pro Tag in 2026 bzw. 7,80 € ab 2027) und Strategieessen
- Automatische Berücksichtigung von **Firmenhandy-Kosten** als Betriebsausgabe
- Transparente Darstellung aller **Steuerparameter** (KSt 15 %, Solidaritätszuschlag, GewSt ca. 14 %, Abgeltungsteuer, Vorabpauschale, konfigurierbare Teilfreistellung nach § 20 InvStG für Aktien-, Misch-, Immobilien- und Renten-ETFs)
- **Jahresergebnisse**: Übersicht über Gesamtvermögen, Gewinn, Steuern und Nettogewinn pro Jahr inkl. **CSV-Export** (`;`-getrennt) und optionaler **Realwert-Darstellung** (Inflationsbereinigung)

### 🏁 Ende (Auszahlungsphase)
- Planung der **Auszahlungsphase** in zwei Bereichen:
  - **Bereich 1**: Abwicklungsjahr mit gestundeten Darlehenszinsen, optimiert auf ein Zielnettoeinkommen
  - **Bereich 2**: Reguläre Auszahljahre mit Geschäftsführergehalt und Gewinnausschüttung
- Konfiguration von **Geschäftsführergehalt**, **Gewinnausschüttung** und **Tilgungsrate**
- **Bereich 1** mit Schiebereglern für GF-Gehalt im Midijob-Korridor und **Teil-Tilgung**, damit Zielnetto gemeinsam mit den Darlehenszinsen getroffen werden kann
- Berechnung der persönlichen Steuerbelastung (Einkommensteuer, Solidaritätszuschlag, Abgeltungsteuer)
- Optionale **GmbH-Liquidation (§ 17 EStG)** als abschließendes Abwicklungsjahr inkl. Teileinkünfteverfahren und Rückzahlung des Stammkapitals
- **Jahresergebnisse** der Entnahmephase inkl. CSV-Export und Realwert-Darstellung
- **Übertragung an Familienstiftung**: Übergabe des verbleibenden GmbH-Nettovermögens sowie von Rendite-, Inflations- und Steuerjahr-Parametern an [`maorun/family-foundation`](https://family-foundation.vercel.app) per Link oder JSON-Export

### 📊 Szenarien & Sensitivität
- **Szenariovergleich**: Speichern eigener Varianten, Ein-Klick-Presets (Konservativ, Realistisch, Optimistisch) sowie **Baseline-Auswahl** mit exakten Euro- und Prozent-Deltas
- **Sensitivitätsmatrix**: Kompakte Auswertung des GmbH-Vorteils über variierte ETF-Renditen (±2 Pp.) und Betriebskosten (±20 %)

---

## Steuerparameter (Stand 2026/2027)

Die vollständige, im Rechner verwendete Dokumentation ist direkt über **Steuerannahmen** im Header abrufbar. Dort sind auch die jahresabhängigen Werte für 2024, 2025, 2026 und 2027 sowie Modellregeln und die Änderungspflege aufgeführt (Standardjahr: 2026).

| Parameter | Wert |
|---|---|
| Körperschaftsteuer (KSt) | 15,00 % |
| KSt + Solidaritätszuschlag | 15,825 % |
| Gewerbesteuer (GewSt) | ca. 14,00 % |
| Gesamtbelastung GmbH | ca. 29,825 % |
| Abgeltungsteuer | 25,00 % |
| Abgeltungsteuer + SolZ | 26,375 % |
| Basiszins 2026 (2027 vorläufig) | 3,20 % |
| Teilfreistellung ETF-Verkauf (GmbH) | 80 % |
| Teilfreistellung ETF (Privatperson) | 30 % |

### Jahresabhängige Werte (2026 und 2027)

| Parameter | 2026 | 2027 |
|---|---|---|
| Grundfreibetrag (§ 32a EStG) | 12.348 € | 12.348 € *(geltender Tarif; ESt-Reform 2027 noch offen)* |
| Soli-Freigrenze (ESt) | 20.350 € | 20.350 € |
| GKV-Beitragsbemessungsgrenze | 5.812,50 €/Monat (69.750 €/Jahr) | 6.375,00 €/Monat (76.500 €/Jahr) |
| GKV-Zusatzbeitrag (Durchschnitt) | 2,90 % | 2,90 % |
| Pflegeversicherung (Kinderlose) | 4,20 % | 4,50 % |
| Midijob-Untergrenze (Minijob-Grenze) | 603 €/Monat (7.236 €/Jahr) | 633 €/Monat (7.596 €/Jahr) |
| Basiszins (Vorabpauschale) | 3,20 % | 3,20 % *(vorläufig)* |
| Essenszuschuss (Sachbezug + 3,10 €) | 7,67 €/Tag | 7,80 €/Tag |
| E-Dienstwagen 0,25-%-Grenze (BLP) | 100.000 € | 100.000 € |

Die Simulation setzt für die Gewerbesteuer einen kommunalen Durchschnitt von 14 % an und berücksichtigt keine Kirchensteuer. Die Vorabpauschale wird mit 70 % des Basiszinses berechnet. Freibeträge (insbesondere Grundfreibetrag und Sparer-Pauschbetrag) sowie Basiszins und Soli-Freigrenze werden je Steuerjahr in `src/lib/parameters.ts` gepflegt; die übrigen Steuersätze und Modellkonstanten stehen in `src/lib/calculations/steuer.ts`.

---

## Steueroptimierung, 0-€-Steuer-Strategien & Minimaler Geldeinsatz

- **Steuer-Optimierer, Multi-Hebel-Suche & Rezept-Wizard (`src/lib/calculations/optimierer.ts`, `SteuerOptimiererPanel.tsx`)**: Analysiert die aktuelle Konfiguration inkl. Multi-Hebel-0-€-Steuer-Roadmap, 200-%-Hebesatz-Arbitrage, Sensitivitäts-Hebeln, Kapital-vs.-Zeit-Kurve (5–30 Jahre), kritischem Schwellenkapital und berechnet den minimal notwendigen privaten Geldeinsatz (inkl. monatlichem Netto-Ziel und Eigenkapital-/Darlehens-Split) mit Ein-Klick-Übernahme, Druckansicht und JSON-Export.
- **Direktaktien (§ 8b KStG), ETF-Stresstests & Verlustnutzung**: Unterstützung von Direktaktien in der GmbH nach § 8b Abs. 2 KStG (95 % steuerfrei, 0 € Vorabpauschale) inkl. § 8b Abs. 4 KStG Streubesitzdividenden-Prüfung, Tax-Loss-Harvesting, FIFO- vs. steueroptimalem Entnahmevergleich, § 10d EStG Verlustrücktrag/Mindestbesteuerung sowie deterministischen Crash- und Stagnations-Stresstests (`erstelleStressTestSzenarien`).
- **Rechtsform, Kosten, Benefits & Freibeträge**: UG (haftungsbeschränkt) inkl. Musterprotokoll-Gründungskosten und § 5a GmbHG-Rücklage, IHK-Befreiung, § 267a HGB Mikro-GmbH-Gebührenskalierung, `Minimal-Kosten-Audit`, § 6a EStG Pensionszusage, gestapelte steuerfreie Benefits (§ 3 Nr. 33, 34, 39 EStG) mit Effizienzranking, Familien-Freibetrags-Shifting, Zusammenveranlagung und NV-Bescheinigung.
- **Auszahlungs-, Liquidations-, Holding- & Transfer-Strategien**: Steuerfreie Rückzahlung über das steuerliche Einlagekonto (§ 27 KStG), Entnahme-Leiter im Grundfreibetrag, automatische § 32d EStG Günstigerprüfung, freiwillige GKV-Berechnung auf Dividenden, Sabbatical-0-€-Entnahme, mehrjähriger § 17 EStG Vor-Liquidations-Solver, Holding-Darlehens-Recycling-Kaskade, § 13a/13b ErbStG Verwaltungsvermögen-Check sowie § 34a / § 23 EStG Benchmarks.

---

## Datenspeicherung, Migration & Bedienung

- **Lokale Speicherung (`localStorage`)**: Alle Eingaben und gespeicherten Szenarien verbleiben ausschließlich im Browser unter dem Storage-Key `gmbh-kalkulator` (aktuelles Schema: `version: 8` in `src/store/calculatorStore.ts`). Es gibt keine Benutzerkonten, keine Cloud-Speicherung und kein Tracking.
- **Zustands-Migration**: Beim Laden älterer gespeicherter Zustände ergänzt die `migrate`-Funktion im Store fehlende Felder automatisch mit sicheren Standardwerten, sodass bestehende Szenarien über App-Updates hinweg erhalten bleiben.
- **JSON-Backup**: Über **JSON exportieren** und **JSON importieren** (sowie **Parameter kopieren** / **Parameter laden**) lassen sich alle Parameter und Szenarien jederzeit als Datei sichern und wiederherstellen.
- **Erscheinungsbild & Druckansicht**: Über den Theme-Umschalter im Header lässt sich zwischen Hell- und Dunkelmodus wechseln (gespeichert unter `gmbh-kalkulator-theme`). Eine integrierte `@media print`-Ansicht blendet Navigations- und Aktionsschaltflächen beim Drucken aus.


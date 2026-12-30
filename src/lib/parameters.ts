export type Steuerjahr = 2024 | 2025 | 2026 | 2027;

export interface SteuerjahrParameter {
  jahr: Steuerjahr;
  bezeichnung: string;
  grundfreibetrag: number;
  zone1Max: number;
  zone2Max: number;
  spitzensteuerStart: number;
  zone1A: number;
  zone1B: number;
  zone2A: number;
  zone2B: number;
  zone2C: number;
  offset42: number;
  offset45: number;
  soliFreigrenzeEinkommensteuer: number;
  soliMilderungFaktor: number;
  gkvBemessungMonatMax: number;
  gkvBemessungJahrMax: number;
  gkvZusatzbeitrag: number;
  pvBeitragssatz: number;
  gkvBeitragssatz: number;
  midijobMonatMin: number;
  midijobJahrMin: number;
  midijobJahrMax: number;
  basiszins: number;
  essenszuschussMaxProTag: number;
}

export const STEUERJAHR_PARAMETER: Record<Steuerjahr, SteuerjahrParameter> = {
  2024: {
    jahr: 2024,
    bezeichnung: "Steuer- & Sozialwerte 2024",
    grundfreibetrag: 11784,
    zone1Max: 17005,
    zone2Max: 66760,
    spitzensteuerStart: 277825,
    zone1A: 995.21,
    zone1B: 1400,
    zone2A: 208.85,
    zone2B: 2397,
    zone2C: 1025.38,
    offset42: 10602.13,
    offset45: 18936.88,
    soliFreigrenzeEinkommensteuer: 18130,
    soliMilderungFaktor: 0.119,
    gkvBemessungMonatMax: 5175.0,
    gkvBemessungJahrMax: 62100.0,
    gkvZusatzbeitrag: 0.017,
    pvBeitragssatz: 0.040, // Pflegeversicherung für Kinderlose ab 2024
    gkvBeitragssatz: 0.146 + 0.017 + 0.040, // 20.3% (GKV + PV)
    midijobMonatMin: 538,
    midijobJahrMin: 538 * 12, // 6456
    midijobJahrMax: 24000,
    basiszins: 0.0229,
    essenszuschussMaxProTag: 7.23,
  },
  2025: {
    jahr: 2025,
    bezeichnung: "Steuer- & Sozialwerte 2025",
    grundfreibetrag: 12096,
    zone1Max: 17443,
    zone2Max: 68430,
    spitzensteuerStart: 277825,
    zone1A: 988.29,
    zone1B: 1400,
    zone2A: 206.43,
    zone2B: 2397,
    zone2C: 1076.66,
    offset42: 11102.16,
    offset45: 19436.91,
    soliFreigrenzeEinkommensteuer: 19228,
    soliMilderungFaktor: 0.119,
    gkvBemessungMonatMax: 5512.5,
    gkvBemessungJahrMax: 5512.5 * 12, // 66150
    gkvZusatzbeitrag: 0.025,
    pvBeitragssatz: 0.040, // Pflegeversicherung für Kinderlose
    gkvBeitragssatz: 0.146 + 0.025 + 0.040, // 21.1% (GKV + PV)
    midijobMonatMin: 556,
    midijobJahrMin: 556 * 12, // 6672
    midijobJahrMax: 24000,
    basiszins: 0.0253,
    essenszuschussMaxProTag: 7.50,
  },
  2026: {
    jahr: 2026,
    bezeichnung: "Steuer- & Sozialwerte 2026",
    grundfreibetrag: 12348,
    zone1Max: 17799,
    zone2Max: 69878,
    spitzensteuerStart: 277825,
    zone1A: 914.51,
    zone1B: 1400,
    zone2A: 173.1,
    zone2B: 2397,
    zone2C: 1034.87,
    offset42: 11135.63,
    offset45: 19470.38,
    soliFreigrenzeEinkommensteuer: 20350,
    soliMilderungFaktor: 0.119,
    gkvBemessungMonatMax: 5812.5,
    gkvBemessungJahrMax: 5812.5 * 12, // 69750
    gkvZusatzbeitrag: 0.029,
    pvBeitragssatz: 0.042, // Pflegeversicherung für Kinderlose (3,6 % + 0,6 % Zuschlag)
    gkvBeitragssatz: 0.146 + 0.029 + 0.042, // 21.7% (GKV + PV)
    midijobMonatMin: 603,
    midijobJahrMin: 603 * 12, // 7236
    midijobJahrMax: 24000,
    basiszins: 0.032, // BMF-Schreiben vom 13.01.2026
    essenszuschussMaxProTag: 7.67, // Sachbezugswert 4,57 € + 3,10 € Zuschuss
  },
  2027: {
    jahr: 2027,
    bezeichnung: "Steuer- & Sozialwerte 2027",
    // Geltender § 32a EStG (ESt-Reformgesetz 2027 mit GFB 12.564 € Stand Ende 2026 noch im Gesetzgebungsverfahren)
    grundfreibetrag: 12348,
    zone1Max: 17799,
    zone2Max: 69878,
    spitzensteuerStart: 277825,
    zone1A: 914.51,
    zone1B: 1400,
    zone2A: 173.1,
    zone2B: 2397,
    zone2C: 1034.87,
    offset42: 11135.63,
    offset45: 19470.38,
    soliFreigrenzeEinkommensteuer: 20350,
    soliMilderungFaktor: 0.119,
    gkvBemessungMonatMax: 6375.0,
    gkvBemessungJahrMax: 6375.0 * 12, // 76500
    gkvZusatzbeitrag: 0.029, // BMG-Festlegung 2027: 2,9 %
    pvBeitragssatz: 0.045, // Pflegeversicherung für Kinderlose ab 2027 (3,6 % + 0,9 % Zuschlag)
    gkvBeitragssatz: 0.146 + 0.029 + 0.045, // 22.0% (GKV + PV)
    midijobMonatMin: 633,
    midijobJahrMin: 633 * 12, // 7596
    midijobJahrMax: 24000,
    basiszins: 0.032, // Vorläufiger Wert auf Basis 2026 (BMF-Bekanntgabe für 2027 erfolgt Anfang Januar)
    essenszuschussMaxProTag: 7.80, // Sachbezugswert 4,70 € + 3,10 € Zuschuss
  },
};

export const DEFAULT_STEUERJAHR: Steuerjahr = 2026;

export function berechnePvBeitragssatz(anzahlKinder: number = 0, jahr: Steuerjahr = DEFAULT_STEUERJAHR): number {
  const kinder = Math.max(0, Math.floor(anzahlKinder));
  if (jahr >= 2026) {
    // Allgemeiner PV-Beitragssatz 3,6 %; Kinderlosenzuschlag 0,6 % (2026) bzw. 0,9 % (ab 2027)
    switch (kinder) {
      case 0:
        return jahr >= 2027 ? 0.045 : 0.042;
      case 1:
        return 0.036;
      case 2:
        return 0.0335;
      case 3:
        return 0.031;
      case 4:
        return 0.0285;
      default:
        return 0.026;
    }
  }
  switch (kinder) {
    case 0:
      return 0.040;
    case 1:
      return 0.034;
    case 2:
      return 0.0315;
    case 3:
      return 0.029;
    case 4:
      return 0.0265;
    default:
      return 0.024;
  }
}

export function getSteuerjahrParameter(jahr?: Steuerjahr, anzahlKinder?: number): SteuerjahrParameter {
  const resolvedYear = jahr ? selectedYear(jahr) : DEFAULT_STEUERJAHR;
  const selected = STEUERJAHR_PARAMETER[resolvedYear];
  const pvBeitragssatz = berechnePvBeitragssatz(anzahlKinder, resolvedYear);
  const gkvBeitragssatz = 0.146 + selected.gkvZusatzbeitrag + pvBeitragssatz;
  return {
    ...selected,
    pvBeitragssatz,
    gkvBeitragssatz,
  };
}

export const STEUERJAHRE: Steuerjahr[] = Object.keys(STEUERJAHR_PARAMETER)
  .map((key) => Number(key) as Steuerjahr)
  .sort((a, b) => a - b);

function selectedYear(jahr: Steuerjahr): Steuerjahr {
  if (jahr in STEUERJAHR_PARAMETER) return jahr;
  return DEFAULT_STEUERJAHR;
}

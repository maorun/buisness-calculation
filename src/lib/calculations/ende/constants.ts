import { getSteuerjahrParameter, DEFAULT_STEUERJAHR } from "../../parameters";

export const DEFAULT_ZIELNETTO_BEREICH1 = 17000;
export const DEFAULT_ZIELNETTO_BEREICH2 = 17000;

const defaultParams = getSteuerjahrParameter(DEFAULT_STEUERJAHR);
export const MIDIJOB_MONAT_MIN = defaultParams.midijobMonatMin;
export const MIDIJOB_JAHR_MIN = defaultParams.midijobJahrMin;
export const MIDIJOB_JAHR_MAX = defaultParams.midijobJahrMax;
export const REINVESTIERTES_DARLEHEN_ZINSSATZ = 3;
export const GKV_BEITRAGSSATZ = defaultParams.gkvBeitragssatz;
export const GKV_BEMESSUNG_MONAT_MAX = defaultParams.gkvBemessungMonatMax;
export const GKV_BEMESSUNG_JAHR_MAX = defaultParams.gkvBemessungJahrMax;
export const KAPITALERTRAGSTEUER_MIT_SOLI_RATE = 0.25 * (1 + 0.055);

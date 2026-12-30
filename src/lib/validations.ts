import {
  BetriebState,
  CalculatorScenario,
  CalculatorState,
  EndeState,
} from "./types";

export function ermittleEingabeWarnungen(
  betrieb: BetriebState,
  ende: EndeState,
): string[] {
  const warnungen: string[] = [];
  const startkapital = Number(betrieb.startkapital);
  const darlehensbetrag = Number(betrieb.darlehen?.betrag);
  const laufzeit = Number(betrieb.laufzeitJahre);
  const darlehenszins = Number(betrieb.darlehen?.zinssatz);
  const etfRendite = Number(betrieb.etfRendite);
  const gehalt = Number(betrieb.geschaeftsfuehrergehalt ?? 0);
  const tilgung = Number(ende.tilgungsrate);

  if (!Number.isFinite(startkapital) || startkapital <= 0) {
    warnungen.push("Startkapital fehlt oder ist 0 €. Ohne Startkapital kann die GmbH kein Anfangsvermögen investieren.");
  }
  if (!Number.isFinite(laufzeit) || laufzeit < 1 || laufzeit > 50) {
    warnungen.push("Die Laufzeit sollte zwischen 1 und 50 Jahren liegen.");
  } else if (laufzeit < 5) {
    warnungen.push("Eine Laufzeit von weniger als 5 Jahren ist für einen langfristigen Vermögensaufbau ungewöhnlich.");
  }
  if (!Number.isFinite(etfRendite) || etfRendite < 0 || etfRendite > 20) {
    warnungen.push("Die ETF-Rendite liegt außerhalb einer plausiblen Bandbreite von 0 bis 20 % p.a.");
  }
  if (!Number.isFinite(darlehenszins) || darlehenszins < 0 || darlehenszins > 15) {
    warnungen.push("Der Darlehenszinssatz liegt außerhalb einer plausiblen Bandbreite von 0 bis 15 % p.a.");
  }
  if (Number.isFinite(darlehensbetrag) && darlehensbetrag > 0) {
    if (!Number.isFinite(startkapital) || startkapital <= 0) {
      warnungen.push("Ein Darlehen ohne eigenes Startkapital sollte wirtschaftlich besonders begründet werden. Bitte prüfen Sie die Geschäftslogik und Finanzierung.");
    } else if (darlehensbetrag > startkapital * 5) {
      warnungen.push("Der Darlehensbetrag ist mehr als fünfmal so hoch wie das Startkapital. Bitte prüfen Sie die Geschäftslogik und Finanzierung.");
    }
  }
  if (gehalt > 0 && gehalt < 12000) {
    warnungen.push("Das jährliche GF-Gehalt liegt unter 12.000 € und ist für eine reguläre Geschäftsführertätigkeit ungewöhnlich.");
  } else if (gehalt > 300000) {
    warnungen.push("Das jährliche GF-Gehalt über 300.000 € liegt außerhalb einer üblichen Bandbreite.");
  }
  if (tilgung > 0 && tilgung > Math.max(0, darlehensbetrag)) {
    warnungen.push("Die jährliche Tilgung ist höher als der Darlehensbetrag. Bitte prüfen Sie die Tilgungsrate.");
  }
  if (Number(ende.gewinnausschuettung) > 250000) {
    warnungen.push("Die jährliche Gewinnausschüttung über 250.000 € ist ungewöhnlich hoch und sollte geprüft werden.");
  }
  if (Number(ende.zielnettoBereich1) > 250000 || Number(ende.zielnettoBereich2) > 250000) {
    warnungen.push("Das Zielnetto über 250.000 € pro Jahr ist ungewöhnlich hoch. Bitte prüfen Sie den eingegebenen Wert.");
  }
  if (
    ende.ausschuettungVerfahren === "abgeltung" &&
    (ende.persoenlicherSteuersatz ?? 42) < 25 &&
    Number(ende.gewinnausschuettung) > 0
  ) {
    warnungen.push(
      "Steuer-Leck: Bei einem persönlichen Steuersatz unter 25 % ist das Teileinkünfteverfahren (§ 3 Nr. 40 EStG) in der Regel günstiger als die pauschale Abgeltungsteuer."
    );
  }
  if (betrieb.sparerpauschbetrag === 0) {
    warnungen.push(
      "Steuer-Leck: Der Sparerpauschbetrag steht auf 0 €. Prüfen Sie, ob der Freibetrag (§ 20 Abs. 9 EStG: 1.000 € bzw. 2.000 €) genutzt werden kann."
    );
  }

  return warnungen;
}

export type ImportPayload = Partial<CalculatorState> & {
  scenarios?: CalculatorScenario[];
};

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function checkOptionalNumbers(
  obj: Record<string, unknown>,
  fields: string[],
  context: string
): string | null {
  for (const field of fields) {
    const val = obj[field];
    if (val !== undefined && !isFiniteNumber(val)) {
      return `Ungültiger Zahlenwert für "${context}.${field}".`;
    }
  }
  return null;
}

function validateKostenArray(value: unknown, context: string): string | null {
  if (!Array.isArray(value)) {
    return `"${context}.kosten" muss ein Array sein.`;
  }
  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    if (!isPlainObject(item)) {
      return `Kostenposition ${context}.kosten[${i}] muss ein Objekt sein.`;
    }
    if (typeof item.id !== "string" || typeof item.bezeichnung !== "string" || !isFiniteNumber(item.betrag)) {
      return `Kostenposition ${context}.kosten[${i}] benötigt gültige Felder (id, bezeichnung, betrag).`;
    }
  }
  return null;
}

function validateCalculatorSections(obj: Record<string, unknown>): string | null {
  if (obj.gruendung !== undefined) {
    if (!isPlainObject(obj.gruendung)) {
      return '"gruendung" muss ein Objekt sein.';
    }
    if (obj.gruendung.kosten !== undefined) {
      const err = validateKostenArray(obj.gruendung.kosten, "gruendung");
      if (err) return err;
    }
  }

  if (obj.betrieb !== undefined) {
    if (!isPlainObject(obj.betrieb)) {
      return '"betrieb" muss ein Objekt sein.';
    }
    const b = obj.betrieb;
    const numErr = checkOptionalNumbers(
      b,
      [
        "startkapital",
        "jaehrlicherCashZuschuss",
        "etfRendite",
        "laufzeitJahre",
        "simulierterGewinn",
        "zielnettoGesellschafter",
        "geschaeftsfuehrergehalt",
        "inflationsrate",
        "kapitalertragsteuerSatz",
        "sparerpauschbetrag",
        "koerperschaftsteuerSatz",
        "solidaritaetszuschlagSatz",
        "gewerbesteuerSatz",
        "investitionsabzugsbetrag",
        "investitionsabzugsbetragJahr",
        "anzahlKinder",
        "persoenlicherGrenzsteuersatz",
      ],
      "betrieb"
    );
    if (numErr) return numErr;

    if (b.laufzeitJahre !== undefined && (Number(b.laufzeitJahre) < 1 || Number(b.laufzeitJahre) > 100)) {
      return '"betrieb.laufzeitJahre" muss zwischen 1 und 100 liegen.';
    }
    if (b.startkapital !== undefined && Number(b.startkapital) < 0) {
      return '"betrieb.startkapital" darf nicht negativ sein.';
    }
    if (b.realwerteAnzeigen !== undefined && typeof b.realwerteAnzeigen !== "boolean") {
      return '"betrieb.realwerteAnzeigen" muss ein Boolean sein.';
    }
    if (b.kosten !== undefined) {
      const err = validateKostenArray(b.kosten, "betrieb");
      if (err) return err;
    }
    if (b.darlehen !== undefined) {
      if (!isPlainObject(b.darlehen)) return '"betrieb.darlehen" muss ein Objekt sein.';
      const dErr = checkOptionalNumbers(b.darlehen, ["betrag", "zinssatz", "monatlicherZuschuss"], "betrieb.darlehen");
      if (dErr) return dErr;
      if (b.darlehen.endfaellig !== undefined && typeof b.darlehen.endfaellig !== "boolean") {
        return '"betrieb.darlehen.endfaellig" muss ein Boolean sein.';
      }
    }
    if (b.benefits !== undefined) {
      if (!isPlainObject(b.benefits)) return '"betrieb.benefits" muss ein Objekt sein.';
      const benErr = checkOptionalNumbers(
        b.benefits,
        [
          "tankgutschein",
          "strategieessen",
          "essenszuschussProTag",
          "essenszuschussTageProJahr",
          "bavBeitragJaehrlich",
          "internetPauschaleMonatlich",
          "vermoegenswirksameLeistungenMonatlich",
        ],
        "betrieb.benefits"
      );
      if (benErr) return benErr;
    }
    if (b.firmenhandy !== undefined && !isPlainObject(b.firmenhandy)) {
      return '"betrieb.firmenhandy" muss ein Objekt sein.';
    }
    if (b.stillerGesellschafter !== undefined && !isPlainObject(b.stillerGesellschafter)) {
      return '"betrieb.stillerGesellschafter" muss ein Objekt sein.';
    }
    if (b.holding !== undefined && !isPlainObject(b.holding)) {
      return '"betrieb.holding" muss ein Objekt sein.';
    }
    if (b.investitionen !== undefined) {
      if (!Array.isArray(b.investitionen)) return '"betrieb.investitionen" muss ein Array sein.';
      for (let i = 0; i < b.investitionen.length; i++) {
        const inv = b.investitionen[i];
        if (!isPlainObject(inv)) return `"betrieb.investitionen[${i}]" muss ein Objekt sein.`;
        const invErr = checkOptionalNumbers(
          inv,
          ["kapital", "gewinnVerlustProJahr", "wertsteigerung", "kredit", "zinssatz", "tilgungsrateJaehrlich"],
          `betrieb.investitionen[${i}]`
        );
        if (invErr) return invErr;
      }
    }
  }

  if (obj.ende !== undefined) {
    if (!isPlainObject(obj.ende)) {
      return '"ende" muss ein Objekt sein.';
    }
    const e = obj.ende;
    const numErr = checkOptionalNumbers(
      e,
      [
        "geschaeftsfuehrergehalt",
        "simulierterGewinn",
        "persoenlicherSteuersatz",
        "stammkapitalErhoehungEtf",
        "gehaltBereich1",
        "teiltilgungBereich1",
        "gewinnausschuettung",
        "tilgungsrate",
        "laufzeitJahre",
        "zielnettoBereich1",
        "zielnettoBereich2",
        "privatDarlehenBetrag",
        "privatDarlehenZinssatz",
      ],
      "ende"
    );
    if (numErr) return numErr;

    if (e.laufzeitJahre !== undefined && (Number(e.laufzeitJahre) < 1 || Number(e.laufzeitJahre) > 100)) {
      return '"ende.laufzeitJahre" muss zwischen 1 und 100 liegen.';
    }
    if (e.darlehenEndfaellig !== undefined && typeof e.darlehenEndfaellig !== "boolean") {
      return '"ende.darlehenEndfaellig" muss ein Boolean sein.';
    }
    if (e.kirchensteuerSatz !== undefined && e.kirchensteuerSatz !== 0 && e.kirchensteuerSatz !== 8 && e.kirchensteuerSatz !== 9) {
      return '"ende.kirchensteuerSatz" muss 0, 8 oder 9 sein.';
    }
    if (
      e.ausschuettungVerfahren !== undefined &&
      e.ausschuettungVerfahren !== "auto" &&
      e.ausschuettungVerfahren !== "abgeltung" &&
      e.ausschuettungVerfahren !== "teileinkuenfte"
    ) {
      return '"ende.ausschuettungVerfahren" ist ungültig.';
    }
    if (e.holding !== undefined && !isPlainObject(e.holding)) {
      return '"ende.holding" muss ein Objekt sein.';
    }
  }

  return null;
}

export function validiereImportPayload(input: unknown): ValidationResult<ImportPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, error: "Import-JSON muss ein Objekt sein." };
  }

  const hasKnownSection =
    input.gruendung !== undefined ||
    input.betrieb !== undefined ||
    input.ende !== undefined ||
    input.scenarios !== undefined;

  if (!hasKnownSection) {
    return {
      ok: false,
      error: "Import-JSON enthält keine gültigen Bereiche (gruendung, betrieb, ende, scenarios).",
    };
  }

  const sectionErr = validateCalculatorSections(input);
  if (sectionErr) {
    return { ok: false, error: sectionErr };
  }

  if (input.scenarios !== undefined) {
    if (!Array.isArray(input.scenarios)) {
      return { ok: false, error: '"scenarios" muss ein Array sein.' };
    }
    for (let i = 0; i < input.scenarios.length; i++) {
      const scenario = input.scenarios[i];
      if (!isPlainObject(scenario)) {
        return { ok: false, error: `Szenario scenarios[${i}] muss ein Objekt sein.` };
      }
      if (typeof scenario.id !== "string" || typeof scenario.name !== "string") {
        return { ok: false, error: `Szenario scenarios[${i}] benötigt gültige Felder (id, name).` };
      }
      if (!isPlainObject(scenario.state)) {
        return { ok: false, error: `Szenario scenarios[${i}].state muss ein Objekt sein.` };
      }
      const scenarioErr = validateCalculatorSections(scenario.state);
      if (scenarioErr) {
        return { ok: false, error: `Szenario scenarios[${i}]: ${scenarioErr}` };
      }
    }
  }

  return { ok: true, data: input as ImportPayload };
}

export function pruefeSteuerRisikoHinweise(state: CalculatorState): string[] {
  const hinweise: string[] = [];

  if (state.betrieb.darlehen.zinssatz > 8) {
    hinweise.push(
      "Achtung (§ 8 Abs. 3 KStG vGA-Risiko): Ein Darlehenszinssatz über 8 % kann als verdeckte Gewinnausschüttung gewertet werden."
    );
  }

  if (
    state.betrieb.etfFondsTyp === "direktaktien" &&
    (state.betrieb.direktaktienDividendenAnteil ?? 0) > 0 &&
    (state.betrieb.direktaktienBeteiligungProzent ?? 0.01) < 10
  ) {
    hinweise.push(
      "Hinweis (§ 8b Abs. 4 KStG): Streubesitzdividenden (< 10 % Beteiligung) sind in der GmbH voll steuerpflichtig; für 0-€-Steuer-Strategien sind thesaurierende/dividendenarme Wachstumstitel vorteilhafter."
    );
  }

  const gesamtKosten = state.betrieb.kosten.reduce(
    (s, k) => s + (k.periode === "monatlich" ? k.betrag * 12 : k.betrag),
    0
  );
  if (
    (state.betrieb.simulierterGewinn ?? 0) === 0 &&
    state.betrieb.startkapital === 0 &&
    state.betrieb.darlehen.betrag === 0 &&
    gesamtKosten > 0
  ) {
    hinweise.push(
      "Hinweis (Liebhaberei / § 42 AO): Dauerhafte Verluste ohne Ertragsbasis können steuerlich als Liebhaberei eingestuft werden."
    );
  }

  return hinweise;
}


import { Steuerjahr } from "../../parameters";
import {
  BenefitConfig,
  EndeState,
  FirmenhandyConfig,
  InvestitionsPosition,
  JahresErgebnis,
  KostenPosition,
} from "../../types";
import {
  EtfLot,
  TEILFREISTELLUNG_AKTIEN_GMBH,
  berechneBenefitsKosten,
  berechneBetriebskosten,
  berechneBetriebskostenPosten,
  berechneDarlehensZinsenSteuer,
  berechneEinkommensteuer,
  berechneEssenszuschussJaehrlich,
  berechneGesetzlicheKrankenversicherungBeitrag,
  berechneHandyNettoKostenProJahr,
  berechneKonsumNutzenwertProJahr,
  berechneNettoGehalt,
  berechneSoli,
  berechneVorabpauschale,
  berechneVorabpauschalesteuer,
  fuegeEtfLotHinzu,
  sumEtfWert,
  wachseEtfLots,
} from "../betrieb";
import {
  berechneEinkommensteuerMitSplitting,
  berechneKirchensteuer,
  berechneSoliMitSplitting,
  getGrundfreibetrag,
} from "../steuer";
import {
  DEFAULT_ZIELNETTO_BEREICH2,
  REINVESTIERTES_DARLEHEN_ZINSSATZ,
} from "./constants";
import { fortschreibeEndeInvestitionen, loeseEtfVerkaufMitSteuern } from "./etfLiquidation";
import {
  berechneDarlehensAuszahlung,
  berechneFlexibleTilgung,
  berechneFreiwilligeGkvAufAusschuettung,
  berechneMaxBezahlbaresBruttoGehalt,
  berechneNettoAusschuettung,
} from "./steuern";

export interface Bereich2Input {
  state: EndeState;
  darlehenRestschuldAnfang: number;
  darlehenZinssatzPercent: number;
  endfaellig: boolean;
  reinvestiertesDarlehen: number;
  etfRenditePercent: number;
  kosten: KostenPosition[];
  benefits: BenefitConfig;
  firmenhandy: FirmenhandyConfig;
  gmbhSteuerGesamt: number;
  kstGesamt: number;
  gewerbesteuer: number;
  steuerjahr?: Steuerjahr;
  anzahlKinder?: number;
  investitionen: InvestitionsPosition[];
  simulierterGewinn: number;
  stammkapitalErhoehungEtf: number;
  etfLots: EtfLot[];
  firmenEtfVermoegen: number;
  verlustvortrag: number;
  endePhaseJahr: number;
  kumulierterKonsumwert: number;
  privatvermoegen: number;
  initialEinlagekonto?: number;
  investitionsKapitalWerte: number[];
  investitionsKumulierterGewinnVerlust: number;
  investitionsKreditRestschuldWerte: number[];
  investitionsKumulierterNettoCashflow: number;
}

export function berechneBereich2Jahre(input: Bereich2Input): JahresErgebnis[] {
  const {
    state,
    darlehenRestschuldAnfang,
    darlehenZinssatzPercent,
    endfaellig,
    reinvestiertesDarlehen,
    etfRenditePercent,
    kosten,
    benefits,
    firmenhandy,
    gmbhSteuerGesamt,
    kstGesamt,
    gewerbesteuer,
    steuerjahr,
    anzahlKinder,
    investitionen,
    simulierterGewinn,
    stammkapitalErhoehungEtf,
  } = input;

  const ergebnisse: JahresErgebnis[] = [];
  let etfLots = input.etfLots;
  let firmenEtfVermoegen = input.firmenEtfVermoegen;
  let verlustvortrag = input.verlustvortrag;
  let endePhaseJahr = input.endePhaseJahr;
  let kumulierterKonsumwert = input.kumulierterKonsumwert;
  let privatvermoegen = input.privatvermoegen;
  let einlagekonto = Math.max(0, input.initialEinlagekonto ?? 0);
  let investitionsKapitalWerte = input.investitionsKapitalWerte;
  let investitionsKumulierterGewinnVerlust = input.investitionsKumulierterGewinnVerlust;
  let investitionsKreditRestschuldWerte = input.investitionsKreditRestschuldWerte;
  let investitionsKumulierterNettoCashflow = input.investitionsKumulierterNettoCashflow;

  const endeDarlehenEndfaelligAktiv = state.darlehenEndfaellig ?? false;
  let restdarlehen = endfaellig ? reinvestiertesDarlehen : Math.max(0, darlehenRestschuldAnfang);
  let aufgelaufeneEndeDarlehenszinsen = 0;
  const bereich2StartJahr = endfaellig ? 2 : 1;

  const privatDarlehenBetrag = Math.max(0, state.privatDarlehenBetrag ?? 0);
  const privatDarlehenZinssatz = Math.max(0, state.privatDarlehenZinssatz ?? 0);
  const privatDarlehenRestschuld = privatDarlehenBetrag;
  if (privatDarlehenBetrag > 0) {
    etfLots = fuegeEtfLotHinzu(etfLots, "zuzahlung", privatDarlehenBetrag);
    firmenEtfVermoegen = sumEtfWert(etfLots);
  }

  for (let i = 1; i <= state.laufzeitJahre; i++) {
    const jahr = bereich2StartJahr + i - 1;

    const etfVorWachstum = sumEtfWert(etfLots);
    const etfLotsNachWachstum = wachseEtfLots(etfLots, etfRenditePercent);
    const etfNachWachstum = sumEtfWert(etfLotsNachWachstum);
    const theoretischerEtfErtrag = Math.max(0, etfNachWachstum - etfVorWachstum);
    const vorabpauschaleBrutto = berechneVorabpauschale(etfVorWachstum, etfNachWachstum, undefined, steuerjahr);

    const jaehrlicheKosten = berechneBetriebskosten(kosten);
    const handyNettoKosten = berechneHandyNettoKostenProJahr(endePhaseJahr, firmenhandy);
    const benefitsKosten = berechneBenefitsKosten(benefits, steuerjahr);
    const essenszuschussNutzen = berechneEssenszuschussJaehrlich(benefits);
    const konsumNutzenwert = berechneKonsumNutzenwertProJahr(endePhaseJahr, benefits, firmenhandy);
    kumulierterKonsumwert += konsumNutzenwert;

    const inv = fortschreibeEndeInvestitionen(
      investitionen,
      investitionsKapitalWerte,
      investitionsKreditRestschuldWerte
    );
    investitionsKapitalWerte = inv.kapitalWerte;
    investitionsKreditRestschuldWerte = inv.kreditRestschuldWerte;
    investitionsKumulierterGewinnVerlust += inv.gewinnVerlustProJahr;
    investitionsKumulierterNettoCashflow += inv.nettoCashflowProJahr;

    const angefordertesBruttoGehalt = Math.max(0, state.geschaeftsfuehrergehalt);
    const betriebskostenPosten = berechneBetriebskostenPosten(kosten, benefits, handyNettoKosten, firmenhandy, 0);
    const betriebsausgabenGesamt = jaehrlicheKosten + handyNettoKosten + benefitsKosten;
    endePhaseJahr++;

    const verbleibendeJahre = state.laufzeitJahre - i + 1;
    const darlehenZinssatz = endfaellig ? REINVESTIERTES_DARLEHEN_ZINSSATZ : darlehenZinssatzPercent;
    const {
      zinsertragBrutto: berechneteDarlehenZinsen,
      tilgungsanteil: berechneteDarlehenTilgung,
    } = berechneDarlehensAuszahlung(
      restdarlehen,
      darlehenZinssatz,
      verbleibendeJahre,
      state.tilgungsrate
    );

    const istLetztesBereich2Jahr = i === state.laufzeitJahre;
    if (endeDarlehenEndfaelligAktiv && restdarlehen > 0) {
      aufgelaufeneEndeDarlehenszinsen += restdarlehen * (Math.max(0, darlehenZinssatz) / 100);
    }
    const darlehenZinsen = endeDarlehenEndfaelligAktiv
      ? (istLetztesBereich2Jahr ? aufgelaufeneEndeDarlehenszinsen : 0)
      : berechneteDarlehenZinsen;

    const privatDarlehenZinsen = privatDarlehenRestschuld * (privatDarlehenZinssatz / 100);

    const grundfreibetrag = getGrundfreibetrag(steuerjahr, state.zusammenveranlagung);
    let bruttoGehalt = state.entnahmeLeiterAktiv
      ? Math.max(0, grundfreibetrag - darlehenZinsen - privatDarlehenZinsen)
      : angefordertesBruttoGehalt;

    const kirchensteuerSatz = state.kirchensteuerSatz ?? 0;
    let einkommensteuer = berechneEinkommensteuerMitSplitting(bruttoGehalt, steuerjahr, state.zusammenveranlagung);
    let soli = berechneSoliMitSplitting(einkommensteuer, steuerjahr, state.zusammenveranlagung);
    let kirchensteuer = berechneKirchensteuer(einkommensteuer, kirchensteuerSatz);
    let nettoGehalt = Math.max(0, bruttoGehalt - einkommensteuer - soli - kirchensteuer);

    const gesamtDarlehenZinsen = darlehenZinsen + privatDarlehenZinsen;
    const gesamtDarlehenZinsenSteuer = berechneDarlehensZinsenSteuer(
      gesamtDarlehenZinsen,
      bruttoGehalt,
      steuerjahr,
      kirchensteuerSatz
    );
    let darlehenZinsenSteuer = gesamtDarlehenZinsen > 0
      ? gesamtDarlehenZinsenSteuer * (darlehenZinsen / gesamtDarlehenZinsen)
      : 0;
    let privatDarlehenZinsenSteuer = gesamtDarlehenZinsen > 0
      ? gesamtDarlehenZinsenSteuer * (privatDarlehenZinsen / gesamtDarlehenZinsen)
      : 0;
    let darlehenZinsenNetto = darlehenZinsen - darlehenZinsenSteuer;
    let privatDarlehenZinsenNetto = privatDarlehenZinsen - privatDarlehenZinsenSteuer;

    const persönlicherSteuersatz = (state.persoenlicherSteuersatz ?? 42) / 100;
    const holdingSteuerfreibetrag = state.holding?.aktiv
      ? Math.min(0.95, Math.max(0, (state.holding.steuerfreibetragProzent ?? 95) / 100))
      : 0;

    const gewuenschteAusschuettung = Math.max(0, state.gewinnausschuettung);
    const einlagenrueckgewaehr = state.einlagekontoNutzungAktiv
      ? Math.min(einlagekonto, gewuenschteAusschuettung)
      : 0;
    einlagekonto = Math.max(0, einlagekonto - einlagenrueckgewaehr);
    const steuerpflichtigeAusschuettung = Math.max(0, gewuenschteAusschuettung - einlagenrueckgewaehr);

    const verfahren = state.guenstigerpruefungAktiv
      ? "auto"
      : (state.ausschuettungVerfahren ?? "auto");
    const ausschuettungResult =
      berechneNettoAusschuettung(
        steuerpflichtigeAusschuettung,
        0.15825,
        steuerjahr,
        persönlicherSteuersatz,
        holdingSteuerfreibetrag,
        kirchensteuerSatz,
        verfahren,
        state.holding?.beteiligungsquoteProzent ?? 100,
        state.zusammenveranlagung,
        bruttoGehalt + darlehenZinsen + privatDarlehenZinsen
      );
    const freiwilligeGkvAufDividende = state.freiwilligeGkvAktiv
      ? berechneFreiwilligeGkvAufAusschuettung(
          steuerpflichtigeAusschuettung,
          bruttoGehalt,
          steuerjahr,
          anzahlKinder
        )
      : 0;
    const nettoAusschuettung = Math.max(
      0,
      einlagenrueckgewaehr + ausschuettungResult.nettoAusschuettung - freiwilligeGkvAufDividende
    );
    const kstSteuer = ausschuettungResult.kstSteuer;
    const ausschuettungsteuer = ausschuettungResult.ausschuettungsteuer;
    const zielnetto = endeDarlehenEndfaelligAktiv ? 0 : (state.zielnettoBereich2 ?? DEFAULT_ZIELNETTO_BEREICH2);
    let beitragspflichtigeEinnahmenGkv = bruttoGehalt + darlehenZinsen + privatDarlehenZinsen + state.gewinnausschuettung;
    let gesetzlicheKrankenversicherungBeitrag = berechneGesetzlicheKrankenversicherungBeitrag(
      beitragspflichtigeEinnahmenGkv,
      undefined,
      undefined,
      steuerjahr,
      anzahlKinder
    );
    let konsumVorTilgungVorGkv = nettoGehalt + nettoAusschuettung + darlehenZinsenNetto + privatDarlehenZinsenNetto + essenszuschussNutzen;
    let konsumVorTilgung = konsumVorTilgungVorGkv - gesetzlicheKrankenversicherungBeitrag;

    let darlehenTilgung: number;
    if (endeDarlehenEndfaelligAktiv) {
      darlehenTilgung = istLetztesBereich2Jahr ? restdarlehen : 0;
    } else if (endfaellig) {
      darlehenTilgung = berechneFlexibleTilgung(zielnetto, konsumVorTilgung, restdarlehen);
    } else if (state.tilgungsrate > 0) {
      darlehenTilgung = berechneteDarlehenTilgung;
    } else {
      darlehenTilgung = 0;
    }
    let darlehenGesamtauszahlungBrutto = darlehenZinsen + darlehenTilgung;
    let darlehenGesamtauszahlungNetto = darlehenZinsenNetto + darlehenTilgung;

    if (simulierterGewinn > 0 || inv.cashZufluss > 0) {
      const vorabpauschaleApprox = berechneVorabpauschalesteuer(vorabpauschaleBrutto, TEILFREISTELLUNG_AKTIEN_GMBH, gmbhSteuerGesamt);
      const verfuegbaresFirmenkapital = etfNachWachstum + simulierterGewinn + inv.cashZufluss;
      const fixeAuszahlungenOhneGehalt =
        state.gewinnausschuettung +
        darlehenGesamtauszahlungBrutto +
        privatDarlehenZinsen +
        kstSteuer +
        betriebsausgabenGesamt +
        vorabpauschaleApprox +
        inv.cashAbfluss;
      const steuerpflichtigerGewinnVorGehalt =
        simulierterGewinn + inv.gewinnVerlustProJahr - inv.zinsaufwandProJahr - betriebsausgabenGesamt - darlehenZinsen - privatDarlehenZinsen;
      const maxBezahlbaresBruttoGehalt = berechneMaxBezahlbaresBruttoGehalt(
        angefordertesBruttoGehalt,
        verfuegbaresFirmenkapital,
        fixeAuszahlungenOhneGehalt,
        steuerpflichtigerGewinnVorGehalt,
        gmbhSteuerGesamt
      );

      if (maxBezahlbaresBruttoGehalt < bruttoGehalt) {
        bruttoGehalt = maxBezahlbaresBruttoGehalt;
        einkommensteuer = berechneEinkommensteuer(bruttoGehalt, steuerjahr);
        soli = berechneSoli(einkommensteuer, steuerjahr);
        kirchensteuer = berechneKirchensteuer(einkommensteuer, kirchensteuerSatz);
        nettoGehalt = berechneNettoGehalt(bruttoGehalt, steuerjahr, kirchensteuerSatz);

        const gesamtDarlehenZinsenSteuerNeu = berechneDarlehensZinsenSteuer(
          gesamtDarlehenZinsen,
          bruttoGehalt,
          steuerjahr,
          kirchensteuerSatz
        );
        darlehenZinsenSteuer = gesamtDarlehenZinsen > 0
          ? gesamtDarlehenZinsenSteuerNeu * (darlehenZinsen / gesamtDarlehenZinsen)
          : 0;
        privatDarlehenZinsenSteuer = gesamtDarlehenZinsen > 0
          ? gesamtDarlehenZinsenSteuerNeu * (privatDarlehenZinsen / gesamtDarlehenZinsen)
          : 0;
        darlehenZinsenNetto = darlehenZinsen - darlehenZinsenSteuer;
        privatDarlehenZinsenNetto = privatDarlehenZinsen - privatDarlehenZinsenSteuer;

        beitragspflichtigeEinnahmenGkv = bruttoGehalt + darlehenZinsen + privatDarlehenZinsen + state.gewinnausschuettung;
        gesetzlicheKrankenversicherungBeitrag = berechneGesetzlicheKrankenversicherungBeitrag(
          beitragspflichtigeEinnahmenGkv,
          undefined,
          undefined,
          steuerjahr,
          anzahlKinder
        );
        konsumVorTilgungVorGkv = nettoGehalt + nettoAusschuettung + darlehenZinsenNetto + privatDarlehenZinsenNetto + essenszuschussNutzen;
        konsumVorTilgung = konsumVorTilgungVorGkv - gesetzlicheKrankenversicherungBeitrag;

        if (endeDarlehenEndfaelligAktiv) {
          darlehenTilgung = istLetztesBereich2Jahr ? restdarlehen : 0;
        } else if (endfaellig) {
          darlehenTilgung = berechneFlexibleTilgung(zielnetto, konsumVorTilgung, restdarlehen);
        } else if (state.tilgungsrate > 0) {
          darlehenTilgung = berechneteDarlehenTilgung;
        } else {
          darlehenTilgung = 0;
        }
        darlehenGesamtauszahlungBrutto = darlehenZinsen + darlehenTilgung;
        darlehenGesamtauszahlungNetto = darlehenZinsenNetto + darlehenTilgung;
      }
    }

    const auszahlungenOhneVerkaufssteuern =
      bruttoGehalt +
      state.gewinnausschuettung +
      darlehenGesamtauszahlungBrutto +
      privatDarlehenZinsen +
      kstSteuer +
      betriebsausgabenGesamt +
      inv.cashAbfluss;
    const nettoAbflussOhneVerkaufssteuer = Math.max(
      0,
      auszahlungenOhneVerkaufssteuern - simulierterGewinn - inv.cashZufluss
    );
    const gewinnBasisOhneEtf =
      simulierterGewinn +
      inv.gewinnVerlustProJahr -
      inv.zinsaufwandProJahr -
      betriebsausgabenGesamt -
      bruttoGehalt -
      darlehenZinsen -
      privatDarlehenZinsen;

    const verkauf = loeseEtfVerkaufMitSteuern({
      etfLotsNachWachstum,
      etfNachWachstum,
      nettoAbflussOhneVerkaufssteuer,
      vorabpauschaleBrutto,
      gewinnBasisOhneEtf,
      verlustvortrag,
      gmbhSteuerGesamt,
      kstGesamt,
      gewerbesteuer,
      holdingSteuerfreibetrag,
    });
    verlustvortrag = verkauf.neuerVerlustvortrag;

    etfLots = verkauf.lots;
    const gewinnNachSteuernEtfZufluss = Math.max(
      0,
      simulierterGewinn +
        inv.gewinnVerlustProJahr -
        inv.zinsaufwandProJahr -
        betriebsausgabenGesamt -
        bruttoGehalt -
        darlehenZinsen -
        privatDarlehenZinsen -
        verkauf.gmbhSteuer -
        verkauf.vorabpauschalesteuer -
        inv.tilgungProJahr
    );
    if (gewinnNachSteuernEtfZufluss > 0) {
      etfLots = fuegeEtfLotHinzu(etfLots, "zuzahlung", gewinnNachSteuernEtfZufluss);
    }
    firmenEtfVermoegen = sumEtfWert(etfLots);

    const gesamtBrutto = bruttoGehalt + state.gewinnausschuettung + darlehenGesamtauszahlungBrutto + privatDarlehenZinsen;
    const gesamtSteuer =
      einkommensteuer +
      soli +
      kirchensteuer +
      kstSteuer +
      ausschuettungsteuer +
      darlehenZinsenSteuer +
      privatDarlehenZinsenSteuer +
      verkauf.vorabpauschalesteuer +
      verkauf.gmbhSteuer +
      verkauf.etfVerkaufssteuer;
    const gesamtNetto =
      nettoGehalt +
      nettoAusschuettung +
      darlehenGesamtauszahlungNetto +
      privatDarlehenZinsenNetto -
      gesetzlicheKrankenversicherungBeitrag;
    const firmenGesamtabfluss =
      bruttoGehalt +
      state.gewinnausschuettung +
      darlehenGesamtauszahlungBrutto +
      privatDarlehenZinsen +
      kstSteuer +
      betriebsausgabenGesamt +
      verkauf.vorabpauschalesteuer +
      verkauf.gmbhSteuer +
      verkauf.etfVerkaufssteuer -
      simulierterGewinn;

    privatvermoegen += gesamtNetto;
    restdarlehen = Math.max(0, restdarlehen - darlehenTilgung);
    const firmenNettovermoegen =
      firmenEtfVermoegen +
      inv.kapitalGesamt -
      restdarlehen -
      privatDarlehenRestschuld -
      inv.kreditRestschuld;

    ergebnisse.push({
      jahr,
      gesamtvermoegen: privatvermoegen + firmenEtfVermoegen + inv.kapitalGesamt,
      gewinn: gesamtBrutto,
      steuer: gesamtSteuer,
      nettogewinn: gesamtNetto,
      details: {
        bereich: 2,
        investitionsKapitalGesamt: inv.kapitalGesamt,
        investitionsGewinnVerlustProJahr: inv.gewinnVerlustProJahr,
        investitionsKumulierterGewinnVerlust,
        investitionsZinsaufwandProJahr: inv.zinsaufwandProJahr,
        investitionsTilgungProJahr: inv.tilgungProJahr,
        investitionsNettoCashflowProJahr: inv.nettoCashflowProJahr,
        investitionsKumulierterNettoCashflow,
        investitionsKreditRestschuld: inv.kreditRestschuld,
        zielnetto,
        bruttoGehalt,
        nettoGehalt,
        einkommensteuer,
        soli,
        kirchensteuer,
        darlehenZinsen,
        darlehenZinsenSteuer,
        darlehenZinsenNetto,
        darlehenTilgung,
        darlehenGesamtauszahlungBrutto,
        darlehenGesamtauszahlungNetto,
        restdarlehen,
        aufgelaufeneEndeDarlehenszinsen: endeDarlehenEndfaelligAktiv ? aufgelaufeneEndeDarlehenszinsen : 0,
        neuesDarlehenZinssatz: endfaellig ? REINVESTIERTES_DARLEHEN_ZINSSATZ : darlehenZinssatzPercent,
        beitragspflichtigeEinnahmenGkv,
        gesetzlicheKrankenversicherungBeitrag,
        essenszuschussNutzen,
        konsumVorTilgungVorGkv,
        konsumVorTilgung,
        firmenGesamtabfluss,
        firmenEtfVermoegen,
        firmenDarlehensverbindlichkeit: restdarlehen + privatDarlehenRestschuld,
        firmenNettovermoegen,
        stammkapitalErhoehungEtf,
        gewinnausschuettung: state.gewinnausschuettung,
        nettoAusschuettung,
        kstSteuer,
        ausschuettungsteuer,
        privatDarlehenRestschuld,
        privatDarlehenZinsen,
        privatDarlehenZinsenSteuer,
        privatDarlehenZinsenNetto,
        theoretischerEtfErtrag,
        vorabpauschale: verkauf.vorabpauschale,
        vorabpauschalesteuer: verkauf.vorabpauschalesteuer,
        etfVerkaufssteuer: verkauf.etfVerkaufssteuer,
        etfGewinn: verkauf.realisierterEtfErtrag,
        etfEinstandswertVerkauft: verkauf.einstandswertVerkauft,
        etfVerkauf: verkauf.etfVerkauf,
        jaehrlicheKosten,
        betriebsausgabenGesamt,
        simulierterGewinn,
        gmbhSteuer: verkauf.gmbhSteuer,
        gmbhSteuerKst: verkauf.gmbhSteuerKst,
        gmbhSteuerGewSt: verkauf.gmbhSteuerGewSt,
        gewinnNachBetriebsausgaben: verkauf.gewinnNachBetriebsausgaben,
        steuerpflichtigerGewinn: verkauf.versteuerterGewinn,
        verlustvortrag,
        verlustVortragGenutzt: verkauf.verlustVortragGenutzt,
        konsumNutzenwert,
        kumulierterKonsumwert,
      },
      betriebskostenPosten,
      etfLots: etfLots.map((lot) => ({ ...lot })),
    });
  }

  return ergebnisse;
}

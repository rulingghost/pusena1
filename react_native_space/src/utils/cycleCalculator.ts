/**
 * Clinically grounded menstrual cycle phase & daily conception probability calculator.
 * Conception probabilities follow the standard Wilcox et al. (NEJM) / Dunson et al.
 * fertile-window curve relative to estimated ovulation day (cycleLength - 14).
 */

export type CyclePhaseKey = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type ChanceTier = 'very_low' | 'low' | 'medium' | 'high' | 'peak';

export interface CycleDayInsight {
  cycleDay: number;
  cycleLength: number;
  periodLength: number;
  ovulationDay: number;
  fertileStartDay: number;
  fertileEndDay: number;
  daysToOvulation: number;
  daysToNextPeriod: number;
  phase: CyclePhaseKey;
  phaseTitle: string;
  phaseShortTitle: string;
  phasePlainDefinition: string;
  hormoneSummary: string;
  conceptionPercent: number;
  chanceTier: ChanceTier;
  chanceLabel: string;
  chanceExplanation: string;
  biologicalReason: string;
  tomorrowHint: string;
  bodyCareTip: string;
}

/**
 * Returns daily estimated conception probability (%) for a given offset from ovulation day (O).
 * Reference clinical averages for healthy couples having unprotected intercourse on that single day:
 *   O-5: ~10%, O-4: ~16%, O-3: ~14-18%, O-2: ~27%, O-1: ~31%, O: ~33%, O+1: ~9%, others: 1-3%.
 */
function conceptionForOffset(offsetFromOvulation: number, isMenstrual: boolean): number {
  if (isMenstrual) {
    // Very low during early bleeding, slightly rises if cycle is short and bleeding overlaps fertile window
    return offsetFromOvulation >= -5 ? 6 : 1;
  }
  switch (offsetFromOvulation) {
    case -6:
      return 4;
    case -5:
      return 10;
    case -4:
      return 16;
    case -3:
      return 20;
    case -2:
      return 27;
    case -1:
      return 31;
    case 0:
      return 33;
    case 1:
      return 9;
    case 2:
      return 3;
    default:
      return offsetFromOvulation < -6 ? 2 : 1;
  }
}

function tierForPercent(pct: number): { tier: ChanceTier; label: string } {
  if (pct >= 30) return { tier: 'peak', label: 'En yüksek (zirve)' };
  if (pct >= 20) return { tier: 'high', label: 'Yüksek olasılık' };
  if (pct >= 9) return { tier: 'medium', label: 'Orta olasılık' };
  if (pct >= 3) return { tier: 'low', label: 'Düşük olasılık' };
  return { tier: 'very_low', label: 'Çok düşük olasılık' };
}

export function computeCycleDayInsight(params: {
  cycleDay: number;
  cycleLength?: number;
  periodLength?: number;
  isPeriodActive?: boolean;
}): CycleDayInsight {
  const cycleLength = Math.max(21, Math.min(45, Math.round(params.cycleLength || 28)));
  const periodLength = Math.max(2, Math.min(10, Math.round(params.periodLength || 5)));
  const rawDay = Math.max(1, Math.round(params.cycleDay || 1));
  const cycleDay = ((rawDay - 1) % cycleLength) + 1;

  // Luteal phase averages ~14 days, so estimated ovulation is cycleLength - 14
  const ovulationDay = Math.max(periodLength + 2, cycleLength - 14);
  const fertileStartDay = Math.max(periodLength + 1, ovulationDay - 5);
  const fertileEndDay = Math.min(cycleLength - 2, ovulationDay + 1);

  const isMenstrual =
    typeof params.isPeriodActive === 'boolean' && rawDay <= periodLength + 3
      ? params.isPeriodActive
      : cycleDay <= periodLength;

  const offset = cycleDay - ovulationDay;
  const conceptionPercent = conceptionForOffset(offset, isMenstrual);
  const { tier: chanceTier, label: chanceLabel } = tierForPercent(conceptionPercent);

  const daysToOvulation =
    cycleDay <= ovulationDay ? ovulationDay - cycleDay : cycleLength - cycleDay + ovulationDay;
  const daysToNextPeriod = Math.max(0, cycleLength - cycleDay + 1);

  let phase: CyclePhaseKey;
  let phaseTitle: string;
  let phaseShortTitle: string;
  let phasePlainDefinition: string;
  let hormoneSummary: string;
  let bodyCareTip: string;

  if (isMenstrual) {
    phase = 'menstrual';
    phaseTitle = 'Menstrüel evre (adet dönemi)';
    phaseShortTitle = 'Menstrüel';
    phasePlainDefinition = `Regl kanamasının başladığı 1. günden bitişine kadar (ortalama ilk ${periodLength} gün) süren, rahim iç tabakasının yenilendiği dinlenme dönemidir.`;
    hormoneSummary = 'Östrojen ve progesteron en sakin düzeyinde';
    bodyCareTip = 'Ilık bitki çayları, demirden zengin beslenme ve hafif esneme bu günleri yumuşatır.';
  } else if (cycleDay < fertileStartDay) {
    phase = 'follicular';
    phaseTitle = 'Foliküler evre';
    phaseShortTitle = 'Foliküler';
    phasePlainDefinition = `Adet bitiminden yumurtlama penceresine kadar (yaklaşık ${periodLength + 1}–${fertileStartDay - 1}. günler) yumurtalık keseciklerinin olgunlaştığı, enerjinin yükseldiği dönemdir.`;
    hormoneSummary = 'Östrojen düzenli olarak yükseliyor';
    bodyCareTip = 'Zihinsel odak ve fiziksel dayanıklılık artar; yeni alışkanlık ve tempolu yürüyüş için uygundur.';
  } else if (cycleDay <= fertileEndDay) {
    phase = 'ovulation';
    phaseTitle = 'Yumurtlama (ovülasyon) penceresi';
    phaseShortTitle = 'Yumurtlama';
    phasePlainDefinition = `Döngünün ${fertileStartDay}–${fertileEndDay}. günleri arasını kapsayan, olgunlaşan yumurtanın serbest kaldığı ve gebe kalma olasılığının en yüksek olduğu verimli dönemdir.`;
    hormoneSummary = 'Östrojen ve LH hormonu zirve seviyesinde';
    bodyCareTip = 'Servikal sıvı şeffaf ve esnek olabilir; bol su tüketimi ve dengeli öğünler enerjiyi korur.';
  } else {
    phase = 'luteal';
    phaseTitle = 'Luteal evre (adet öncesi)';
    phaseShortTitle = 'Luteal';
    phasePlainDefinition = `Yumurtlamadan sonraki günden bir sonraki adete kadar (${fertileEndDay + 1}–${cycleLength}. günler) progesteronun baskın olduğu, bedenin dinginlik aradığı hazırlık dönemidir.`;
    hormoneSummary = 'Progesteron baskın; son günlerde yavaşça düşer';
    bodyCareTip = 'Tuzu hafif azaltmak, düzenli uyumak ve magnezyum ağırlıklı beslenmek şişkinliği hafifletir.';
  }

  let chanceExplanation: string;
  let biologicalReason: string;
  let tomorrowHint: string;

  if (chanceTier === 'peak') {
    chanceExplanation = `Bugün döngünün ${cycleDay}. günü ve tahmini yumurtlama zirvesindesin. Korunmasız ilişkide tek günlük tahmini gebe kalma oranı yaklaşık %${conceptionPercent} düzeyindedir.`;
    biologicalReason =
      'Olgunlaşan yumurta salındıktan sonra yaklaşık 12–24 saat canlı kalır; spermler ise rahim içinde 5 güne kadar yaşayabildiği için bugün ve bir önceki gün en yüksek olasılığı taşır.';
    tomorrowHint =
      offset === -1
        ? 'Yarın tahmini yumurtlama günü; olasılık zirve seviyesinde (~%33) kalmaya devam edecek.'
        : 'Yarın yumurtanın yaşam penceresi kapanmaya başlayacağından olasılık hızlıca ~%9 düzeyine geriler.';
  } else if (chanceTier === 'high') {
    chanceExplanation = `Doğurgan pencerenin güçlü günlerindesin (döngü günü ${cycleDay}). Tahmini gebe kalma oranı bugün yaklaşık %${conceptionPercent}.`;
    biologicalReason =
      'Yumurtlamaya yalnızca birkaç gün kaldı. Spermler vücutta 5 güne kadar canlı kalabildiği için bugün gerçekleşen ilişki yumurtlama anıyla kesişebilir.';
    tomorrowHint = `Tahmini yumurtlamaya ${daysToOvulation} gün var; yarın olasılık daha da yükselecek.`;
  } else if (chanceTier === 'medium') {
    chanceExplanation =
      offset > 0
        ? `Yumurtlama hemen geride kaldı; yumurta ~24 saat canlı kalabildiği için bugün hâlâ yaklaşık %${conceptionPercent} olasılık bulunur.`
        : `Doğurgan pencere yeni açılıyor (döngü günü ${cycleDay}). Bugün tahmini gebe kalma olasılığı yaklaşık %${conceptionPercent}.`;
    biologicalReason =
      offset > 0
        ? 'Yumurtlamanın kesin saati kişiden kişiye 24–48 saat oynayabildiği için yumurtlama ertesi gün de dikkat gerektirir.'
        : 'Östrojen artışıyla servikal sıvı spermleri desteklemeye başlar; yumurtlama yaklaştıkça olasılık her gün artar.';
    tomorrowHint =
      offset > 0
        ? 'Yarın itibarıyla luteal evreye geçilecek ve olasılık düşük seviyeye (%1–3) inecek.'
        : 'Yarın doğurgan pencere güçlenerek devam edecek.';
  } else if (chanceTier === 'low') {
    chanceExplanation = `Bugün (döngü günü ${cycleDay}) doğurgan pencerenin dışındasın; tahmini gebe kalma olasılığı yaklaşık %${conceptionPercent} ile düşük seviyededir.`;
    biologicalReason =
      offset < 0
        ? 'Yumurtlama henüz birkaç gün uzakta; ancak döngü boyu her ay birkaç gün kayabileceğinden tek başına takvim kesin korunma sağlamaz.'
        : 'Yumurtlama tamamlandı ve progesteron baskın faza geçildi; olgun yumurta artık döllenmeye açık değil.';
    tomorrowHint =
      offset < 0
        ? `Doğurgan pencerenin başlamasına yaklaşık ${Math.max(1, fertileStartDay - cycleDay)} gün kaldı.`
        : `Sonraki tahmini regle yaklaşık ${daysToNextPeriod} gün var.`;
  } else {
    chanceExplanation = isMenstrual
      ? `Adet kanamasının ${cycleDay}. günündesin; bugün tahmini gebe kalma olasılığı yaklaşık %${conceptionPercent} ile çok düşüktür.`
      : `Luteal evrenin sakin günlerindesin (döngü günü ${cycleDay}); tahmini gebe kalma olasılığı yaklaşık %${conceptionPercent} ile çok düşüktür.`;
    biologicalReason = isMenstrual
      ? 'Yumurtlama henüz gerçekleşmedi; ancak çok kısa (21–24 günlük) döngülerde kanamanın son günleri doğurgan pencereye yaklaşabilir.'
      : 'Yumurtlama günler önce tamamlandı; rahim bir sonraki döngüye hazırlanıyor.';
    tomorrowHint = isMenstrual
      ? `Kanama sonrası foliküler evreye geçilecek; tahmini yumurtlama ${daysToOvulation} gün sonra.`
      : `Bir sonraki tahmini regle yaklaşık ${daysToNextPeriod} gün kaldı.`;
  }

  return {
    cycleDay,
    cycleLength,
    periodLength,
    ovulationDay,
    fertileStartDay,
    fertileEndDay,
    daysToOvulation,
    daysToNextPeriod,
    phase,
    phaseTitle,
    phaseShortTitle,
    phasePlainDefinition,
    hormoneSummary,
    conceptionPercent,
    chanceTier,
    chanceLabel,
    chanceExplanation,
    biologicalReason,
    tomorrowHint,
    bodyCareTip,
  };
}

/**
 * Computes cycle day and full insight for any arbitrary calendar date
 * given the latest logged cycle start date, cycleLength, and periodLength.
 */
export function computeInsightForCalendarDate(params: {
  targetDate: Date;
  cycleStartDate: Date | string;
  cycleLength?: number;
  periodLength?: number;
}): CycleDayInsight {
  const cycleLength = Math.max(21, Math.min(45, Math.round(params.cycleLength || 28)));
  const periodLength = Math.max(2, Math.min(10, Math.round(params.periodLength || 5)));

  const start = new Date(params.cycleStartDate);
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const t = new Date(
    params.targetDate.getFullYear(),
    params.targetDate.getMonth(),
    params.targetDate.getDate(),
  );
  const diffDays = Math.round((t.getTime() - s.getTime()) / (24 * 60 * 60 * 1000));
  const modDay = (((diffDays % cycleLength) + cycleLength) % cycleLength) + 1;

  return computeCycleDayInsight({
    cycleDay: modDay,
    cycleLength,
    periodLength,
  });
}

export type TimelineMilestoneType =
  | 'period_start'
  | 'period_day'
  | 'period_end'
  | 'fertile_start'
  | 'ovulation_peak'
  | 'fertile_window'
  | 'pms_window'
  | 'regular';

export interface TimelineDayItem {
  offset: number;
  dateKey: string;
  dayNum: number;
  dayName: string;
  monthShort: string;
  fullDateTr: string;
  relativeLabel: string;
  isToday: boolean;
  isPeriod: boolean;
  isFertile: boolean;
  isOvulationPeak: boolean;
  milestoneType: TimelineMilestoneType;
  milestoneTitle: string;
  milestoneBadge: string;
  insight: CycleDayInsight;
}

const TR_DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const TR_MONTH_SHORT = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Generates a predictive multi-week timeline around today (default -3..+30 days)
 * dynamically recalculated whenever period starts or ends.
 */
export function buildCycleTimelineDays(params: {
  currentCycleDay: number;
  cycleLength?: number;
  periodLength?: number;
  isPeriodActive?: boolean;
  rangeBefore?: number;
  rangeAfter?: number;
}): TimelineDayItem[] {
  const cycleLength = Math.max(21, Math.min(45, Math.round(params.cycleLength || 28)));
  const periodLength = Math.max(2, Math.min(10, Math.round(params.periodLength || 5)));
  const currentCycleDay = Math.max(1, Math.round(params.currentCycleDay || 1));
  const rangeBefore = params.rangeBefore ?? 3;
  const rangeAfter = params.rangeAfter ?? 30;

  const base = new Date();
  const todayMidnight = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const items: TimelineDayItem[] = [];

  for (let offset = -rangeBefore; offset <= rangeAfter; offset++) {
    const dt = new Date(todayMidnight);
    dt.setDate(todayMidnight.getDate() + offset);

    const rawCycleDay = currentCycleDay + offset;
    const projectedCycleDay = (((rawCycleDay - 1) % cycleLength) + cycleLength) % cycleLength + 1;
    const isCurrentCyclePeriod =
      offset === 0 && typeof params.isPeriodActive === 'boolean'
        ? params.isPeriodActive
        : projectedCycleDay <= periodLength;

    const insight = computeCycleDayInsight({
      cycleDay: projectedCycleDay,
      cycleLength,
      periodLength,
      isPeriodActive: offset === 0 ? params.isPeriodActive : undefined,
    });

    const isPeriod = isCurrentCyclePeriod;
    const isOvulationPeak = projectedCycleDay === insight.ovulationDay;
    const isFertile =
      !isPeriod &&
      projectedCycleDay >= insight.fertileStartDay &&
      projectedCycleDay <= insight.fertileEndDay;

    let milestoneType: TimelineMilestoneType = 'regular';
    let milestoneTitle = insight.phaseTitle;
    let milestoneBadge = insight.phaseShortTitle;

    if (projectedCycleDay === 1) {
      milestoneType = 'period_start';
      milestoneTitle =
        offset > 0 ? 'Tahmini yeni regl başlangıcı' : 'Regl başlangıcı (1. gün)';
      milestoneBadge = offset > 0 ? 'Yeni regl' : 'Başlangıç';
    } else if (projectedCycleDay === periodLength) {
      milestoneType = 'period_end';
      milestoneTitle = offset >= 0 ? 'Tahmini regl bitiş günü' : 'Regl bitiş günü';
      milestoneBadge = 'Regl bitişi';
    } else if (isPeriod) {
      milestoneType = 'period_day';
      milestoneTitle = `Reglin ${projectedCycleDay}. günü`;
      milestoneBadge = `Regl ${projectedCycleDay}.g`;
    } else if (isOvulationPeak) {
      milestoneType = 'ovulation_peak';
      milestoneTitle = 'Doğurganlığın en yüksek olduğu gün (Yumurtlama)';
      milestoneBadge = 'Zirve · %33';
    } else if (projectedCycleDay === insight.fertileStartDay) {
      milestoneType = 'fertile_start';
      milestoneTitle = 'Doğurgan dönem başlangıcı';
      milestoneBadge = 'Doğurgan başlar';
    } else if (isFertile) {
      milestoneType = 'fertile_window';
      milestoneTitle = 'Yüksek doğurganlık penceresi';
      milestoneBadge = `Doğurgan ~%${insight.conceptionPercent}`;
    } else if (projectedCycleDay >= cycleLength - 3) {
      milestoneType = 'pms_window';
      milestoneTitle = 'Tahmini regl öncesi (PMS) dönemi';
      milestoneBadge = 'PMS dönemi';
    }

    const relativeLabel =
      offset === 0
        ? 'Bugün'
        : offset === 1
          ? 'Yarın'
          : offset === -1
            ? 'Dün'
            : offset > 0
              ? `${offset} gün sonra`
              : `${Math.abs(offset)} gün önce`;

    const fullDateTr = dt.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'long',
    });

    items.push({
      offset,
      dateKey: `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`,
      dayNum: dt.getDate(),
      dayName: TR_DAY_SHORT[dt.getDay()],
      monthShort: TR_MONTH_SHORT[dt.getMonth()],
      fullDateTr,
      relativeLabel,
      isToday: offset === 0,
      isPeriod,
      isFertile,
      isOvulationPeak,
      milestoneType,
      milestoneTitle,
      milestoneBadge,
      insight,
    });
  }

  return items;
}


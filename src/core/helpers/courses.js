import {
  E_LEARNING,
  ON_SITE,
  STEP_TYPES,
  INTRA,
  SHORT_DURATION_H_MM,
  PT0S,
  EXPECTATIONS,
  END_OF_COURSE,
  SELF_POSITIONNING,
  TRAINER_ROLE_OPTIONS,
  MISSING,
  SINGLE,
  IN_PROGRESS,
  TO_PLAN,
  UPCOMING,
  NOT_SIGNED,
  PARTIALLY_SIGNED,
  SIGNED_WITHOUT_SHEET,
  AWAITING_SIGNATURE,
  SIGNED,
  SLOT_STATUSES_TO_REGULARIZE,
  SIGNED_SLOT_STATUSES,
} from '@data/constants';
import get from 'lodash/get';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { add, isGreaterThan } from '@helpers/numbers';
import { formatQuantity } from '@helpers/utils';
import { formatIntervalHourly, getISODuration, getSlotDurationMultiplier, getISOTotalDuration } from './dates/utils';

export const happened = sameDaySlots => CompaniDate().isSameOrAfter(sameDaySlots[sameDaySlots.length - 1].endDate);

export const composeCourseName = (course, attachCompany = false) => {
  const companyName = (attachCompany && course.type === INTRA) ? `${course.companies[0].name} - ` : '';
  const misc = course.misc ? ` - ${course.misc}` : '';
  return companyName + course.tradeName + misc;
};

export const getStepTypeIcon = (type) => {
  if (type === E_LEARNING) return 'stay_current_portrait';
  if (type === ON_SITE) return 'mdi-human-male-board';
  return 'videocam';
};

export const getStepTypeLabel = (value) => {
  const type = STEP_TYPES.find(t => t.value === value);
  return type ? type.label : '';
};

export const getTrainerRoleLabels = roles => (roles || [])
  .map(role => TRAINER_ROLE_OPTIONS.find(option => option.value === role))
  .filter(Boolean)
  .map(option => option.label);

export const formatSlotSchedule = (slot) => {
  const multiplier = getSlotDurationMultiplier(slot);
  const multiplierLabel = multiplier > 1 ? ` (x${multiplier})` : '';
  const duration = CompaniDuration(getISODuration(slot)).format(SHORT_DURATION_H_MM);

  return `${formatIntervalHourly(slot)} (${duration})${multiplierLabel}`;
};

export const computeDuration = steps => (steps.length
  ? steps.reduce((acc, s) => (s.theoreticalDuration ? acc.add(s.theoreticalDuration) : acc), CompaniDuration()).toISO()
  : PT0S
);

export const getQuestionnaireTypeTitle = (types) => {
  const labels = [];
  for (const type of types) {
    switch (type) {
      case EXPECTATIONS:
        labels.push('de recueil des attentes');
        break;
      case END_OF_COURSE:
        labels.push('de fin de formation');
        break;
      case SELF_POSITIONNING:
        labels.push('d\'auto-positionnement');
        break;
      default:
        break;
    }
  }

  return labels.join(' et ');
};

export const isInterrupted = (interruptions = []) => {
  const now = CompaniDate();

  return interruptions
    .some(d => CompaniDate(d.startDate).isBefore(now) && (!d.endDate || CompaniDate(d.endDate).isAfter(now)));
};

// Exact duration in calendar months and days, between local midnights. An ongoing interruption ends today.
export const getInterruptionDuration = (interruption) => {
  const startDate = CompaniDate(interruption.startDate).startOf('day');
  const endDate = (interruption.endDate ? CompaniDate(interruption.endDate) : CompaniDate()).startOf('day');
  if (!endDate.isAfter(startDate)) return { months: 0, days: 0 };

  const { year: startYear, month: startMonth } = startDate.getUnits(['year', 'month']);
  const { year: endYear, month: endMonth } = endDate.getUnits(['year', 'month']);
  const monthsDiff = (endYear - startYear) * 12 + (endMonth - startMonth);
  const months = startDate.add(`P${monthsDiff}M`).isAfter(endDate) ? monthsDiff - 1 : monthsDiff;

  return { months, days: CompaniDuration(endDate.diff(startDate.add(`P${months}M`), 'days')).asDays() };
};

export const formatInterruptionDuration = ({ months, days }) => {
  if (!months) return formatQuantity('jour', days);
  if (!days) return formatQuantity('mois', months, '');

  return `${formatQuantity('mois', months, '')} ${formatQuantity('jour', days)}`;
};

export const isCoursePriceExceeded = (prices, validatedBillsAmount, billsToValidateAmount) => {
  const globalPrice = get(prices, '[0].global');
  if (!globalPrice) return false;

  const coursePrice = add(globalPrice, get(prices, '[0].trainerFees', 0));

  return isGreaterThan(add(validatedBillsAmount, billsToValidateAmount), coursePrice);
};

const getSlotAttendanceStatus = (slot, attendancesCount, concernedCount, sheetStatus, course) => {
  if (!slot.startDate) return TO_PLAN;
  if (CompaniDate(slot.startDate).isAfter(CompaniDate())) return UPCOMING;
  if (!attendancesCount) return NOT_SIGNED;
  if (attendancesCount < concernedCount) return PARTIALLY_SIGNED;
  if (course.type === SINGLE) {
    if (sheetStatus === MISSING) return SIGNED_WITHOUT_SHEET;
    if (sheetStatus === IN_PROGRESS) return AWAITING_SIGNATURE;
  }

  return SIGNED;
};

export const getSlotAttendanceInfos = (slot, attendances, slotInAttendanceSheet, course) => {
  const concernedTraineeIds = slot.trainees || course.trainees.map(t => t._id);
  const filledAttendances = attendances
    .filter(a => a.courseSlot === slot._id && concernedTraineeIds.includes(a.trainee));
  const attendancesCount = filledAttendances.length;
  const concernedCount = concernedTraineeIds.length;
  const missingCount = filledAttendances.filter(a => a.status === MISSING).length;
  const sheetStatus = slotInAttendanceSheet[slot._id];
  const status = getSlotAttendanceStatus(slot, attendancesCount, concernedCount, sheetStatus, course);

  return { status, attendancesCount, concernedCount, missingCount };
};

export const getStepSlotsSummary = statuses => ({
  toPlan: statuses.filter(status => status === TO_PLAN).length,
  upcoming: statuses.filter(status => status === UPCOMING).length,
  toRegularize: statuses.filter(status => SLOT_STATUSES_TO_REGULARIZE.includes(status)).length,
  signed: statuses.filter(status => SIGNED_SLOT_STATUSES.includes(status)).length,
});

export const getStepSignedDuration = (signedSlots, course) => getISOTotalDuration(signedSlots
  .map(s => ({ ...s, step: course.subProgram.steps.find(step => step._id === s.step) })));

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
  PRESENT,
  MISSING,
} from '@data/constants';
import get from 'lodash/get';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { add, isGreaterThan } from '@helpers/numbers';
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

export const isInterrupted = (interruptionDates = []) => {
  const now = CompaniDate();

  return interruptionDates
    .some(d => CompaniDate(d.startDate).isBefore(now) && (!d.endDate || CompaniDate(d.endDate).isAfter(now)));
};

export const isCoursePriceExceeded = (prices, validatedBillsAmount, billsToValidateAmount) => {
  const globalPrice = get(prices, '[0].global');
  if (!globalPrice) return false;

  const coursePrice = add(globalPrice, get(prices, '[0].trainerFees', 0));

  return isGreaterThan(add(validatedBillsAmount, billsToValidateAmount), coursePrice);
};

export const getSlotAttendanceInfos = (slot, attendances, course) => {
  const concernedTraineeIds = slot.trainees || course.trainees.map(t => t._id);
  const filledAttendances = attendances.filter(a => a.courseSlot === slot._id &&
    [PRESENT, MISSING].includes(a.status) && concernedTraineeIds.includes(a.trainee));

  return { attendancesCount: filledAttendances.length, concernedCount: concernedTraineeIds.length };
};

export const getStepSignedDuration = (slots, attendances, course) => {
  const presentSlotIds = attendances.filter(a => a.status === PRESENT).map(a => a.courseSlot);
  const signedSlots = slots
    .filter(s => s.startDate && presentSlotIds.includes(s._id))
    .map(s => ({ ...s, step: course.subProgram.steps.find(step => step._id === s.step) }));

  return getISOTotalDuration(signedSlots);
};

import { helpers, required, requiredIf } from '@vuelidate/validators';
import { MAX_STUDY_TRACK_MONTHS } from '@data/constants';
import { removeDiacritics } from '@helpers/utils';
import {
  strictPositiveNumber,
  integerNumber,
  everyFractionDigits,
  hasNonZeroValue,
} from '@helpers/vuelidateCustomVal';

export const studyTrackValidation = (isNameRequired = false, getUsedNames = () => []) => ({
  name: {
    required: requiredIf((_, studyTrack) => isNameRequired || !!studyTrack.isReusable),
    notAlreadyUsed: (value, studyTrack) => !studyTrack.isReusable ||
      !getUsedNames().some(name => removeDiacritics(name).toLowerCase() === removeDiacritics(value).toLowerCase()),
  },
  monthsCount: {
    required,
    strictPositiveNumber,
    integerNumber,
    maxStudyTrackMonths: value => Number(value) <= MAX_STUDY_TRACK_MONTHS,
  },
  detailsPerStep: {
    $each: helpers.forEach({ durations: { oneDecimal: everyFractionDigits(1), hasNonZeroValue } }),
  },
  eLearningDurations: {
    oneDecimal: everyFractionDigits(1),
    hasNonZeroValue: value => !value || hasNonZeroValue(value),
  },
  milestones: {
    $each: helpers.forEach({ label: { required }, targets: { required }, month: { required } }),
    uniqueLabels: milestones => new Set(milestones.map(m => m.label)).size === milestones.length,
  },
});

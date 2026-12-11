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

const getComparableContent = studyTrack => JSON.stringify({
  details: (studyTrack.detailsPerStep || [])
    .map(d => ({ step: d.step._id, durations: d.durations, targets: [...(d.targets || [])].sort() }))
    .sort((a, b) => a.step.localeCompare(b.step)),
  eLearningDurations: studyTrack.eLearningDurations || [],
  milestones: (studyTrack.milestones || [])
    .map(m => ({ month: m.month, label: m.label, targets: [...m.targets].sort() }))
    .sort((a, b) => a.month - b.month || a.label.localeCompare(b.label)),
});

export const getStudyTrackReference = (studyTrack, references) => {
  const sameContent = references
    .filter(c => c.subProgram === studyTrack.subProgram)
    .filter(c => getComparableContent(c) === getComparableContent(studyTrack));

  return sameContent.find(c => c.isDefault) ||
    sameContent.filter(c => c.isReusable).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ||
    null;
};

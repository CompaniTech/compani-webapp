import axios from 'axios';
import { helpers, email, required, requiredIf } from '@vuelidate/validators';
import { isValidIBAN, isValidBIC } from 'ibantools';
import { FILL_THE_GAPS_MAX_GAPS_COUNT, MAX_STUDY_TRACK_MONTHS } from '@data/constants';
import { isGreaterThan, isGreaterThanOrEqual } from '@helpers/numbers';
import { isMaskedBankDetail, removeDiacritics } from '@helpers/utils';
import CompaniDate from '@helpers/dates/companiDates';

export const frPhoneNumber = (value) => {
  if (!value) return true;

  return /^[0]{1}[1-9]{1}[.\-\s]{0,1}([0-9]{2}[.\-\s]{0,1}){4}$/.test(value) || false;
};

export const countryCode = (value) => {
  if (!value) return false;

  return /^\+([1-9][0-9]{0,2})$/.test(value) || false;
};

export const frZipCode = (value) => {
  if (!value) return false;

  return value.split(' ').join('').match(/[0-9]{5}/) || false;
};

export const iban = (value) => {
  if (!value || isMaskedBankDetail(value)) return true;

  return isValidIBAN(value);
};

export const bic = (value) => {
  if (!value || isMaskedBankDetail(value)) return true;

  return isValidBIC(value);
};

export const ics = (value) => {
  if (!value) return false;

  return /^FR[0-9A-Z]{11}$/.test(value) || false;
};

export const frAddress = async (value) => {
  if (!value) return true;

  // interceptor avoids having an infinite loop for API calls although we don't understand how it works
  axios.interceptors.request.use();
  const res = await axios.get('https://data.geopf.fr/geocodage/search', { params: { q: value, limit: 1 } });

  return (res.data.features.length === 1 && res.data.features[0].properties.score > 0.9);
};

export const positiveNumber = (value) => {
  const floatValue = parseFloat(value);

  if (!floatValue) return true;
  if (isNaN(floatValue) || !isFinite(floatValue)) return false;

  return isGreaterThanOrEqual(value, 0);
};

export const strictPositiveNumber = (value) => {
  const floatValue = parseFloat(value);
  if (isNaN(floatValue) || !isFinite(floatValue)) return false;

  return isGreaterThan(value, 0);
};

export const integerNumber = (value) => {
  if (!value) return true;

  return Number.isInteger(Number(value));
};

export const fractionDigits = digits => value => new RegExp(`^\\d*(\\.\\d{0,${digits}})?$`).test(value);

export const everyFractionDigits = digits => values => (values || []).every(fractionDigits(digits));

export const hasNonZeroValue = values => (values || []).some(value => Number(value) > 0);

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

export const validHour = value => !value || !!value.match(/^[0-1][0-9]:[0-5][0-9]$|^2[0-3]:[0-5][0-9]$/);

export const strictMinHour = min => helpers.withParams(
  { value: min },
  time => CompaniDate(min, 'HH:mm').isBefore(CompaniDate(time, 'HH:mm'), 'minute')
);

export const minDate = min => helpers.withParams(
  { value: min },
  value => !value || CompaniDate(min).isSameOrBefore(CompaniDate(value), 'day')
);

export const maxDate = max => helpers.withParams(
  { value: max },
  value => !value || CompaniDate(max).isSameOrAfter(CompaniDate(value), 'day')
);

export const validSiret = value => !value || /^\d{14}$/.test(value);

export const validYear = value => !value || /^[2]{1}[0]{1}[0-9]{2}$/.test(value);

// Quiz fill-the-gap
export const validCaracters = value => /^[a-zA-Z0-9àâçéèêëîïôûùü\040'-]*$/.test(value);

export const validTagsCount = (value) => {
  if (!value) return true;
  const tagsCount = (value.match(/<trou>/g) || []).length;

  return !!tagsCount && tagsCount <= FILL_THE_GAPS_MAX_GAPS_COUNT;
};

export const matchingTagsCount = (card, value) => {
  const tagsCount = (value.match(/<trou>/g) || []).length;

  return tagsCount === card.value.gapAnswers.filter(a => a.isCorrect).length;
};

export const minArrayLength = minLength => value => value.filter(a => !!a).length >= minLength;

export const noEmptyValue = value => value.filter(a => !!a).length === value.length;

export const minOneCorrectAnswer = value => value.filter(a => a.isCorrect).length >= 1;

export const urlAddress = (value) => {
  if (!value) return true;

  return value.match(/^(?:http(s)?:\/\/)[\w.-]+(?:\.[\w.-]+)+[\w\-._~:/?#[\]@!$&'()*+,;=.]+$/) || false;
};

export const validEmailsArray = (value) => {
  if (!Array.isArray(value)) return false;
  return value.every(v => email.$validator(v));
};

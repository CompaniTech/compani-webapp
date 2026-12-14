import { computed, ref } from 'vue';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import Courses from '@api/Courses';
import { NotifyNegative, NotifyPositive, NotifyWarning } from '@components/popup/notify';
import { useCourses } from '@composables/courses';
import { DAY, TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import { sum } from '@helpers/utils';
import { getInterruptionDuration, formatInterruptionDuration } from '@helpers/courses';

export const useCourseInterruptions = (course, refreshCourse) => {
  const courseInterruptionModal = ref(false);
  const interruptionDate = ref('');
  const interruptionLoading = ref(false);
  const interruptionEditionModal = ref(false);
  const editedInterruption = ref({ _id: '', startDate: '', endDate: '' });

  const { isVendorInterface, isArchived, vendorRole } = useCourses(course);

  const interruptionValidation = useVuelidate(
    { interruptionDate: { required }, editedInterruption: { startDate: { required } } },
    { interruptionDate, editedInterruption }
  );

  const canUpdateInterruptions = computed(() => isVendorInterface && !isArchived.value &&
    [VENDOR_ADMIN, TRAINING_ORGANISATION_MANAGER].includes(vendorRole.value));

  const hasOngoingInterruption = computed(() => (course.value.interruptions || [])
    .some(interruption => !interruption.endDate));

  const interruptionsTotalDuration = computed(() => {
    const durations = (course.value.interruptions || []).map(getInterruptionDuration);
    const days = sum(durations.map(duration => duration.days));
    // remaining days beyond 30 are converted into months
    const months = sum(durations.map(duration => duration.months)) + Math.floor(days / 30);

    return formatInterruptionDuration({ months, days: days % 30 });
  });

  const interruptionButtonLabel = computed(() => (!hasOngoingInterruption.value ? 'Mettre en pause' : 'Reprendre'));

  const minInterruptionDate = computed(() => {
    const interruptions = course.value.interruptions || [];
    if (!interruptions.length) return '';

    if (hasOngoingInterruption.value) {
      return CompaniDate(interruptions.find(interruption => !interruption.endDate).startDate).startOf(DAY).toISO();
    }

    const lastEndDate = interruptions
      .map(interruption => interruption.endDate)
      .reduce((acc, date) => (CompaniDate(date).isAfter(acc) ? date : acc));

    return CompaniDate(lastEndDate).startOf(DAY).toISO();
  });

  const openCourseInterruptionModal = () => {
    interruptionDate.value = CompaniDate().startOf(DAY).toISO();
    courseInterruptionModal.value = true;
  };

  const resetCourseInterruptionModal = () => {
    interruptionDate.value = '';
    interruptionValidation.value.interruptionDate.$reset();
  };

  const interruptOrRestartCourse = async () => {
    try {
      interruptionValidation.value.interruptionDate.$touch();
      if (interruptionValidation.value.interruptionDate.$error) return NotifyWarning('Champ(s) invalide(s)');

      interruptionLoading.value = true;
      await Courses.update(course.value._id, { interruptionDate: interruptionDate.value });

      NotifyPositive(!hasOngoingInterruption.value ? 'Formation mise en pause.' : 'Reprise de la formation.');
      courseInterruptionModal.value = false;
      await refreshCourse();
    } catch (e) {
      console.error(e);
      if (e.status === 400 && e.data?.message) return NotifyNegative(e.data.message);
      NotifyNegative(
        `Erreur lors de la ${!hasOngoingInterruption.value ? 'mise en pause' : 'reprise'} de la formation.`
      );
    } finally {
      interruptionLoading.value = false;
    }
  };

  const openInterruptionEditionModal = (interruption) => {
    const { _id, startDate, endDate } = interruption;
    editedInterruption.value = { _id, startDate, endDate: endDate || '' };
    interruptionEditionModal.value = true;
  };

  const resetInterruptionEditionModal = () => {
    editedInterruption.value = { _id: '', startDate: '', endDate: '' };
    interruptionValidation.value.editedInterruption.$reset();
  };

  const updateInterruption = async () => {
    try {
      interruptionValidation.value.editedInterruption.$touch();
      if (interruptionValidation.value.editedInterruption.$error) return NotifyWarning('Champ(s) invalide(s)');

      interruptionLoading.value = true;
      const { _id: interruptionId, startDate, endDate } = editedInterruption.value;
      await Courses.updateInterruption(course.value._id, interruptionId, { startDate, ...(endDate && { endDate }) });

      NotifyPositive('Pause modifiée.');
      interruptionEditionModal.value = false;
      await refreshCourse();
    } catch (e) {
      console.error(e);
      if ([400, 409].includes(e.status) && e.data?.message) return NotifyNegative(e.data.message);
      NotifyNegative('Erreur lors de la modification de la pause.');
    } finally {
      interruptionLoading.value = false;
    }
  };

  return {
    // Data
    courseInterruptionModal,
    interruptionDate,
    interruptionLoading,
    interruptionEditionModal,
    editedInterruption,
    // Validations
    interruptionValidation,
    // Computed
    canUpdateInterruptions,
    hasOngoingInterruption,
    interruptionsTotalDuration,
    interruptionButtonLabel,
    minInterruptionDate,
    // Methods
    openCourseInterruptionModal,
    resetCourseInterruptionModal,
    interruptOrRestartCourse,
    openInterruptionEditionModal,
    resetInterruptionEditionModal,
    updateInterruption,
  };
};

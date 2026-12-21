import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import Courses from '@api/Courses';
import { NotifyNegative, NotifyPositive, NotifyWarning } from '@components/popup/notify';
import { useCourses } from '@composables/courses';
import { CREATION, EDITION, TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN, DD_MM_YYYY } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import { sum } from '@helpers/utils';
import { getInterruptionDuration, formatInterruptionDuration } from '@helpers/courses';

export const useCourseInterruptions = (course, refreshCourse) => {
  const $q = useQuasar();
  const interruptionLoading = ref(false);
  const interruptionEditionModal = ref(false);
  const interruptionModalType = ref(CREATION);
  const editedInterruption = ref({ _id: '', startDate: '', endDate: '' });

  const { isVendorInterface, isArchived, vendorRole } = useCourses(course);

  const interruptionValidation = useVuelidate(
    { editedInterruption: { startDate: { required } } },
    { editedInterruption }
  );

  const canUpdateInterruptions = computed(() => isVendorInterface &&
    [VENDOR_ADMIN, TRAINING_ORGANISATION_MANAGER].includes(vendorRole.value));

  const interruptionsTotalDuration = computed(() => {
    const durations = (course.value.interruptions || []).map(getInterruptionDuration);
    const days = sum(durations.map(duration => duration.days));
    // remaining days beyond 30 are converted into months
    const months = sum(durations.map(duration => duration.months)) + Math.floor(days / 30);

    return formatInterruptionDuration({ months, days: days % 30 });
  });

  const openInterruptionCreationModal = () => {
    if (isArchived.value) return NotifyWarning('Vous ne pouvez pas ajouter de pause à une formation archivée.');

    interruptionModalType.value = CREATION;
    interruptionEditionModal.value = true;
  };

  const openInterruptionEditionModal = (interruption) => {
    if (isArchived.value) return NotifyWarning('Vous ne pouvez pas modifier les pauses d’une formation archivée.');

    const { _id, startDate, endDate } = interruption;
    editedInterruption.value = { _id, startDate, endDate: endDate || '' };
    interruptionModalType.value = EDITION;
    interruptionEditionModal.value = true;
  };

  const resetInterruptionEditionModal = () => {
    editedInterruption.value = { _id: '', startDate: '', endDate: '' };
    interruptionValidation.value.editedInterruption.$reset();
  };

  const saveInterruption = async () => {
    const { _id: interruptionId, startDate, endDate } = editedInterruption.value;
    const isEdition = interruptionModalType.value === EDITION;
    try {
      interruptionValidation.value.editedInterruption.$touch();
      if (interruptionValidation.value.editedInterruption.$error) return NotifyWarning('Champ(s) invalide(s)');

      interruptionLoading.value = true;
      const payload = { startDate, ...(endDate && { endDate }) };
      if (isEdition) await Courses.updateInterruption(course.value._id, interruptionId, payload);
      else await Courses.addInterruption(course.value._id, payload);

      NotifyPositive(isEdition ? 'Pause modifiée.' : 'Pause ajoutée.');
      interruptionEditionModal.value = false;
      await refreshCourse();
    } catch (e) {
      console.error(e);
      if ([400, 409].includes(e.status) && e.data?.message) return NotifyNegative(e.data.message);
      NotifyNegative(`Erreur lors de ${isEdition ? 'la modification' : 'l\'ajout'} de la pause.`);
    } finally {
      interruptionLoading.value = false;
    }
  };

  const deleteInterruption = async (interruptionId) => {
    try {
      await Courses.deleteInterruption(course.value._id, interruptionId);
      NotifyPositive('Pause supprimée.');
      await refreshCourse();
    } catch (e) {
      console.error(e);
      NotifyNegative('Erreur lors de la suppression de la pause.');
    }
  };

  const validateInterruptionDeletion = (interruption) => {
    if (isArchived.value) return NotifyWarning('Vous ne pouvez pas supprimer les pauses d’une formation archivée.');

    const startDate = CompaniDate(interruption.startDate).format(DD_MM_YYYY);
    const dates = interruption.endDate
      ? `du ${startDate} au ${CompaniDate(interruption.endDate).format(DD_MM_YYYY)}`
      : `débutant le ${startDate}`;

    $q.dialog({
      title: 'Confirmation',
      message: `Êtes-vous sûr(e) de vouloir supprimer la pause ${dates}&nbsp;?`,
      html: true,
      ok: true,
      cancel: 'Annuler',
    }).onOk(() => deleteInterruption(interruption._id))
      .onCancel(() => NotifyPositive('Suppression annulée.'));
  };

  return {
    // Data
    interruptionLoading,
    interruptionEditionModal,
    interruptionModalType,
    editedInterruption,
    // Validations
    interruptionValidation,
    // Computed
    canUpdateInterruptions,
    interruptionsTotalDuration,
    // Methods
    openInterruptionCreationModal,
    openInterruptionEditionModal,
    resetInterruptionEditionModal,
    saveInterruption,
    validateInterruptionDeletion,
  };
};

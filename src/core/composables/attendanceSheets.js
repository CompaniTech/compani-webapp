import { ref, computed } from 'vue';
import { useQuasar } from 'quasar';
import get from 'lodash/get';
import keyBy from 'lodash/keyBy';
import groupBy from 'lodash/groupBy';
import useVuelidate from '@vuelidate/core';
import { required, requiredIf } from '@vuelidate/validators';
import AttendanceSheets from '@api/AttendanceSheets';
import {
  INTER_B2B,
  SINGLE,
  DD_MM_YYYY,
  GENERATION,
  TRAINER,
  MISSING,
  COMPLETED,
  IN_PROGRESS,
} from '@data/constants';
import { formatIdentity, sortStrings } from '@helpers/utils';
import CompaniDate from '@helpers/dates/companiDates';
import { NotifyPositive, NotifyNegative, NotifyWarning } from '@components/popup/notify';

export const useAttendanceSheets = (
  course,
  isClientInterface,
  canUpdate,
  loggedUser,
  modalLoading,
  refreshAttendances
) => {
  const $q = useQuasar();
  const attendanceSheetTableLoading = ref(false);
  const attendanceSheetAdditionModal = ref(false);
  const attendanceSheetEditionModal = ref(false);
  const attendanceSheets = ref([]);
  const newAttendanceSheet = ref({ course: course.value._id });
  const editedAttendanceSheet = ref({ _id: '', slots: [], trainee: {} });
  const editionSlotsGroupedByStep = ref({});
  const attendanceSheetColumns = ref([
    {
      name: 'date',
      label: 'Date',
      align: 'left',
      field: 'date',
      format: value => CompaniDate(value).format(DD_MM_YYYY),
    },
    {
      name: 'trainee',
      label: 'Participant·e',
      align: 'left',
      field: row => formatIdentity(get(row, 'trainee.identity'), 'FL'),
    },
    { name: 'actions', label: '', align: 'left', style: 'width : 20%' },
  ]);
  const stepsById = ref(keyBy(course.value.subProgram.steps, '_id'));

  const isSingleCourse = computed(() => course.value.type === SINGLE);

  const attendanceSheetRules = computed(() => ({
    newAttendanceSheet: {
      file: { required },
      trainee: { required: requiredIf([INTER_B2B, SINGLE].includes(course.value.type)) },
      trainer: { required },
      date: { required: requiredIf(![INTER_B2B, SINGLE].includes(course.value.type)) },
      slots: { required: requiredIf(isSingleCourse.value) },
    },
    editedAttendanceSheet: { slots: { required: requiredIf(isSingleCourse.value) } },
  }));

  const v$ = useVuelidate(attendanceSheetRules, { newAttendanceSheet, editedAttendanceSheet });

  const attendanceSheetVisibleColumns = computed(() => ([INTER_B2B, SINGLE].includes(course.value.type)
    ? ['trainee', 'actions']
    : ['date', 'actions']));

  const unsubscribedTrainees = computed(() => {
    const traineesId = course.value.trainees.map(trainee => trainee._id);

    const unsubscribedTraineeList = attendanceSheets.value
      .filter(a => (!traineesId.includes(a.trainee._id)))
      .map(a => a.trainee);

    if (!unsubscribedTraineeList.length) return [];

    return unsubscribedTraineeList
      .map(t => ({ ...t, external: true }))
      .sort((a, b) => sortStrings(a.identity.lastname, b.identity.lastname));
  });

  const traineesWithAttendanceSheet = computed(() => ([...course.value.trainees, ...unsubscribedTrainees.value]));

  const formattedAttendanceSheets = computed(() => {
    if ([INTER_B2B, SINGLE].includes(course.value.type)) {
      return attendanceSheets.value.map(as => ({
        ...as,
        trainee: traineesWithAttendanceSheet.value.find(trainee => trainee._id === as.trainee._id),
      }));
    }
    return attendanceSheets.value;
  });

  const notLinkedSlotOptions = computed(() => {
    if (!isSingleCourse.value) return {};

    return course.value.trainers.reduce((acc, trainer) => {
      acc[trainer._id] = course.value.slots
        .filter(s => (s.trainers || []).map(t => t._id).includes(trainer._id))
        .filter(s => attendanceSheets.value
          .every(as => !(as.trainer === trainer._id && get(as, 'slots', []).map(slot => slot._id).includes(s._id))))
        .map(s => ({ ...s, trainers: (s.trainers || []).map(t => t._id) }));
      return acc;
    }, {});
  });

  const disableSheetDeletion = attendanceSheet => !get(attendanceSheet, 'file.link') || !!course.value.archivedAt;

  const disableSheetEdition = attendanceSheet => !!course.value.archivedAt ||
    (attendanceSheet.slots || []).some(s => s.trainerSignature);

  const refreshAttendanceSheets = async () => {
    try {
      attendanceSheetTableLoading.value = true;
      const loggedUserHolding = get(loggedUser.value, 'holding._id');
      const attendanceSheetList = await AttendanceSheets.list({
        course: course.value._id,
        ...(isClientInterface && {
          ...loggedUserHolding ? { holding: loggedUserHolding } : { company: loggedUser.value.company._id },
        }),
      });

      attendanceSheets.value = attendanceSheetList;
    } catch (e) {
      console.error(e);
      attendanceSheets.value = [];
      NotifyNegative('Erreur lors de la récupération des feuilles d\'émargement.');
    } finally {
      attendanceSheetTableLoading.value = false;
    }
  };

  const openAttendanceSheetAdditionModal = () => {
    if (course.value.archivedAt) {
      return NotifyWarning('Vous ne pouvez pas ajouter de feuilles d\'émargement à une formation archivée.');
    }
    if (!course.value.trainers.filter(t => t._id).length) {
      return NotifyWarning('Vous ne pouvez pas ajouter de feuilles d\'émargement à une formation sans intervenant·e.');
    }
    if (!course.value.companies.length) {
      return NotifyWarning('Au moins une structure doit être rattachée à la formation.');
    }
    if (course.value.type === INTER_B2B && !course.value.trainees.length) {
      return NotifyWarning('Au moins un·e stagiaire doit être rattaché·e à la formation.');
    }
    if (!course.value.slots.length) return NotifyWarning('Il n\'y a aucun créneau planifié pour cette formation.');

    const isTrainer = get(loggedUser.value, 'role.vendor.name') === TRAINER;
    if (isTrainer) newAttendanceSheet.value.trainer = loggedUser.value._id;
    else if (course.value.trainers.length === 1) newAttendanceSheet.value.trainer = course.value.trainers[0]._id;
    if (isSingleCourse.value) {
      const hasAvailableSlot = newAttendanceSheet.value.trainer
        ? !!(notLinkedSlotOptions.value[newAttendanceSheet.value.trainer] || []).length
        : Object.values(notLinkedSlotOptions.value).some(slots => slots.length);
      if (!hasAvailableSlot) {
        return NotifyWarning('Tous les créneaux sont déjà rattachés à une feuille d\'émargement.');
      }
      newAttendanceSheet.value.slots = [];
      newAttendanceSheet.value.trainee = course.value.trainees[0]._id;
    }

    attendanceSheetAdditionModal.value = true;
  };

  const resetAttendanceSheetAdditionModal = () => {
    v$.value.newAttendanceSheet.$reset();
    newAttendanceSheet.value = { course: course.value._id };
  };

  const formatPayload = () => {
    const { course: newAttendanceSheetCourse, file, trainee, trainer, date, slots } = newAttendanceSheet.value;
    const form = new FormData();
    if ([INTER_B2B, SINGLE].includes(course.value.type)) form.append('trainees', trainee);
    else form.append('date', date);
    form.append('course', newAttendanceSheetCourse);
    form.append('trainer', trainer);
    form.append('file', file);

    if (isSingleCourse.value) slots.forEach(slot => form.append('slots', slot));

    return form;
  };

  const addAttendanceSheet = async () => {
    try {
      if (!canUpdate.value) return NotifyNegative('Impossible d\'ajouter une feuille d\'émargement.');

      v$.value.newAttendanceSheet.$touch();
      if (v$.value.newAttendanceSheet.$error) return NotifyWarning('Champ(s) invalide(s)');
      modalLoading.value = true;

      await AttendanceSheets.create(formatPayload());

      attendanceSheetAdditionModal.value = false;
      NotifyPositive('Feuille d\'émargement ajoutée.');
      await refreshAttendanceSheets();
      if (isSingleCourse.value) await refreshAttendances({ course: course.value._id });
    } catch (e) {
      console.error(e);
      if (e.status === 413) NotifyNegative('Fichier trop volumineux (5Mo maximum).');
      else if (e.status === 403 && e.data.message) NotifyNegative(e.data.message);
      else NotifyNegative('Erreur lors de l\'ajout de la feuille d\'émargement.');
    } finally {
      modalLoading.value = false;
    }
  };

  const generateAttendanceSheet = async (attendanceSheetId) => {
    try {
      modalLoading.value = true;

      await AttendanceSheets.update(attendanceSheetId, { action: GENERATION });

      NotifyPositive('Feuille d\'émargement générée.');
      await refreshAttendanceSheets();
    } catch (e) {
      console.error(e);
      NotifyNegative('Erreur lors de la génération de la feuille d\'émargement.');
    } finally {
      modalLoading.value = false;
    }
  };

  const validateAttendanceSheetGeneration = (attendanceSheet) => {
    if (course.value.type === INTER_B2B) {
      const courseSlots = course.value.slots
        .filter((s) => {
          const isTraineeConcerned = !s.trainees || s.trainees.includes(attendanceSheet.trainee._id);
          const isTraineePresent = !s.missingAttendances ||
            !s.missingAttendances.some(a => a.trainee === attendanceSheet.trainee._id);
          const isTrainerConcerned = (s.trainers || []).map(t => t._id).includes(attendanceSheet.trainer);
          return isTraineeConcerned && isTraineePresent && isTrainerConcerned;
        });

      const noneEmptySlot = courseSlots.every(slot => attendanceSheet.slots.find(s => s._id === slot._id));
      if (noneEmptySlot) return generateAttendanceSheet(attendanceSheet._id);
      return NotifyNegative('Vous ne pouvez pas générer cette feuille d\'émargement car tous les créneaux '
      + 'n\'ont pas été émargés.');
    }
    return generateAttendanceSheet(attendanceSheet._id);
  };

  const validateAttendanceSheetDeletion = (attendanceSheet) => {
    if (!canUpdate.value) return NotifyNegative('Impossible de supprimer la feuille d\'émargement.');

    const isTrainer = get(loggedUser.value, 'role.vendor.name') === TRAINER;
    if (isTrainer && attendanceSheet.trainer !== loggedUser.value._id) {
      const message = 'Vous ne pouvez pas supprimer cette feuille d\'émargement car vous n\'êtes pas '
        + 'l\'intervenant lié.';
      return NotifyWarning(message);
    }

    const message = (attendanceSheet.slots || []).some(s => s.trainerSignature)
      ? 'Êtes-vous sûr(e) de vouloir supprimer cette feuille d\'émargement&nbsp;? <br /> Les signatures seront '
      + 'également supprimées.'
      : 'Êtes-vous sûr(e) de vouloir supprimer cette feuille d\'émargement&nbsp;?';
    const hasSlotLinkedToOtherSheet = (attendanceSheet.slots || [])
      .some(slot => attendanceSheets.value
        .some(as => as._id !== attendanceSheet._id && (as.slots || []).some(s => s._id === slot._id)));
    const otherSheetWarning = hasSlotLinkedToOtherSheet
      ? ' (attention, au moins un des émargements concernés est aussi présent dans une autre feuille d\'émargement)'
      : '';
    const attendancesMessage = `Supprimer les émargements ${!attendanceSheet.trainee ? '(absences comprises) ' : ''}`
      + `associés à cette feuille d'émargement${otherSheetWarning}`;
    $q.dialog({
      title: 'Confirmation',
      message,
      html: true,
      ok: true,
      ...attendanceSheet.slots && {
        options: {
          type: 'checkbox',
          model: [],
          items: [{ label: attendancesMessage, value: true }],
          size: '32px',
          class: 'text-14',
        },
      },
      cancel: 'Annuler',
    }).onOk(value => deleteAttendanceSheet(attendanceSheet._id, !!value && value[0]))
      .onCancel(() => NotifyPositive('Suppression annulée.'));
  };

  const deleteAttendanceSheet = async (attendanceSheetId, shouldDeleteAttendances) => {
    try {
      $q.loading.show();
      await AttendanceSheets.delete(attendanceSheetId, { shouldDeleteAttendances });

      NotifyPositive('Feuille d\'émargement supprimée.');
      await refreshAttendanceSheets();
      if (shouldDeleteAttendances) await refreshAttendances({ course: course.value._id });
    } catch (e) {
      console.error(e);
      if (e.status === 403 && e.data.message) NotifyNegative(e.data.message);
      else NotifyNegative('Erreur lors de la suppression de la feuille d\'émargement.');
    } finally {
      $q.loading.hide();
    }
  };

  const openAttendanceSheetEditionModal = (attendanceSheet) => {
    const isTrainer = get(loggedUser.value, 'role.vendor.name') === TRAINER;
    if (isTrainer && attendanceSheet.trainer !== loggedUser.value._id) {
      const message = 'Vous ne pouvez pas éditer cette feuille d\'émargement car vous n\'êtes pas l\'intervenant lié.';
      return NotifyWarning(message);
    }
    const linkedSlots = attendanceSheet.slots || [];
    const trainerNotLinkedSlotOptions = notLinkedSlotOptions.value[attendanceSheet.trainer] || [];
    if (![...linkedSlots, ...trainerNotLinkedSlotOptions].length) {
      return NotifyWarning('Tous les créneaux sont déjà rattachés à une feuille d\'émargement.');
    }

    editedAttendanceSheet.value = {
      _id: attendanceSheet._id,
      slots: linkedSlots.map(slot => slot._id),
      trainee: attendanceSheet.trainee,
      trainer: attendanceSheet.trainer,
    };

    const groupedSlots = groupBy([...linkedSlots, ...trainerNotLinkedSlotOptions], 'step');
    editionSlotsGroupedByStep.value = Object.keys(stepsById.value).reduce((acc, step) => {
      if (groupedSlots[step]) acc[step] = groupedSlots[step];
      return acc;
    }, {});

    attendanceSheetEditionModal.value = true;
  };

  const submitAttendanceSheetUpdate = async (slots, shouldDeleteAttendances) => {
    try {
      modalLoading.value = true;
      await AttendanceSheets.update(editedAttendanceSheet.value._id, { slots, shouldDeleteAttendances });

      attendanceSheetEditionModal.value = false;
      NotifyPositive('Feuille d\'émargement modifiée.');
      await refreshAttendanceSheets();
      await refreshAttendances({ course: course.value._id });
    } catch (e) {
      console.error(e);
      if (e.status === 403 && e.data.message) NotifyNegative(e.data.message);
      else NotifyNegative('Erreur lors de l\'édition de la feuille d\'émargement.');
    } finally {
      modalLoading.value = false;
    }
  };

  const updateAttendanceSheet = () => {
    if (!canUpdate.value) return NotifyNegative('Impossible d\'éditer la feuille d\'émargement.');

    v$.value.editedAttendanceSheet.$touch();
    if (v$.value.editedAttendanceSheet.$error) return NotifyWarning('Champs(s) invalide(s)');

    const { slots, _id } = editedAttendanceSheet.value;
    const savedSheet = attendanceSheets.value.find(as => as._id === _id);
    const removedSlotIds = (savedSheet?.slots || [])
      .map(s => s._id)
      .filter(slotId => !slots.includes(slotId));

    if (!removedSlotIds.length) return submitAttendanceSheetUpdate(slots, false);

    const hasSlotLinkedToOtherSheet = removedSlotIds
      .some(slotId => attendanceSheets.value
        .some(as => as._id !== _id && (as.slots || []).some(s => s._id === slotId)));
    const otherSheetWarning = hasSlotLinkedToOtherSheet
      ? ' (attention, au moins un des émargements concernés est aussi présent dans une autre feuille d\'émargement)'
      : '';
    const attendancesMessage = `Supprimer les émargements associés aux créneaux retirés${otherSheetWarning}`;

    return $q.dialog({
      title: 'Confirmation',
      message: 'Êtes-vous sûr(e) de vouloir modifier cette feuille d\'émargement&nbsp;?',
      html: true,
      ok: true,
      options: {
        type: 'checkbox',
        model: [],
        items: [{ label: attendancesMessage, value: true }],
        size: '32px',
        class: 'text-14',
      },
      cancel: 'Annuler',
    }).onOk(value => submitAttendanceSheetUpdate(slots, !!value && value[0]))
      .onCancel(() => NotifyPositive('Modification annulée.'));
  };

  const slotInAttendanceSheet = computed(() => {
    if (!isSingleCourse.value || isClientInterface) return {};
    const slotIds = course.value.slots
      .filter(s => s.startDate && CompaniDate(s.startDate).isBefore(CompaniDate()) && !s.missingAttendances.length)
      .map(s => s._id);
    return slotIds.reduce((acc, value) => {
      const slotSignatures = formattedAttendanceSheets.value
        .filter(as => as.slots && as.slots.some(s => s._id === value))
        .map(as => as.slots.find(s => s._id === value));
      if (!slotSignatures.length) acc[value] = MISSING;
      else if (slotSignatures.every(s => !s.trainerSignature) || slotSignatures.every(s => s.traineesSignature)) {
        acc[value] = COMPLETED;
      } else acc[value] = IN_PROGRESS;
      return acc;
    }, {});
  });

  const resetAttendanceSheetEditionModal = () => {
    v$.value.editedAttendanceSheet.$reset();
    editedAttendanceSheet.value = { _id: '', slots: [], trainee: {} };
    editionSlotsGroupedByStep.value = {};
  };

  return {
    // Data
    attendanceSheetTableLoading,
    attendanceSheetAdditionModal,
    attendanceSheets,
    newAttendanceSheet,
    attendanceSheetColumns,
    attendanceSheetEditionModal,
    editedAttendanceSheet,
    stepsById,
    // Computed
    attendanceSheetVisibleColumns,
    formattedAttendanceSheets,
    notLinkedSlotOptions,
    editionSlotsGroupedByStep,
    isSingleCourse,
    slotInAttendanceSheet,
    // Methods
    disableSheetDeletion,
    disableSheetEdition,
    refreshAttendanceSheets,
    openAttendanceSheetAdditionModal,
    resetAttendanceSheetAdditionModal,
    addAttendanceSheet,
    validateAttendanceSheetDeletion,
    deleteAttendanceSheet,
    openAttendanceSheetEditionModal,
    updateAttendanceSheet,
    resetAttendanceSheetEditionModal,
    validateAttendanceSheetGeneration,
    // Validations
    attendanceSheetValidations: v$,
  };
};

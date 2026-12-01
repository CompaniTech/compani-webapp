import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { useQuasar } from 'quasar';
import get from 'lodash/get';
import has from 'lodash/has';
import set from 'lodash/set';
import pick from 'lodash/pick';
import unset from 'lodash/unset';
import uniqBy from 'lodash/uniqBy';
import { subject } from '@casl/ability';
import useVuelidate from '@vuelidate/core';
import { required, requiredIf } from '@vuelidate/validators';
import CourseSlots from '@api/CourseSlots';
import { NotifyNegative, NotifyWarning, NotifyPositive } from '@components/popup/notify';
import { useCourses } from '@composables/courses';
import { useValidations } from '@composables/validations';
import { ON_SITE, REMOTE, HH_MM, SINGLE, VENDOR_ADMIN, TRAINING_ORGANISATION_MANAGER } from '@data/constants';
import { defineAbilitiesForCourse } from '@helpers/ability';
import { formatAndSortIdentityOptions } from '@helpers/utils';
import {
  frAddress,
  minDate,
  maxDate,
  urlAddress,
  validHour,
  strictMinHour,
  strictPositiveNumber,
  integerNumber,
} from '@helpers/vuelidateCustomVal';
import CompaniDate from '@helpers/dates/companiDates';

export const useCourseSlots = (course, emit) => {
  const $store = useStore();
  const $q = useQuasar();

  const slotCreationLoading = ref(false);
  const modalLoading = ref(false);
  const editedCourseSlot = ref({});
  const editionModal = ref(false);
  const isOnlySlot = ref(false);
  const isPlannedSlot = ref(false);
  const multipleSlotCreationModal = ref(false);
  const csvUploadModal = ref(false);
  const csvLoading = ref(false);
  const csv = ref(null);
  const slotsToAdd = ref({ course: course.value._id, step: '', quantity: 1 });
  const constraints = `
    <ul class="text-14">
      <li>La colonne <span class="text-weight-bold">step</span> (étape) doit correspondre exactement au nom d'une
        étape de la formation.</li>
      <li><span class="text-weight-bold">startDate</span> et <span class="text-weight-bold">endDate</span> (date de
        début et fin) sont obligatoires, au format date (AAAA-MM-JJTHH:MM:SS) et doivent être le même jour.</li>
      <li><span class="text-weight-bold">address</span> (adresse postale pour le présentiel) ou
        <span class="text-weight-bold">meetingLink</span> (lien de visio pour le  distanciel) sont optionnels et
        mutuellement exclusifs : utilisez le bon champ selon le type de l'étape.</li>
      <li><span class="text-weight-bold">trainers</span> (intervenants rattachés au créneau) est obligatoire : un ou
        plusieurs emails d'intervenants déjà rattachés à la formation, séparés par
        <span class="text-weight-bold">/</span>.</li>
      <li><span class="text-weight-bold">trainees</span> (apprenants concernés par le créneau) est optionnel : un ou
        plusieurs emails d'apprenants déjà inscrits à la formation, séparés par
        <span class="text-weight-bold">/</span>.</li>
      <li>Les créneaux ne doivent pas se chevaucher entre eux, ni avec les créneaux déjà existants de la
        formation.</li>
    </ul>
  `;

  const { isVendorInterface } = useCourses();
  const { waitForFormValidation } = useValidations();

  const loggedUser = computed(() => $store.state.main.loggedUser);

  const traineeOptions = computed(() => formatAndSortIdentityOptions(course.value.trainees));

  const trainerOptions = computed(() => formatAndSortIdentityOptions(course.value.trainers));

  const addressOptions = computed(() => {
    const addresses = uniqBy(course.value.slots.filter(s => !!s.address).map(slot => slot.address), 'fullAddress');
    return addresses.map(a => ({
      label: a.fullAddress,
      fullAddress: a.fullAddress,
      value: a.fullAddress,
      street: a.street,
      zipCode: a.zipCode,
      city: a.city,
      location: a.location,
    }));
  });

  const stepTypes = computed(() => course.value.subProgram.steps.map(step => ({ value: step._id, type: step.type })));

  const canCreateSlot = computed(() => {
    const ability = defineAbilitiesForCourse(pick(loggedUser.value, ['role']));

    return ability.can('create', subject('Course', course.value), 'slot');
  });

  const canUpdateConcernedTrainees = computed(() => {
    if (!course.value.trainees.length) return false;

    const ability = defineAbilitiesForCourse(pick(loggedUser.value, ['role']));

    return ability.can('update', subject('Course', course.value), 'concerned_trainees');
  });

  const canUpdateSlotTrainers = computed(() => {
    if (!course.value.trainers.length) return false;

    const ability = defineAbilitiesForCourse(pick(loggedUser.value, ['role']));
    return ability.can('update', subject('Course', course.value), 'slot_trainers');
  });

  const loggedUserIsCourseTrainer = computed(() => course.value.trainers
    .map(t => t._id).includes(loggedUser.value._id));

  const rules = computed(() => ({
    editedCourseSlot: {
      address: {
        zipCode: { required: requiredIf(get(editedCourseSlot.value, 'address.fullAddress')) },
        street: { required: requiredIf(get(editedCourseSlot.value, 'address.fullAddress')) },
        city: { required: requiredIf(get(editedCourseSlot.value, 'address.fullAddress')) },
        fullAddress: { frAddress },
      },
      meetingLink: { urlAddress },
      dates: {
        startDate: { required },
        startHour: { required, validHour },
        endHour: {
          required,
          validHour,
          strictMinHour: strictMinHour(get(editedCourseSlot.value, 'dates.startHour')),
        },
        endDate: {
          required,
          ...(!!get(editedCourseSlot.value, 'dates.startDate') && {
            maxDate: maxDate(CompaniDate(editedCourseSlot.value.dates.startDate).endOf('day').toISO()),
            minDate: minDate(editedCourseSlot.value.dates.startDate),
          }),
        },
      },
      trainers: { required },
    },
    slotsToAdd: { quantity: { required, strictPositiveNumber, integerNumber } },
    csv: { required },
  }));

  const v$ = useVuelidate(rules, { editedCourseSlot, slotsToAdd, csv });

  const isOnlySlotOfStep = stepId => [...course.value.slots, ...course.value.slotsToPlan]
    .filter(s => s.step === stepId).length === 1;

  const getDefaultDate = (slot) => {
    if (course.value.type === SINGLE && !has(slot, 'startDate')) {
      return {
        startDate: CompaniDate().set({ hour: 14, minute: 0, seconds: 0, milliseconds: 0 }).toISO(),
        endDate: CompaniDate().set({ hour: 15, minute: 0, seconds: 0, milliseconds: 0 }).toISO(),
      };
    }
    if (has(slot, 'startDate')) return pick(slot, ['startDate', 'endDate']);

    return {
      startDate: CompaniDate().set({ hour: 9, minute: 0, seconds: 0, milliseconds: 0 }).toISO(),
      endDate: CompaniDate().set({ hour: 12, minute: 30, seconds: 0, milliseconds: 0 }).toISO(),
    };
  };

  const openEditionModal = (slot) => {
    if (course.value.archivedAt) {
      return NotifyWarning('Vous ne pouvez pas éditer un créneau d\'une formation archivée.');
    }

    if (!course.value.trainers.length || !course.value.trainers[0]._id) {
      return NotifyWarning('Vous ne pouvez pas planifier un créneau pour une formation sans intervenant.');
    }

    if (!(slot.trainers || []).length && course.value.trainers.length > 1 && !canUpdateSlotTrainers.value) {
      return NotifyWarning('Vous ne pouvez pas créer de créneaux sur cette formation.');
    }
    const isROFOrAdmin = [TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN]
      .includes(get(loggedUser.value, 'role.vendor.name'));
    const isCourseTrainerAuthorized = (loggedUserIsCourseTrainer.value &&
      (!slot.trainers || slot.trainers.map(t => t._id).includes(loggedUser.value._id)));

    if (isVendorInterface && !(isROFOrAdmin || isCourseTrainerAuthorized)) {
      return NotifyWarning('Vous ne pouvez pas éditer un créneau auquel vous n\'êtes pas rattaché.');
    }

    const defaultDate = getDefaultDate(slot);

    editedCourseSlot.value = {
      _id: slot._id,
      dates: {
        ...defaultDate,
        startHour: CompaniDate(defaultDate.startDate).format(HH_MM),
        endHour: CompaniDate(defaultDate.endDate).format(HH_MM),
      },
      address: {},
      meetingLink: get(slot, 'meetingLink') || '',
      step: slot.step,
      ...slot.trainees && { trainees: slot.trainees },
      hasDates: has(slot, 'startDate'),
    };

    if (slot.trainers) editedCourseSlot.value.trainers = slot.trainers.map(t => t._id);
    else if (course.value.trainers.length === 1 && !!course.value.trainers[0]._id) {
      editedCourseSlot.value.trainers = [course.value.trainers[0]._id];
    } else if (canUpdateSlotTrainers.value && loggedUserIsCourseTrainer.value) {
      editedCourseSlot.value.trainers = [loggedUser.value._id];
    }

    if (slot.address) editedCourseSlot.value.address = { ...slot.address };
    else if (addressOptions.value.length === 1) {
      editedCourseSlot.value.address = pick(
        addressOptions.value[0],
        ['fullAddress', 'street', 'city', 'zipCode', 'location']
      );
    }
    isOnlySlot.value = isOnlySlotOfStep(slot.step);
    isPlannedSlot.value = has(slot, 'startDate');
    editionModal.value = true;
  };

  const resetEditionModal = (shouldRefresh) => {
    editedCourseSlot.value = {};
    v$.value.editedCourseSlot.$reset();
    isOnlySlot.value = false;
    isPlannedSlot.value = false;
    if (shouldRefresh) emit('refresh');
  };

  const formatEditionPayload = (courseSlot) => {
    const stepType = stepTypes.value.find(item => item.value === courseSlot.step).type;

    const startHour = CompaniDate(courseSlot.dates.startHour, 'HH:mm');
    const endHour = CompaniDate(courseSlot.dates.endHour, 'HH:mm');
    const canEditSlotTrainers = courseSlot.trainers &&
      (canUpdateSlotTrainers.value || course.value.trainers.length === 1);

    return {
      startDate: CompaniDate(courseSlot.dates.startDate).set(startHour.getUnits(['hour', 'minute'])).toISO(),
      endDate: CompaniDate(courseSlot.dates.endDate).set(endHour.getUnits(['hour', 'minute'])).toISO(),
      ...(stepType === ON_SITE && get(courseSlot, 'address.fullAddress') && { address: courseSlot.address }),
      ...(stepType === REMOTE && courseSlot.meetingLink && { meetingLink: courseSlot.meetingLink }),
      ...courseSlot.wholeDay && { wholeDay: true },
      ...(canEditSlotTrainers && { trainers: courseSlot.trainers }),
    };
  };

  const updateCourseSlot = async () => {
    try {
      v$.value.editedCourseSlot.$touch();
      const isValid = await waitForFormValidation(v$.value.editedCourseSlot);
      if (!isValid) return NotifyWarning('Champ(s) invalide(s).');

      modalLoading.value = true;
      const payload = formatEditionPayload(editedCourseSlot.value);
      await CourseSlots.update(editedCourseSlot.value._id, payload);
      NotifyPositive('Créneau modifié.');

      editionModal.value = false;
      emit('refresh');
    } catch (e) {
      console.error(e);
      if ([403, 409].includes(e.status) && e.data.message) return NotifyNegative(e.data.message);
      NotifyNegative('Erreur lors de la modification du créneau.');
    } finally {
      modalLoading.value = false;
    }
  };

  const deleteCourseSlot = async (slotId) => {
    try {
      modalLoading.value = true;
      await CourseSlots.delete(slotId);
      emit('refresh');
      NotifyPositive('Créneau supprimé');
      editionModal.value = false;
    } catch (e) {
      console.error(e);
      if (e.data.statusCode === 409) return NotifyWarning('Créneau émargé : impossible de le supprimer.');
      if (e.data.statusCode === 403) return NotifyWarning('Seul créneau de l\'étape : impossible de le supprimer.');
      NotifyNegative('Erreur lors de la suppression du créneau.');
    } finally {
      modalLoading.value = false;
    }
  };

  const unplanSlot = async (slotId) => {
    try {
      modalLoading.value = true;
      await CourseSlots.update(slotId, { startDate: '', endDate: '' });
      emit('refresh');
      NotifyPositive('Dates supprimées.');
      editionModal.value = false;
    } catch (e) {
      console.error(e);
      if (e.status === 403) return NotifyNegative(e.data.message);
      NotifyNegative('Erreur lors de la suppression des dates.');
    } finally {
      modalLoading.value = false;
    }
  };

  const setCourseSlot = (payload) => {
    const { path, value } = payload;
    if (path === 'trainees' && Array.isArray(value) && value.length === 0) {
      unset(editedCourseSlot.value, path);
      return;
    }
    set(editedCourseSlot.value, path, value);
  };

  const openMultipleSlotCreationModal = (stepId) => {
    if (course.value.archivedAt) {
      return NotifyWarning('Vous ne pouvez pas ajouter de créneaux à une formation archivée.');
    }
    set(slotsToAdd.value, 'step', stepId);
    multipleSlotCreationModal.value = true;
  };

  const createCourseSlots = async () => {
    try {
      v$.value.slotsToAdd.$touch();
      if (v$.value.slotsToAdd.$error) return NotifyWarning('Champ invalide');

      slotCreationLoading.value = true;
      await CourseSlots.create(slotsToAdd.value);

      multipleSlotCreationModal.value = false;
      const message = slotsToAdd.value.quantity > 1 ? 'Créneaux à planifier ajoutés.' : 'Créneau à planifier ajouté.';
      NotifyPositive(message);

      emit('refresh');
    } catch (e) {
      console.error(e);

      const message = slotsToAdd.value.quantity > 1
        ? 'Erreur lors de l\'ajout des créneaux à planifier.'
        : 'Erreur lors de l\'ajout du créneau à planifier.';
      NotifyNegative(message);
    } finally {
      slotCreationLoading.value = false;
    }
  };

  const resetCreationModal = () => {
    slotsToAdd.value = { course: course.value._id, step: '', quantity: 1 };
    v$.value.slotsToAdd.$reset();
  };

  const openSlotsCsvUploadModal = () => {
    if (course.value.archivedAt) {
      return NotifyWarning('Vous ne pouvez pas importer de créneaux pour une formation archivée.');
    }
    if (!course.value.trainers.length) {
      return NotifyWarning('Vous ne pouvez pas importer de créneaux pour une formation sans intervenant.');
    }
    csvUploadModal.value = true;
  };

  const resetCsvUploadModal = () => {
    v$.value.csv.$reset();
    csv.value = null;
  };

  const uploadSlotsCsv = async () => {
    try {
      v$.value.csv.$touch();
      if (v$.value.csv.$error) return NotifyWarning('Champ(s) invalide(s)');

      csvLoading.value = true;
      const form = new FormData();
      form.append('course', course.value._id);
      form.append('file', csv.value);
      await CourseSlots.uploadCsv(form);

      csvUploadModal.value = false;
      NotifyPositive('Créneaux importés.');
      emit('refresh');
    } catch (e) {
      console.error(e);
      if ([403, 400].includes(e.status) && e.data?.message) return NotifyNegative(e.data.message);
      NotifyNegative('Erreur lors de l\'import des créneaux.');

      if (!e.data?.errorsBySlot) return;

      const { errorsBySlot } = e.data;
      const message = Object.entries(errorsBySlot)
        .map(([key, values]) => `<li><span class="text-weight-bold">${key}</span> : ${values.join(', ')}</li>`)
        .join('<br>');
      $q.dialog({
        title: 'L\'import des créneaux a échoué',
        message: `<ul class="text-14">${message}</ul>`,
        html: true,
        ok: 'ok',
      });
    } finally {
      csvLoading.value = false;
    }
  };

  return {
    // Data
    slotCreationLoading,
    modalLoading,
    editedCourseSlot,
    editionModal,
    isOnlySlot,
    isPlannedSlot,
    multipleSlotCreationModal,
    csvUploadModal,
    csvLoading,
    csv,
    slotsToAdd,
    constraints,
    // Computed
    traineeOptions,
    trainerOptions,
    addressOptions,
    stepTypes,
    canCreateSlot,
    canUpdateConcernedTrainees,
    canUpdateSlotTrainers,
    // Methods
    openEditionModal,
    resetEditionModal,
    updateCourseSlot,
    deleteCourseSlot,
    unplanSlot,
    setCourseSlot,
    openMultipleSlotCreationModal,
    createCourseSlots,
    resetCreationModal,
    openSlotsCsvUploadModal,
    resetCsvUploadModal,
    uploadSlotsCsv,
    // Validations
    courseSlotValidations: v$,
  };
};

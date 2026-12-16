import { ref, computed } from 'vue';
import { useStore } from 'vuex';
import get from 'lodash/get';
import isEmpty from 'lodash/isEmpty';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import Attendances from '@api/Attendances';
import Holdings from '@api/Holdings';
import Users from '@api/Users';
import { COURSE, INTRA, INTRA_HOLDING, PRESENT, MISSING } from '@data/constants';
import { sortStrings, formatAndSortIdentityOptions } from '@helpers/utils';
import { minArrayLength } from '@helpers/vuelidateCustomVal';
import { NotifyPositive, NotifyNegative, NotifyWarning } from '@components/popup/notify';

export const useAttendances = (course, isClientInterface, canUpdate, loggedUser, modalLoading) => {
  const $store = useStore();

  const attendances = ref([]);
  const traineeAdditionModal = ref(false);
  const newTraineeAttendance = ref({ trainee: '', attendances: [] });
  const potentialTrainees = ref([]);
  const loading = ref(false);

  const attendanceRules = computed(() => ({
    newTraineeAttendance: { trainee: { required }, attendances: { minArrayLength: minArrayLength(1) } },
  }));

  const v$ = useVuelidate(attendanceRules, { newTraineeAttendance });

  const unsubscribedTrainees = computed(() => {
    const traineesId = course.value.trainees.map(trainee => trainee._id);

    const unsubscribedTraineesId = [...new Set(attendances.value
      .filter(a => (!traineesId.includes(a.trainee)))
      .map(a => a.trainee))];

    if (!unsubscribedTraineesId.length) return [];

    return unsubscribedTraineesId
      .reduce((acc, traineeId) => {
        const trainee = potentialTrainees.value.find(t => (t._id === traineeId));
        if (trainee) acc.push({ ...trainee, company: trainee.company._id, external: true });

        return acc;
      }, [])
      .sort((a, b) => sortStrings(a.identity.lastname, b.identity.lastname));
  });

  const traineesWithAttendance = computed(() => ([...course.value.trainees, ...unsubscribedTrainees.value]));

  const courseHasSlot = computed(() => course.value.slots.length);

  const isTraineeAttendingAllSlots = (traineeId, slotIds) => !!slotIds.length &&
      slotIds.every(slotId => attendances.value.some(a => a.trainee === traineeId && a.courseSlot === slotId));

  const traineeFilterOptions = computed(() => {
    const formattedTrainees = formatAndSortIdentityOptions(potentialTrainees.value);

    const registeredTraineeIds = course.value.trainees.map(t => t._id);
    const slotIds = course.value.slots.map(s => s._id);

    return formattedTrainees
      .filter(trainee => !registeredTraineeIds.includes(trainee.value))
      .map(trainee => ({ ...trainee, disable: isTraineeAttendingAllSlots(trainee.value, slotIds) }));
  });

  const disableCheckbox = computed(() => loading.value || !canUpdate.value || !!course.value.archivedAt);

  const getPotentialTrainees = async () => {
    try {
      let companies = [];
      const courseCompanyIds = course.value.companies.map(c => c._id);
      if (isClientInterface) {
        if (course.value.type === INTRA) companies = courseCompanyIds;
        else if (get(loggedUser.value, 'role.holding')) {
          const holdingCompanies = get(loggedUser.value, 'holding.companies');
          if (course.value.type === INTRA_HOLDING) companies = holdingCompanies;
          else companies = courseCompanyIds.filter(c => holdingCompanies.includes(c));
        } else {
          companies = [get(loggedUser.value, 'company._id')];
        }
      } else if (course.value.type === INTRA_HOLDING) {
        const holding = await Holdings.getById(course.value.holding);
        companies = holding.companies.map(c => c._id);
      } else {
        companies = courseCompanyIds;
      }

      potentialTrainees.value = !isEmpty(companies)
        ? Object.freeze(await Users.learnerList({ companies, action: COURSE }))
        : [];
    } catch (error) {
      potentialTrainees.value = [];
      console.error(error);
    }
  };

  const attendanceCheckboxValue = (traineeId, slotId, status) => {
    if (attendances.value.length) {
      return !!attendances.value.find(a => a.status === status && a.trainee === traineeId && a.courseSlot === slotId);
    }
    return false;
  };

  const refreshAttendances = async (query) => {
    try {
      loading.value = true;
      if (!courseHasSlot.value) return;

      const updatedCourseSlot = await Attendances.list(query);

      attendances.value = query.courseSlot
        ? [...attendances.value.filter(a => a.courseSlot !== query.courseSlot), ...updatedCourseSlot]
        : updatedCourseSlot;
      NotifyPositive('Liste mise à jour.');
    } catch (e) {
      console.error(e);
      attendances.value = [];
      NotifyNegative('Erreur lors de la mise à jour des émargements.');
    } finally {
      loading.value = false;
    }
  };

  const updateAttendanceCheckbox = async (traineeId, slotId, isUnsubscribed) => {
    try {
      if (!canUpdate.value) {
        NotifyNegative('Impossible de modifier l\'émargement.');
        return false;
      }

      loading.value = true;
      if (attendanceCheckboxValue(traineeId, slotId, PRESENT)) {
        if (isUnsubscribed) await Attendances.delete({ trainee: traineeId, courseSlot: slotId });
        else await Attendances.update({ trainee: traineeId, courseSlot: slotId });
      } else if (attendanceCheckboxValue(traineeId, slotId, MISSING)) {
        await Attendances.delete({ trainee: traineeId, courseSlot: slotId });
      } else {
        await Attendances.create({ trainee: traineeId, courseSlot: slotId });
      }

      await refreshAttendances({ courseSlot: slotId });
      await $store.dispatch('course/fetchCourse', { courseId: course.value._id });
      return true;
    } catch (e) {
      console.error(e);
      if (e.status === 403 && e.data.message) NotifyNegative(e.data.message);
      else NotifyNegative('Erreur lors de la modification de l\'émargement.');
      return false;
    } finally {
      loading.value = false;
    }
  };

  const addTrainee = async () => {
    try {
      if (!canUpdate.value) return NotifyNegative('Impossible d\'ajouter un·e participant·e.');

      v$.value.newTraineeAttendance.$touch();
      if (v$.value.newTraineeAttendance.$error) return NotifyWarning('Champs invalides');
      modalLoading.value = true;
      const promises = await Promise.all(newTraineeAttendance.value.attendances
        .map(s => updateAttendanceCheckbox(newTraineeAttendance.value.trainee, s)));
      traineeAdditionModal.value = false;
      if (promises.some(p => !!p)) NotifyPositive('Participant·e ajouté·e.');
    } catch (e) {
      console.error(e);
      NotifyNegative('Erreur lors de l\'ajout du/de la participant·e.');
    } finally {
      modalLoading.value = false;
    }
  };

  const resetNewTraineeAttendance = () => {
    v$.value.newTraineeAttendance.$reset();
    newTraineeAttendance.value = { trainee: '', attendances: [] };
  };

  const openTraineeAttendanceAdditionModal = (slotId = '') => {
    if (course.value.archivedAt) {
      return NotifyWarning('Vous ne pouvez pas ajouter un·e participant·e à une formation archivée.');
    }

    if (slotId) newTraineeAttendance.value.attendances = [slotId];
    traineeAdditionModal.value = true;
  };

  const slotCheckboxValue = (slotId, trainees, status) => {
    const concernedTrainees = trainees || course.value.trainees.map(t => t._id);
    const attendancesForRegisteredLearners = attendances.value.filter(a => a.status === status &&
      a.courseSlot === slotId && concernedTrainees.some(t => t === a.trainee));

    return attendancesForRegisteredLearners.length === concernedTrainees.length;
  };

  const updateSlotCheckbox = async (slotId, trainees) => {
    try {
      loading.value = true;
      if (!canUpdate.value) return NotifyNegative('Impossible d\'ajouter un·e participant·e.');
      if (slotCheckboxValue(slotId, trainees, PRESENT)) await Attendances.update({ courseSlot: slotId });
      else if (slotCheckboxValue(slotId, trainees, MISSING)) await Attendances.delete({ courseSlot: slotId });
      else await Attendances.create({ courseSlot: slotId });

      await refreshAttendances({ courseSlot: slotId });
      await $store.dispatch('course/fetchCourse', { courseId: course.value._id });
    } catch (e) {
      console.error(e);
      if (e.status === 403 && e.data.message) NotifyNegative(e.data.message);
      else NotifyNegative('Erreur lors de la modification de l\'émargement.');
    } finally {
      loading.value = false;
    }
  };

  return {
    // Data
    attendances,
    traineeAdditionModal,
    newTraineeAttendance,
    // Computed
    traineesWithAttendance,
    traineeFilterOptions,
    disableCheckbox,
    // Methods
    getPotentialTrainees,
    refreshAttendances,
    updateAttendanceCheckbox,
    addTrainee,
    resetNewTraineeAttendance,
    openTraineeAttendanceAdditionModal,
    updateSlotCheckbox,
    // Validations
    attendanceValidations: v$,
  };
};

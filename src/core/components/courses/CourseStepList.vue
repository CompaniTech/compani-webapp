<template>
  <div class="q-mt-lg q-mb-xl">
    <q-card class="q-pa-lg">
      <div class="row items-center justify-between no-wrap">
        <div class="row items-center no-wrap">
          <q-btn outline dense square class="chevron-btn" :icon="isExpanded ? 'arrow_drop_down' : 'arrow_right'"
            @click="isExpanded = !isExpanded" />
          <p class="q-mb-none q-ml-md">
            <span class="text-weight-bold">Créneaux et émargements · par étape</span>
            <span v-if="isSingleCourse && absences.total" class="text-14 text-copper-grey-500 q-ml-md">
              Absences : {{ absences.currentMonth }} ce mois · {{ absences.total }} au total
            </span>
          </p>
        </div>
        <ni-button v-if="isRofOrVendorAdmin && isVendorInterface" label="Importer des créneaux" color="primary"
          icon="upload" :disable="loading" @click="openSlotsCsvUploadModal" />
      </div>
      <q-slide-transition>
        <div v-show="isExpanded" class="q-mt-md">
          <q-item v-if="!isSingleCourse" class="slot-summary q-mb-md">
            <q-item-section side>
              <q-icon color="copper-grey-700" size="xl" :name="slotSummary.icon" />
            </q-item-section>
            <q-item-section>
              <div class="text-weight-bold">{{ slotSummary.title }}</div>
              <div class="slot-summary-subtitle">{{ slotSummary.subtitle }}</div>
            </q-item-section>
          </q-item>
          <div v-if="!areAttendancesLoaded" class="relative-position steps-loading">
            <q-inner-loading showing>
              <q-spinner-facebook size="30px" color="primary" />
            </q-inner-loading>
          </div>
          <template v-else>
            <template v-for="step in displayedSteps" :key="step._id">
              <step-card v-if="step.type === E_LEARNING" :title="step.name" :step-type="step.type"
                :index="getStepIndex(step)" />
              <live-step-card v-else :step="step" :course="course" :index="getStepIndex(step)"
                :slots="slotsByStep[step._id]" :attendances="attendances" :trainees="traineesWithAttendance"
                :slot-in-attendance-sheet="slotInAttendanceSheet" :can-create-slot="canCreateSlot"
                :can-edit="canEditSlots" :can-update-attendances="canUpdate" :logged-trainer-id="loggedTrainerId"
                :disable-checkbox="disableCheckbox" @add-slots="openMultipleSlotCreationModal"
                @open-slot-edition="openEditionModal" @update-attendance="updateAttendanceCheckbox"
                @update-slot-attendance="updateSlotCheckbox"
                @add-unsubscribed-trainee="openTraineeAttendanceAdditionModal" />
            </template>
          </template>
          <elearning-step-card v-if="isSingleCourse && hasElearningStep" :learner="learners[0]" />
        </div>
      </q-slide-transition>
    </q-card>

    <slot-edition-modal v-model="editionModal" :edited-course-slot="editedCourseSlot" :step-types="stepTypes"
      :validations="courseSlotValidations.editedCourseSlot" @hide="resetEditionModal" :loading="slotModalLoading"
      @delete="deleteCourseSlot" @submit="updateCourseSlot" @update="setCourseSlot" :is-only-slot="isOnlySlot"
      :is-planned-slot="isPlannedSlot" @unplan-slot="unplanSlot" :can-create-slot="canCreateSlot"
      :trainee-options="traineeOptions" :can-update-concerned-trainees="canUpdateConcernedTrainees"
      :trainer-options="trainerOptions" :can-update-slot-trainers="canUpdateSlotTrainers"
      :address-options="addressOptions" />

    <multiple-slot-creation-modal v-model="multipleSlotCreationModal" v-model:slots-to-add="slotsToAdd"
      @hide="resetCreationModal" @submit="createCourseSlots" :validations="courseSlotValidations.slotsToAdd"
      :loading="slotCreationLoading" />

    <trainee-attendance-creation-modal v-model="traineeAdditionModal" :course="course"
      @hide="resetNewTraineeAttendance" :loading="attendanceModalLoading"
      :validation="attendanceValidations.newTraineeAttendance" :trainee-filter-options="traineeFilterOptions"
      v-model:new-trainee-attendance="newTraineeAttendance" :trainees="traineesWithAttendance" @submit="addTrainee"
      :logged-trainer-id="loggedTrainerId" :attendances="attendances" />

    <upload-csv-modal v-model="csvUploadModal" @hide="resetCsvUploadModal" @submit="uploadSlotsCsv"
      v-model:csv="csv" :loading="csvLoading" :validations="courseSlotValidations.csv" :constraints="constraints" />
  </div>
</template>

<script>
import { computed, ref, toRefs, watch } from 'vue';
import { useStore } from 'vuex';
import get from 'lodash/get';
import groupBy from 'lodash/groupBy';
import Button from '@components/Button';
import StepCard from '@components/courses/StepCard';
import LiveStepCard from '@components/courses/LiveStepCard';
import ElearningStepCard from '@components/courses/ElearningStepCard';
import SlotEditionModal from '@components/courses/SlotEditionModal';
import MultipleSlotCreationModal from '@components/courses/MultipleSlotCreationModal';
import UploadCsvModal from '@components/courses/UploadCsvModal';
import TraineeAttendanceCreationModal from '@components/table/TraineeAttendanceCreationModal';
import {
  DAY_MONTH_YEAR,
  E_LEARNING,
  INTER_B2B,
  MISSING,
  SHORT_DURATION_H_MM,
  SINGLE,
  TRAINER,
} from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { ascendingSort, getISOTotalDuration } from '@helpers/dates/utils';
import { formatQuantity } from '@helpers/utils';
import { useCourses } from '@composables/courses';
import { useCourseSlots } from '@composables/courseSlots';
import { useAttendances } from '@composables/attendances';

export default {
  name: 'CourseStepList',
  components: {
    'ni-button': Button,
    'step-card': StepCard,
    'live-step-card': LiveStepCard,
    'elearning-step-card': ElearningStepCard,
    'slot-edition-modal': SlotEditionModal,
    'multiple-slot-creation-modal': MultipleSlotCreationModal,
    'upload-csv-modal': UploadCsvModal,
    'trainee-attendance-creation-modal': TraineeAttendanceCreationModal,
  },
  props: {
    course: { type: Object, required: true },
    isRofOrVendorAdmin: { type: Boolean, default: false },
    canUpdate: { type: Boolean, default: false },
    slotInAttendanceSheet: { type: Object, default: () => ({}) },
    learners: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
  },
  emits: ['refresh', 'update:attendances'],
  setup (props, { emit }) {
    const { course, canUpdate } = toRefs(props);
    const $store = useStore();

    const attendanceModalLoading = ref(false);
    const areAttendancesLoaded = ref(false);
    const isExpanded = ref(true);

    const loggedUser = computed(() => $store.state.main.loggedUser);

    const { isClientInterface, isVendorInterface, isSingleCourse } = useCourses(course);

    const loggedUserIsCourseTrainer = computed(() => get(loggedUser.value, 'role.vendor.name') === TRAINER &&
      course.value.trainers.some(trainer => trainer._id === loggedUser.value._id));

    const loggedTrainerId = computed(() => (loggedUserIsCourseTrainer.value ? loggedUser.value._id : ''));

    const canEditSlots = computed(() => !(isClientInterface && [INTER_B2B, SINGLE].includes(course.value.type)));

    const {
      slotCreationLoading,
      modalLoading: slotModalLoading,
      editedCourseSlot,
      editionModal,
      isOnlySlot,
      isPlannedSlot,
      multipleSlotCreationModal,
      slotsToAdd,
      csvUploadModal,
      csvLoading,
      csv,
      constraints,
      traineeOptions,
      trainerOptions,
      addressOptions,
      stepTypes,
      canCreateSlot,
      canUpdateConcernedTrainees,
      canUpdateSlotTrainers,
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
      courseSlotValidations,
    } = useCourseSlots(course, emit);

    const {
      attendances,
      traineeAdditionModal,
      newTraineeAttendance,
      traineesWithAttendance,
      traineeFilterOptions,
      disableCheckbox,
      getPotentialTrainees,
      refreshAttendances,
      updateAttendanceCheckbox,
      updateSlotCheckbox,
      addTrainee,
      resetNewTraineeAttendance,
      openTraineeAttendanceAdditionModal,
      attendanceValidations,
    } = useAttendances(course, isClientInterface, canUpdate, loggedUser, attendanceModalLoading);

    const displayedSteps = computed(() => (isSingleCourse.value
      ? course.value.subProgram.steps.filter(step => step.type !== E_LEARNING)
      : course.value.subProgram.steps));

    const hasElearningStep = computed(() => course.value.subProgram.steps.some(step => step.type === E_LEARNING));

    const getStepIndex = step => course.value.subProgram.steps.findIndex(s => s._id === step._id);

    const slotsByStep = computed(() => groupBy([...course.value.slots, ...course.value.slotsToPlan], 'step'));

    const slotSummary = computed(() => {
      const slotsToPlanLength = course.value.slotsToPlan.length;
      const slotDates = [...new Set(course.value.slots.map(slot => CompaniDate(slot.startDate).startOf('day').toISO()))]
        .sort(ascendingSort);

      const totalDate = slotsToPlanLength + slotDates.length;
      if (!totalDate) return { title: 'Pas de date prévue', subtitle: '', icon: 'mdi-calendar-remove' };

      const slotsWithStep = course.value.slots
        .map(slot => ({ ...slot, step: course.value.subProgram.steps.find(s => s._id === slot.step) }));
      const duration = CompaniDuration(getISOTotalDuration(slotsWithStep)).format(SHORT_DURATION_H_MM);
      const slotsToPlanTitle = slotsToPlanLength ? ` dont ${slotsToPlanLength} à planifier, ` : '';
      const subtitle = slotDates.length
        ? `du ${CompaniDate(slotDates[0]).format(DAY_MONTH_YEAR)} au `
          + `${CompaniDate(slotDates[slotDates.length - 1]).format(DAY_MONTH_YEAR)}`
        : '';

      return {
        title: `${formatQuantity('date', totalDate)}, ${slotsToPlanTitle}${duration}`,
        subtitle,
        icon: 'mdi-calendar-range',
      };
    });

    const absences = computed(() => {
      const now = CompaniDate();
      const missingSlotIds = attendances.value
        .filter(attendance => attendance.status === MISSING)
        .map(attendance => attendance.courseSlot);
      const missingSlots = course.value.slots.filter(slot => missingSlotIds.includes(slot._id));
      const currentMonthMissingSlots = missingSlots
        .filter(slot => CompaniDate(slot.startDate).isSame(now, 'month'));

      return { total: missingSlots.length, currentMonth: currentMonthMissingSlots.length };
    });

    const refreshCourseAttendances = () => refreshAttendances({ course: course.value._id });

    watch(attendances, value => emit('update:attendances', value));

    const created = async () => {
      await Promise.all([
        refreshCourseAttendances(),
        ...(!isSingleCourse.value ? [getPotentialTrainees()] : []),
      ]);
      areAttendancesLoaded.value = true;
    };

    created();

    return {
      // Data
      E_LEARNING,
      isVendorInterface,
      attendanceModalLoading,
      areAttendancesLoaded,
      slotCreationLoading,
      slotModalLoading,
      editedCourseSlot,
      editionModal,
      isOnlySlot,
      isPlannedSlot,
      multipleSlotCreationModal,
      slotsToAdd,
      csvUploadModal,
      csvLoading,
      csv,
      constraints,
      attendances,
      traineeAdditionModal,
      newTraineeAttendance,
      // Computed
      isSingleCourse,
      loggedTrainerId,
      canEditSlots,
      traineeOptions,
      trainerOptions,
      addressOptions,
      stepTypes,
      canCreateSlot,
      canUpdateConcernedTrainees,
      canUpdateSlotTrainers,
      traineesWithAttendance,
      traineeFilterOptions,
      disableCheckbox,
      displayedSteps,
      hasElearningStep,
      slotsByStep,
      isExpanded,
      slotSummary,
      absences,
      // Methods
      getStepIndex,
      refreshCourseAttendances,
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
      updateAttendanceCheckbox,
      updateSlotCheckbox,
      addTrainee,
      resetNewTraineeAttendance,
      openTraineeAttendanceAdditionModal,
      // Validations
      courseSlotValidations,
      attendanceValidations,
    };
  },
};
</script>

<style lang="sass" scoped>
.slot-summary
  padding: 0
  &-subtitle
    font-style: italic
    font-size: 16px
    @media screen and (max-width: 767px)
      font-size: 13px
.steps-loading
  min-height: 200px
</style>

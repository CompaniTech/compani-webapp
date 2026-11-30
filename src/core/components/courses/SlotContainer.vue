<template>
  <div>
    <div class="q-mb-xl">
      <q-item class="slot-section-title">
        <q-item-section side>
          <q-icon color="copper-grey-700" size="xl" :name="formatSlotTitle.icon" flat dense />
        </q-item-section>
        <q-item-section>
          <div class="text-weight-bold">{{ formatSlotTitle.title }}</div>
          <div class="slot-section-title-subtitle">{{ formatSlotTitle.subtitle }}</div>
        </q-item-section>
      </q-item>
      <div v-if="!course.slots.length && isVendorInterface && isRofOrVendorAdmin" class="row gutter-profile">
        <ni-date-input class="col-xs-12 col-md-6" caption="Date de démarrage souhaitée"
          :model-value="estimatedStartDate" @update:model-value="inputTmpEstimatedStartDate($event)"
          @blur="updateEstimatedStartDate" :disabled="course.archivedAt" />
      </div>
      <q-card class="q-pa-md">
        <q-item-section @click="showStepDetails" class="slots cursor-pointer bg-copper-grey-50 copper-grey-700">
          {{ showStepList ? 'Masquer' : 'Afficher' }} la liste des étapes de la formation
          <q-icon size="xs" :name="showStepList ? 'expand_less' : 'expand_more'" color="copper-grey-700" />
        </q-item-section>
        <div v-if="isRofOrVendorAdmin && isVendorInterface" class="q-px-md q-pt-sm" align="right">
          <ni-button label="Importer des créneaux" color="primary" icon="upload" :disable="loading"
            @click="openSlotsCsvUploadModal" />
        </div>
        <div v-if="showStepList" class="bg-copper-grey-50 q-px-md">
          <q-item-section v-for="(step, index) in stepList" :key="step.key" class="q-pb-sm flex">
            <div :class="getStepClass(step)">
              <div v-if="isStepToPlan(step) && !isEmptyStep(step)" class="to-plan-header">Créneaux à programmer</div>
              <div class="row q-pa-md">
                <div class="index">{{ index + 1 }}</div>
                <div class="q-mx-md">
                  <div>{{ step.name }}</div>
                  <div class="type text-capitalize">{{ step.typeLabel }}</div>
                </div>
                <span v-if="course.type === SINGLE" class="text-bold">
                  {{ [ON_SITE, REMOTE].includes(step.type)
                  ? (`(${presenceDurationByStep[step.key] || 'Aucune présence émargée'})`)
                  : '' }}
                </span>
              </div>
              <div v-if="!isElearningStep(step)" class="slots-container">
                <span v-if="isEmptyStep(step)" class="text-italic q-mx-lg">
                  Aucun apprenant de la structure n'est concerné par cette étape de formation
                </span>
                <div v-for="day in Object.entries(omit(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY))"
                  :key="day" class="row q-ml-xl q-my-sm">
                  <div class="text-weight-bold q-mr-md">{{ day[0] }}</div>
                  <div>
                    <div v-for="slot in day[1]" :key="slot._id" @click="canEdit && openEditionModal(slot)">
                      <div :class="getSlotClass(step)">
                        <div class="column">
                          <div class="q-mr-md">{{ formatSlotSchedule({ ...slot, step }) }}</div>
                            <span class="text-italic text-12 align-center" v-if="slot.trainers">
                              <q-icon name="emoji_people" />
                              {{ getSlotTrainersName(slot) }}
                            </span>
                        </div>
                        <div v-if="step.type === ON_SITE" class="q-mr-md">{{ getSlotAddress(slot) }}</div>
                        <div v-else class="q-mr-md ellipsis link-container">
                          <a class="link" :href="slot.meetingLink" target="_blank" @click="$event.stopPropagation()">
                            {{ slot.meetingLink }}
                          </a>
                          {{ !slot.meetingLink ? 'Lien vers la visio non renseigné' : '' }}
                        </div>
                        <div class="items-center">
                          <q-icon v-if="canEdit" name="edit" size="12px" color="copper-grey-500" />
                        </div>
                      </div>
                      <div v-if="slot.trainees" class="text-italic text-12 q-mb-md">
                        {{ formatQuantity('Apprenant concerné', slot.trainees.length, 's', false) }} par le créneau :
                        {{ traineeOptions.filter(t => slot.trainees.includes(t.value)).map(t => t.label).join(', ') }}
                      </div>
                    </div>
                  </div>
                </div>
                <div v-if="isStepToPlan(step) && !!get(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY)"
                  class="q-mx-md">
                  <div @click="canEdit && openEditionModal(get(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY)[0])"
                    :class="['to-plan-slot q-mb-sm', canEdit && 'to-plan-slot-container cursor-pointer hover-orange']">
                    <div class="clickable-name text-orange-500 q-mr-md">créneau à planifier</div>
                    <q-icon v-if="canEdit" name="edit" size="12px" color="copper-grey-500" />
                  </div>
                  <div v-if="get(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY).length - 1"
                    class="q-mx-lg bg-peach-100">
                    <q-item-section @click="() => showSlotToPlanDetails(step.key)" class="slots cursor-pointer">
                      <span class="text-orange-500">
                        {{ showSlotToPlan[step.key] ? 'Masquer' : 'Afficher' }} les autres créneaux à planifier
                        ({{ get(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY).length - 1 }})
                      </span>
                      <q-icon :name="showSlotToPlan[step.key] ? 'expand_less' : 'expand_more'" size="20px"
                        class="q-ml-sm" />
                    </q-item-section>
                    <div v-if="showSlotToPlan[step.key]" class="to-plan-slot-container q-pb-sm">
                      <div v-for="slot in tail(get(courseSlotsByStepAndDate[step.key], TO_PLAN_KEY))" :key="slot._id"
                        :class="['to-plan-slot', canEdit && 'cursor-pointer hover-orange']"
                        @click="canEdit && openEditionModal(slot)">
                        <div class="clickable-name text-orange-500 q-mr-md">créneau à planifier</div>
                        <q-icon v-if="canEdit" name="edit" size="12px" color="copper-grey-500" />
                      </div>
                    </div>
                  </div>
                </div>
                <div class="q-mt-sm" v-if="canCreateSlot" align="right">
                  <ni-button label="Ajouter des créneaux" color="primary" icon="add"
                    @click="openMultipleSlotCreationModal(step.key)" :disable="slotCreationLoading" />
                </div>
              </div>
            </div>
          </q-item-section>
        </div>
      </q-card>
    </div>

    <slot-edition-modal v-model="editionModal" :edited-course-slot="editedCourseSlot" :step-types="stepTypes"
      :validations="courseSlotValidations.editedCourseSlot" @hide="resetEditionModal" :loading="modalLoading"
      @delete="deleteCourseSlot" @submit="updateCourseSlot" @update="setCourseSlot" :is-only-slot="isOnlySlot"
      :is-planned-slot="isPlannedSlot" @unplan-slot="unplanSlot" :can-create-slot="canCreateSlot"
      :trainee-options="traineeOptions" :can-update-concerned-trainees="canUpdateConcernedTrainees"
      :trainer-options="trainerOptions" :can-update-slot-trainers="canUpdateSlotTrainers"
      :address-options="addressOptions" />

    <multiple-slot-creation-modal v-model="multipleSlotCreationModal" v-model:slots-to-add="slotsToAdd"
      @hide="resetCreationModal" @submit="createCourseSlots" :validations="courseSlotValidations.slotsToAdd"
      :loading="slotCreationLoading" />

    <upload-csv-modal v-model="csvUploadModal" @hide="resetCsvUploadModal" @submit="uploadSlotsCsv"
      v-model:csv="csv" :loading="csvLoading" :validations="courseSlotValidations.csv" :constraints="constraints" />
  </div>
</template>
<script>
import { useStore } from 'vuex';
import { computed, ref, toRefs, watch } from 'vue';
import get from 'lodash/get';
import omit from 'lodash/omit';
import tail from 'lodash/tail';
import keyBy from 'lodash/keyBy';
import groupBy from 'lodash/groupBy';
import Button from '@components/Button';
import SlotEditionModal from '@components/courses/SlotEditionModal';
import MultipleSlotCreationModal from '@components/courses/MultipleSlotCreationModal';
import UploadCsvModal from '@components/courses/UploadCsvModal';
import DateInput from '@components/form/DateInput';
import { useCourses } from '@composables/courses';
import { useCourseSlots } from '@composables/courseSlots';
import {
  E_LEARNING,
  ON_SITE,
  REMOTE,
  DAY_MONTH_YEAR,
  DD_MM_YYYY,
  SHORT_DURATION_H_MM,
  SINGLE,
  PRESENT,
} from '@data/constants';
import { formatQuantity, formatIdentity } from '@helpers/utils';
import { getStepTypeLabel, formatSlotSchedule } from '@helpers/courses';
import { ascendingSort, getISOTotalDuration } from '@helpers/dates/utils';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { useAttendances } from '../table/AttendanceTable/Composables/Attendances';

export default {
  name: 'SlotContainer',
  props: {
    canEdit: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    isRofOrVendorAdmin: { type: Boolean, default: false },
    estimatedStartDate: { type: String, default: '' },
  },
  components: {
    'slot-edition-modal': SlotEditionModal,
    'ni-button': Button,
    'ni-date-input': DateInput,
    'multiple-slot-creation-modal': MultipleSlotCreationModal,
    'upload-csv-modal': UploadCsvModal,
  },
  emits: ['refresh', 'update', 'update:estimatedStartDate'],
  setup (props, { emit }) {
    const { canEdit } = toRefs(props);

    const $store = useStore();

    const TO_PLAN_KEY = 'toPlan';
    const showStepList = ref(true);
    const showSlotToPlan = ref([]);

    const { isVendorInterface } = useCourses();

    const course = computed(() => $store.state.course.course);

    const {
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

    const populateStepInSlot = slots => slots
      .map((slot) => {
        if (slot.step && typeof slot.step === 'object') return slot;

        return { ...slot, step: stepList.value.find(s => s.key === slot.step) };
      });

    const slotsDurationTitle = computed(() => {
      if (!course.value || !course.value.slots) return '0h';

      const totalISO = getISOTotalDuration(populateStepInSlot(course.value.slots));

      return CompaniDuration(totalISO).format(SHORT_DURATION_H_MM);
    });

    const formatSlotTitle = computed(() => {
      const slotsToPlanLength = course.value.slotsToPlan.length;
      const slotDatesWithDuplicate = course.value.slots
        .filter(date => !!date)
        .map(slot => CompaniDate(slot.startDate).startOf('day'))
        .sort(ascendingSort);
      const slotDates = [...new Set(slotDatesWithDuplicate)];

      const totalDate = slotsToPlanLength + slotDates.length;
      if (!totalDate) return { title: 'Pas de date prévue', subtitle: '', icon: 'mdi-calendar-remove' };

      const slotsToPlanTitle = slotsToPlanLength ? ` dont ${slotsToPlanLength} à planifier, ` : '';

      let subtitle = '';
      if (slotDates.length) {
        const firstSlot = CompaniDate(slotDates[0]).format(DAY_MONTH_YEAR);
        const lastSlot = CompaniDate(slotDates[slotDates.length - 1]).format(DAY_MONTH_YEAR);
        subtitle = `du ${firstSlot} au ${lastSlot}`;
      }

      return {
        title: `${formatQuantity('date', totalDate)}, ${slotsToPlanTitle}${slotsDurationTitle.value}`,
        subtitle,
        icon: 'mdi-calendar-range',
      };
    });

    const courseSlotsByStepAndDate = computed(() => {
      if (!course.value.slots.length && !course.value.slotsToPlan.length) return {};

      const formattedSlots = [...course.value.slots, ...course.value.slotsToPlan];
      const slotsByStep = groupBy(formattedSlots, 'step');
      const slotsByStepAndDateList = Object.keys(slotsByStep)
        .map(key => groupBy(
          slotsByStep[key],
          s => (s.startDate ? CompaniDate(s.startDate).format(DD_MM_YYYY) : TO_PLAN_KEY)
        ));

      return Object.fromEntries(Object.keys(slotsByStep).map((key, index) => [key, slotsByStepAndDateList[index]]));
    });

    const stepList = computed(() => get(course.value, 'subProgram.steps').map(step => ({
      key: step._id,
      name: step.name,
      type: step.type,
      typeLabel: getStepTypeLabel(step.type),
      durationCountedPerTrainer: step.durationCountedPerTrainer,
    })));

    const { attendances, refreshAttendances } = useAttendances(course);

    const presenceDurationByStep = computed(() => {
      const attendanceBySlot = keyBy(attendances.value, 'courseSlot');
      const slotsWithPresence = course.value.slots.filter(s => get(attendanceBySlot[s._id], 'status') === PRESENT);
      const groupedSlotsByStep = groupBy(slotsWithPresence, 'step');

      return Object.keys(groupedSlotsByStep).reduce((acc, value) => {
        const duration = getISOTotalDuration(populateStepInSlot(groupedSlotsByStep[value]));
        acc[value] = Math.trunc(CompaniDuration(duration).asHours()) === 1
          ? `${CompaniDuration(duration).format(SHORT_DURATION_H_MM)} émargée`
          : `${CompaniDuration(duration).format(SHORT_DURATION_H_MM)} émargées`;

        return acc;
      }, {});
    });

    const getSlotAddress = slot => get(slot, 'address.fullAddress') || 'Adresse non renseignée';

    const updateEstimatedStartDate = () => emit('update');

    const inputTmpEstimatedStartDate = event => emit('update:estimatedStartDate', event);

    const isElearningStep = step => step.type === E_LEARNING;

    const isPlannedStep = step => !!courseSlotsByStepAndDate.value[step.key] &&
      Object.keys(courseSlotsByStepAndDate.value[step.key]).every(date => date !== TO_PLAN_KEY);

    const isStepToPlan = step => !(isElearningStep(step) || isPlannedStep(step));

    const isEmptyStep = step => !(courseSlotsByStepAndDate.value[step.key] || isVendorInterface);

    const getStepClass = (step) => {
      if (isElearningStep(step)) return '';
      if (isPlannedStep(step) || isEmptyStep(step)) return 'planned';

      return 'to-plan';
    };

    const getSlotClass = step => [
      'row',
      canEdit.value && `cursor-pointer hover-${isPlannedStep(step) ? 'blue' : 'orange'}`,
    ];

    const showStepDetails = () => { showStepList.value = !showStepList.value; };

    const showSlotToPlanDetails = (stepId) => {
      showSlotToPlan.value[stepId] = !showSlotToPlan.value[stepId];
    };

    watch(course, async() => {
      if (course.value.type === SINGLE) await refreshAttendances({ course: course.value._id });
    }, { immediate: true });

    const created = async () => {
      if (!course.value) emit('refresh');

      showSlotToPlan.value = stepList.value.map(s => ({ [s.key]: false }));
    };

    created();

    const getSlotTrainersName = slot => (slot.trainers || [])
      .map(trainer => formatIdentity(trainer.identity, 'L'))
      .join(', ');

    return {
      // Data
      isVendorInterface,
      ON_SITE,
      REMOTE,
      SINGLE,
      slotCreationLoading,
      modalLoading,
      editedCourseSlot,
      editionModal,
      TO_PLAN_KEY,
      isOnlySlot,
      isPlannedSlot,
      showStepList,
      showSlotToPlanDetails,
      slotsToAdd,
      multipleSlotCreationModal,
      csvUploadModal,
      csvLoading,
      csv,
      constraints,
      // Computed
      courseSlotValidations,
      course,
      formatSlotTitle,
      stepTypes,
      courseSlotsByStepAndDate,
      stepList,
      canCreateSlot,
      canUpdateConcernedTrainees,
      traineeOptions,
      trainerOptions,
      canUpdateSlotTrainers,
      addressOptions,
      presenceDurationByStep,
      // Methods
      get,
      omit,
      tail,
      getSlotAddress,
      openEditionModal,
      resetEditionModal,
      updateCourseSlot,
      deleteCourseSlot,
      unplanSlot,
      setCourseSlot,
      updateEstimatedStartDate,
      inputTmpEstimatedStartDate,
      isElearningStep,
      isStepToPlan,
      isEmptyStep,
      getStepClass,
      getSlotClass,
      formatSlotSchedule,
      showStepDetails,
      showSlotToPlan,
      openMultipleSlotCreationModal,
      resetCreationModal,
      createCourseSlots,
      formatQuantity,
      getSlotTrainersName,
      openSlotsCsvUploadModal,
      resetCsvUploadModal,
      uploadSlotsCsv,
    };
  },
};
</script>

<style lang="sass" scoped>
.slot-section-title
  padding: 0
  margin: 10px 0px
  &-subtitle
    font-style: italic
    font-size: 16px
    @media screen and (max-width: 767px)
      font-size: 13px
.type
  background-color: $copper-grey-100
  border-radius: 15px
  padding: 2px 6px
  width: fit-content
.planned
  background-color: $copper-100
  border-radius: 15px
  padding-bottom: 16px
.to-plan
  background-color: $orange-100
  border-radius: 15px
  padding-bottom: 16px
.to-plan-header
  background-color: $orange-200
  padding: 8px 16px
  border-radius: 15px 15px 0px 0px
  color: $secondary
.slots
  flex-direction: row
  justify-content: space-between
  padding: 16px
.index
  background-color: $primary
  border-radius: 50%
  width: 20px
  height: 20px
  padding: 2px 0px
  text-align: center
  color: white
  margin: 0px 4px
  font-size: 12px
.hover-orange
  &:hover
    background-color: rgba(192, 86, 33, 0.1)
.hover-blue
  &:hover
    background-color: rgba(69, 165, 173, 0.1)
.slots-container
   @media screen and (min-width: 767px)
    margin-left: 32px
.link
  &:hover
    text-decoration: underline
    text-decoration-color: $primary
.link-container
  max-width: 14em
.to-plan-slot-container
  width: fit-content
.to-plan-slot
  display: flex
  flex-wrap: wrap
  align-items: center
  margin-left: 24px
  padding: 8px
.q-item__section
  margin-left: 0px
</style>

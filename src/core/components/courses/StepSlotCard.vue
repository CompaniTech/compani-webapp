<template>
  <q-card class="step-card q-pa-lg q-mb-md">
    <div class="row items-center no-wrap">
      <q-btn outline dense square class="chevron-btn"
        :icon="isExpanded ? 'arrow_drop_down' : 'arrow_right'" @click="isExpanded = !isExpanded" />
      <div class="step-index q-ml-md">{{ index + 1 }}</div>
      <div class="col row items-center q-mx-md">
        <span class="text-weight-bold q-mr-md">{{ step.name }}</span>
        <q-chip dense class="step-type-chip">{{ getStepTypeLabel(step.type) }}</q-chip>
      </div>
      <q-btn v-if="canCreateSlot" outline no-caps color="copper-grey-800" icon="add" label="Ajouter des créneaux"
        class="col-auto" @click="addSlots" />
    </div>
    <template v-if="isExpanded">
      <div v-if="!slots.length && isClientInterface" class="text-italic text-copper-grey-500 q-mt-md">
        Aucun apprenant de la structure n'est concerné par cette étape de formation.
      </div>
      <div v-else-if="isVendorInterface && !defaultVisibleSlots.length"
        class="text-italic text-copper-grey-500 q-mt-md">
        Vous n'avez aucune action à faire sur les créneaux passés pour cette étape.
      </div>
      <ni-expanding-table v-if="displayedSlots.length" :data="displayedSlots" :columns="columns" hide-bottom
        table-class="q-mt-md" :expanded="expandedSlotIds" @update:expanded="updateExpandedSlotIds">
        <template #header="{ props }">
          <q-tr :props="props">
            <q-th v-for="col in props.cols" :key="col.name" :props="props" class="text-copper-grey-500">
              {{ col.label }}
            </q-th>
          </q-tr>
        </template>
        <template #row="{ props }">
          <q-td v-for="col in props.cols" :key="col.name" :props="props"
            :class="{ 'text-weight-bold': col.name === 'date' && props.row.startDate,
              'text-italic': col.name === 'date' && !props.row.startDate }">
            <q-btn v-if="col.name === 'expand' && props.row.startDate" outline dense square size="sm"
              class="chevron-btn"
              :icon="props.expand ? 'arrow_drop_down' : 'arrow_right'" />
            <a v-else-if="col.name === 'address' && !props.row.startDate && canEdit" class="link cursor-pointer"
              @click.stop="openSlotEdition(props.row)">
              Programmer
            </a>
            <a v-else-if="col.name === 'address' && step.type !== ON_SITE && props.row.meetingLink"
              class="link" :href="props.row.meetingLink" target="_blank" @click.stop>
              Visio
            </a>
            <q-btn v-else-if="col.name === 'actions' && props.row.startDate && canEdit" flat dense round size="sm"
              icon="edit" color="copper-grey-500" @click.stop="openSlotEdition(props.row)" />
            <div v-else-if="col.name === 'trainers' || (col.name === 'trainees' && props.row.trainees)"
              class="ellipsis ellipsis-cell">
              {{ col.value }}
              <q-tooltip>{{ col.value }}</q-tooltip>
            </div>
            <template v-else>{{ col.value }}</template>
          </q-td>
        </template>
        <template #expanding-row="{ props }">
          <template v-if="props.row.startDate">
            <q-td />
            <q-td :colspan="columns.length - 1" class="attendance-detail-cell">
              <slot-attendance-detail :course-slot="props.row" :is-single-course="isSingleCourse"
                :attendances="attendances" :trainees="trainees" :is-upcoming="isUpcoming(props.row)"
                :disable="disableCheckbox" :can-update="canUpdateAttendances"
                @update-attendance="updateAttendance" @update-slot-attendance="updateSlotAttendance"
                @add-unsubscribed-trainee="addUnsubscribedTrainee" />
            </q-td>
          </template>
        </template>
      </ni-expanding-table>
      <a v-if="hiddenSlotsCount" class="link cursor-pointer text-12 q-mt-sm inline-block"
        @click="showAllSlots = !showAllSlots">
        {{ showAllSlots ? 'Masquer les créneaux passés émargés' : 'Afficher tous les créneaux' }}
      </a>
    </template>
  </q-card>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import get from 'lodash/get';
import { DD_MM_YYYY, ON_SITE, SHORT_DURATION_H_MM } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { formatIntervalHourly, getISODuration } from '@helpers/dates/utils';
import { formatIdentity } from '@helpers/utils';
import { getSlotAttendanceInfos, getStepTypeLabel } from '@helpers/courses';
import { useCourses } from '@composables/courses';
import ExpandingTable from '@components/table/ExpandingTable';
import SlotAttendanceDetail from '@components/courses/SlotAttendanceDetail';

export default {
  name: 'StepSlotCard',
  components: {
    'ni-expanding-table': ExpandingTable,
    'slot-attendance-detail': SlotAttendanceDetail,
  },
  props: {
    step: { type: Object, required: true },
    index: { type: Number, required: true },
    slots: { type: Array, default: () => [] },
    course: { type: Object, required: true },
    attendances: { type: Array, default: () => [] },
    trainees: { type: Array, default: () => [] },
    disableCheckbox: { type: Boolean, default: false },
    canUpdateAttendances: { type: Boolean, default: false },
    canEdit: { type: Boolean, default: false },
    canCreateSlot: { type: Boolean, default: false },
  },
  emits: ['add-slots', 'open-slot-edition', 'update-attendance', 'update-slot-attendance', 'add-unsubscribed-trainee'],
  setup (props, { emit }) {
    const { step, slots, course, attendances } = toRefs(props);

    const { isClientInterface, isVendorInterface, isSingleCourse } = useCourses(course);

    const isExpanded = ref(true);
    const showAllSlots = ref(false);
    const expandedSlotIds = ref([]);

    const getSlotTrainersName = (slot) => {
      if (get(slot, 'trainers.length')) return slot.trainers.map(t => formatIdentity(t.identity, 'Fl')).join(', ');
      if (course.value.trainers.length === 1) return formatIdentity(course.value.trainers[0].identity, 'Fl');

      return '—';
    };

    const getConcernedTraineeNames = (slot) => {
      const concernedTrainees = course.value.trainees.filter(trainee => slot.trainees.includes(trainee._id));
      const traineeNames = concernedTrainees.map(trainee => formatIdentity(trainee.identity, 'FL'));

      return traineeNames.join(', ');
    };

    const getConcernedTrainees = (slot) => {
      if (!slot.startDate) return '';

      return slot.trainees ? getConcernedTraineeNames(slot) : 'Tous';
    };

    const getSlotAddress = (slot) => {
      if (step.value.type !== ON_SITE) return 'Visio';

      return get(slot, 'address.fullAddress') || 'Adresse non renseignée';
    };

    const columns = [
      { name: 'expand', label: '', align: 'left', field: '' },
      {
        name: 'date',
        label: 'Date',
        align: 'left',
        field: row => (row.startDate ? CompaniDate(row.startDate).format(DD_MM_YYYY) : 'À programmer'),
      },
      {
        name: 'hours',
        label: 'Horaire',
        align: 'left',
        field: row => (row.startDate ? formatIntervalHourly(row) : '—'),
      },
      { name: 'address', label: 'Lieu', align: 'left', field: row => (row.startDate ? getSlotAddress(row) : '') },
      { name: 'trainers', label: 'Intervenant·e', align: 'left', field: getSlotTrainersName },
      ...(!isSingleCourse.value
        ? [{ name: 'trainees', label: 'Apprenant·es', align: 'left', field: getConcernedTrainees }]
        : []),
      {
        name: 'duration',
        label: 'Durée',
        align: 'left',
        field: row => (row.startDate ? CompaniDuration(getISODuration(row)).format(SHORT_DURATION_H_MM) : ''),
      },
      { name: 'actions', label: '', align: 'right', field: '' },
    ];

    const sortedSlots = computed(() => [...slots.value].sort((a, b) => {
      if (!a.startDate || !b.startDate) return !!a.startDate - !!b.startDate;

      return CompaniDate(b.startDate).isAfter(a.startDate) ? 1 : -1;
    }));

    const addSlots = () => emit('add-slots', step.value._id);

    const openSlotEdition = slot => emit('open-slot-edition', slot);

    const updateAttendance = (traineeId, slotId, isUnsubscribed) => {
      emit('update-attendance', traineeId, slotId, isUnsubscribed);
    };

    const updateSlotAttendance = (slotId, trainees) => emit('update-slot-attendance', slotId, trainees);

    const addUnsubscribedTrainee = slotId => emit('add-unsubscribed-trainee', slotId);

    const isUpcoming = slot => CompaniDate(slot.startDate).isAfter(CompaniDate().endOf('day'));

    const isDefaultVisible = (slot, index) => {
      if (!slot.startDate) return index === 0;
      if (!isSingleCourse.value) return true;
      if (isUpcoming(slot)) return true;

      const { attendancesCount, concernedCount } = getSlotAttendanceInfos(slot, attendances.value, course.value);

      return attendancesCount < concernedCount;
    };

    const defaultVisibleSlots = computed(() => sortedSlots.value
      .filter((slot, index) => expandedSlotIds.value.includes(slot._id) || isDefaultVisible(slot, index)));

    const hiddenSlotsCount = computed(() => sortedSlots.value.length - defaultVisibleSlots.value.length);

    const datedSlotIds = computed(() => slots.value.filter(slot => slot.startDate).map(slot => slot._id));

    const updateExpandedSlotIds = (slotIds) => {
      expandedSlotIds.value = slotIds.filter(id => datedSlotIds.value.includes(id));
    };

    const displayedSlots = computed(() => (showAllSlots.value ? sortedSlots.value : defaultVisibleSlots.value));

    return {
      // Data
      isExpanded,
      isClientInterface,
      isVendorInterface,
      isSingleCourse,
      showAllSlots,
      expandedSlotIds,
      columns,
      ON_SITE,
      // Computed
      defaultVisibleSlots,
      displayedSlots,
      hiddenSlotsCount,
      // Methods
      updateExpandedSlotIds,
      isUpcoming,
      getStepTypeLabel,
      addSlots,
      openSlotEdition,
      updateAttendance,
      updateSlotAttendance,
      addUnsubscribedTrainee,
    };
  },
};
</script>

<style lang="sass" scoped>
.step-type-chip
  background-color: $copper-grey-100
  color: $copper-grey-800

.attendance-detail-cell
  padding-bottom: 16px

.ellipsis-cell
  max-width: 200px

.step-card
  border-radius: 12px

.chevron-btn
  border-radius: 4px
  color: $copper-grey-300

.step-index
  display: flex
  align-items: center
  justify-content: center
  flex-shrink: 0
  width: 24px
  height: 24px
  border-radius: 50%
  font-size: 13px
  line-height: 1
  background-color: $copper-grey-800
  color: white
  font-weight: bold

.link
  color: $copper-grey-800
  text-decoration: underline
</style>

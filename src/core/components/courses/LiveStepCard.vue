<template>
  <step-card :title="step.name" :step-type="step.type" :index="index" :subtitle="stepSummary">
    <template #header-right>
      <q-btn v-if="canCreateSlot" outline no-caps color="copper-grey-800" icon="add"
        label="Ajouter des créneaux" class="col-auto" @click="addSlots" />
    </template>
    <template #content>
      <div v-if="!slots.length && isClientInterface" class="text-italic text-copper-grey-500 q-mt-md">
        Aucun apprenant de la structure n'est concerné par cette étape de formation.
      </div>
      <div v-else-if="displayNoActionMessage" class="text-italic text-copper-grey-500 q-mt-md">
        Vous n'avez aucune action à faire sur les créneaux passés pour cette étape.
      </div>
      <div v-for="section in slotsSections" :key="section.key"
        :class="{ 'slots-section bg-copper-grey-100 q-pa-md q-mt-md': section.title }">
        <div v-if="section.title" class="row items-center no-wrap">
          <q-btn outline dense square class="chevron-btn"
            :icon="collapsedSections[section.key] ? 'arrow_right' : 'arrow_drop_down'"
            @click="collapsedSections[section.key] = !collapsedSections[section.key]" />
          <div class="text-weight-bold q-ml-md">{{ section.title }}</div>
        </div>
        <q-slide-transition>
          <div v-show="!collapsedSections[section.key]" :class="{ 'q-pl-xl': section.title }">
            <ni-expanding-table :data="section.displayedSlots" :columns="columns" hide-bottom
              :table-class="section.title ? 'q-mt-sm bg-transparent' : 'q-mt-md'" :expanded="expandedSlotIds"
              @update:expanded="updateExpandedSlotIds">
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
                  <q-btn v-if="col.name === 'expand' && isSlotExpandable(props.row)" outline dense square size="sm"
                    class="chevron-btn" :icon="props.expand ? 'arrow_drop_down' : 'arrow_right'" />
                  <a v-else-if="col.name === 'address' && !props.row.startDate && canEditSlot(props.row)"
                    class="link cursor-pointer" @click.stop="openSlotEdition(props.row)">
                    Programmer
                  </a>
                  <a v-else-if="col.name === 'address' && step.type !== ON_SITE && props.row.meetingLink"
                    class="link" :href="props.row.meetingLink" target="_blank" @click.stop>
                    Visio
                  </a>
                  <q-btn v-else-if="col.name === 'actions' && props.row.startDate && canEditSlot(props.row)" flat dense
                    round size="sm" icon="edit" color="copper-grey-500" @click.stop="openSlotEdition(props.row)" />
                  <q-chip v-else-if="col.name === 'status'" dense :class="getSlotStatusClass(props.row)">
                    {{ col.value }}
                    <q-tooltip v-if="getSlotStatusTooltip(props.row)">{{ getSlotStatusTooltip(props.row) }}</q-tooltip>
                  </q-chip>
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
              <template v-if="section.hiddenSlotsCount" #bottom-row>
                <q-tr class="cursor-pointer"
                  @click="showAllSlots[section.key] = !showAllSlots[section.key]">
                  <q-td :colspan="columns.length" class="text-center text-copper-grey-600">
                    <q-icon :name="showAllSlots[section.key] ? 'expand_less' : 'expand_more'" size="sm" />
                    {{ getToggleSlotsLabel(section) }}
                  </q-td>
                </q-tr>
              </template>
            </ni-expanding-table>
          </div>
        </q-slide-transition>
      </div>
    </template>
  </step-card>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import get from 'lodash/get';
import {
  DD_MM_YYYY,
  ON_SITE,
  SHORT_DURATION_H_MM,
  PT0S,
  TO_PLAN,
  UPCOMING,
  NOT_SIGNED,
  PARTIALLY_SIGNED,
  SIGNED,
  SLOT_ATTENDANCE_STATUS,
  SLOT_STATUSES_TO_REGULARIZE,
  SIGNED_SLOT_STATUSES,
  SLOTS_TO_HANDLE_TABLE,
  OTHER_SLOTS_TABLE,
} from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { formatIntervalHourly, getISODuration, getSlotDurationMultiplier } from '@helpers/dates/utils';
import { formatIdentity, formatQuantity } from '@helpers/utils';
import {
  getSlotAttendanceInfos,
  getStepSlotsSummary,
  getStepSignedDuration,
} from '@helpers/courses';
import { useCourses } from '@composables/courses';
import ExpandingTable from '@components/table/ExpandingTable';
import SlotAttendanceDetail from '@components/courses/SlotAttendanceDetail';
import StepCard from '@components/courses/StepCard';

export default {
  name: 'LiveStepCard',
  components: {
    'ni-expanding-table': ExpandingTable,
    'slot-attendance-detail': SlotAttendanceDetail,
    'step-card': StepCard,
  },
  props: {
    step: { type: Object, required: true },
    index: { type: Number, required: true },
    slots: { type: Array, default: () => [] },
    course: { type: Object, required: true },
    attendances: { type: Array, default: () => [] },
    trainees: { type: Array, default: () => [] },
    slotInAttendanceSheet: { type: Object, default: () => ({}) },
    disableCheckbox: { type: Boolean, default: false },
    canUpdateAttendances: { type: Boolean, default: false },
    canEdit: { type: Boolean, default: false },
    canCreateSlot: { type: Boolean, default: false },
    loggedTrainerId: { type: String, default: '' },
  },
  emits: ['add-slots', 'open-slot-edition', 'update-attendance', 'update-slot-attendance', 'add-unsubscribed-trainee'],
  setup (props, { emit }) {
    const { step, slots, course, attendances, slotInAttendanceSheet, canEdit, loggedTrainerId } = toRefs(props);

    const { isClientInterface, isVendorInterface, isSingleCourse } = useCourses(course);

    const showAllSlots = ref({});
    const collapsedSections = ref({});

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

    const getSlotDuration = (slot) => {
      const duration = CompaniDuration(getISODuration(slot)).format(SHORT_DURATION_H_MM);
      const multiplier = getSlotDurationMultiplier({ ...slot, step: step.value });

      return multiplier > 1 ? `${duration} (x${multiplier})` : duration;
    };

    const getSlotInfos = slot => getSlotAttendanceInfos(
      slot,
      attendances.value,
      slotInAttendanceSheet.value,
      course.value
    );

    const slotInfosById = computed(() => Object.fromEntries(slots.value.map(slot => [slot._id, getSlotInfos(slot)])));

    const isOtherTrainerSlot = slot => !!loggedTrainerId.value && !!get(slot, 'trainers.length') &&
      !slot.trainers.some(trainer => trainer._id === loggedTrainerId.value);

    const canEditSlot = slot => canEdit.value && !isOtherTrainerSlot(slot);

    const isOtherTrainerSlotToRegularize = slot => isOtherTrainerSlot(slot) &&
      SLOT_STATUSES_TO_REGULARIZE.includes(slotInfosById.value[slot._id].status);

    const isSlotExpandable = slot => !!slot.startDate && !isOtherTrainerSlot(slot);

    const getSlotStatusLabel = (slot) => {
      const { status, attendancesCount, concernedCount, missingCount } = slotInfosById.value[slot._id];
      const { label } = SLOT_ATTENDANCE_STATUS[status];

      if (status === PARTIALLY_SIGNED) return `${label} · ${attendancesCount}/${concernedCount}`;
      if (status === SIGNED && missingCount) return `${label} · ${formatQuantity('absent·e', missingCount)}`;

      return label;
    };

    const getSlotStatusClass = slot => SLOT_ATTENDANCE_STATUS[slotInfosById.value[slot._id].status].class;

    const getSlotStatusTooltip = slot => SLOT_ATTENDANCE_STATUS[slotInfosById.value[slot._id].status].tooltip;

    const stepSummary = computed(() => {
      const statuses = slots.value
        .filter(slot => !isOtherTrainerSlotToRegularize(slot))
        .map(slot => slotInfosById.value[slot._id].status);
      const { toPlan, upcoming, toRegularize, signed } = getStepSlotsSummary(statuses);
      const signedSlots = slots.value
        .filter(slot => SIGNED_SLOT_STATUSES.includes(slotInfosById.value[slot._id].status));
      const signedDuration = getStepSignedDuration(signedSlots, course.value);

      const summary = [];
      if (toPlan) summary.push(`${toPlan} à programmer`);
      if (upcoming) summary.push(`${upcoming} à venir`);
      if (toRegularize) summary.push(`${toRegularize} à régulariser`);
      if (signed) summary.push(formatQuantity('émargé', signed));
      if (signedDuration !== PT0S) {
        summary.push(`${CompaniDuration(signedDuration).format(SHORT_DURATION_H_MM)} émargées`);
      }

      return summary.join(' · ');
    });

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
        field: row => (row.startDate ? getSlotDuration(row) : ''),
      },
      {
        name: 'status',
        label: 'Statut',
        align: 'left',
        field: getSlotStatusLabel,
        style: 'width: 220px',
      },
      { name: 'actions', label: '', align: 'right', field: '', width: '20px' },
    ];

    const sortedSlots = computed(() => [...slots.value].sort((a, b) => {
      if (!a.startDate || !b.startDate) return !!a.startDate - !!b.startDate;

      return CompaniDate(b.startDate).isAfter(a.startDate) ? 1 : -1;
    }));

    const getInitialExpandedSlotIds = () => {
      if (isClientInterface) return [];

      return slots.value
        .filter(slot => [NOT_SIGNED, PARTIALLY_SIGNED].includes(slotInfosById.value[slot._id].status) &&
          isSlotExpandable(slot))
        .map(slot => slot._id);
    };

    const expandedSlotIds = ref(getInitialExpandedSlotIds());

    const addSlots = () => emit('add-slots', step.value._id);

    const openSlotEdition = slot => emit('open-slot-edition', slot);

    // a slot whose attendances are being filled in stays in its table until the page is reloaded
    const isToRegularizeBySlotId = ref({});

    const updateAttendance = (traineeId, slotId, isUnsubscribed) => {
      if (!Object.keys(isToRegularizeBySlotId.value).includes(slotId)) {
        isToRegularizeBySlotId.value[slotId] = isToRegularize(slots.value.find(slot => slot._id === slotId));
      }
      emit('update-attendance', traineeId, slotId, isUnsubscribed);
    };

    const updateSlotAttendance = (slotId, trainees) => emit('update-slot-attendance', slotId, trainees);

    const addUnsubscribedTrainee = slotId => emit('add-unsubscribed-trainee', slotId);

    const getStatus = slot => slotInfosById.value[slot._id].status;

    const isUpcoming = slot => getStatus(slot) === UPCOMING;

    const isToPlan = slot => getStatus(slot) === TO_PLAN;

    const isToRegularize = slot => !isOtherTrainerSlot(slot) && SLOT_STATUSES_TO_REGULARIZE.includes(getStatus(slot));

    const updateExpandedSlotIds = (slotIds) => {
      expandedSlotIds.value = slotIds.filter(id => isSlotExpandable(slots.value.find(slot => slot._id === id)));
    };

    const isInSlotsToHandleTable = (slot) => {
      if (isToPlan(slot)) return true;
      if (Object.keys(isToRegularizeBySlotId.value).includes(slot._id)) return isToRegularizeBySlotId.value[slot._id];

      return isToRegularize(slot);
    };

    const slotsToHandle = computed(() => (isSingleCourse.value
      ? sortedSlots.value.filter(isInSlotsToHandleTable)
      : []));

    const otherSlots = computed(() => {
      const slotToHandleIds = slotsToHandle.value.map(slot => slot._id);

      return sortedSlots.value.filter(slot => !slotToHandleIds.includes(slot._id));
    });

    const defaultVisibleOtherSlots = computed(() => {
      if (!isSingleCourse.value) return otherSlots.value;

      const recentPastSlotIds = otherSlots.value
        .filter(slot => !isUpcoming(slot))
        .slice(0, 3)
        .map(slot => slot._id);

      return otherSlots.value.filter(slot => isUpcoming(slot) || recentPastSlotIds.includes(slot._id) ||
        expandedSlotIds.value.includes(slot._id));
    });

    const slotsSections = computed(() => [
      {
        key: SLOTS_TO_HANDLE_TABLE,
        title: `Créneaux à régulariser ou à programmer (${slotsToHandle.value
          .filter(slot => isToPlan(slot) || isToRegularize(slot)).length})`,
        allSlots: slotsToHandle.value,
        // only the first slot to plan (slots to plan are first in sortedSlots)
        defaultVisibleSlots: slotsToHandle.value.filter((slot, index) => !isToPlan(slot) || index === 0),
      },
      {
        key: OTHER_SLOTS_TABLE,
        title: isSingleCourse.value ? 'Créneaux à venir et passés' : '',
        allSlots: otherSlots.value,
        defaultVisibleSlots: defaultVisibleOtherSlots.value,
      },
    ]
      .filter(section => section.allSlots.length)
      .map(section => ({
        ...section,
        displayedSlots: showAllSlots.value[section.key] ? section.allSlots : section.defaultVisibleSlots,
        hiddenSlotsCount: section.allSlots.length - section.defaultVisibleSlots.length,
      })));

    const displayNoActionMessage = computed(() => {
      if (!isVendorInterface) return false;
      if (isSingleCourse.value) return !slotsToHandle.value.length;

      return !slotsSections.value.some(section => section.displayedSlots.length);
    });

    const getToggleSlotsLabel = section => (showAllSlots.value[section.key]
      ? 'Masquer les créneaux'
      : `Afficher les créneaux masqués (${section.hiddenSlotsCount})`);

    return {
      // Data
      isClientInterface,
      isVendorInterface,
      isSingleCourse,
      showAllSlots,
      expandedSlotIds,
      collapsedSections,
      columns,
      ON_SITE,
      // Computed
      stepSummary,
      slotsSections,
      displayNoActionMessage,
      // Methods
      getToggleSlotsLabel,
      isUpcoming,
      isSlotExpandable,
      updateExpandedSlotIds,
      canEditSlot,
      getSlotStatusClass,
      getSlotStatusTooltip,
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
.attendance-detail-cell
  padding-bottom: 16px

.ellipsis-cell
  max-width: 200px

.slots-section
  border-radius: 12px
  :deep(.q-card)
    background: transparent
</style>

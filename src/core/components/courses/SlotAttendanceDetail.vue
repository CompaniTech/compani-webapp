<template>
  <div class="attendance-container">
    <div v-if="!registeredTraineeIds.length" class="text-italic text-copper-grey-500">
      Aucun·e apprenant·e n'a été ajouté·e à cette formation
    </div>
    <div v-else-if="!isSingleCourse && concernedTraineeIds.length" class="attendance-row">
      <span class="text-weight-bold">Tous les apprenants</span>
      <q-checkbox :model-value="!!slotStatus" size="md" :disable="isDisabled"
        :checked-icon="slotStatus === MISSING ? 'mdi-close-box-outline' : 'mdi-checkbox-marked'"
        unchecked-icon="mdi-checkbox-blank-outline"
        :color="slotStatus === MISSING ? 'secondary' : 'primary'" @update:model-value="updateSlotAttendance" />
      <span />
    </div>
    <div v-for="trainee in displayedTrainees" :key="trainee._id" class="attendance-row">
      <div>
        {{ formatIdentity(trainee.identity, 'Fl') }}
        <span v-if="trainee.external" class="text-italic text-12 text-orange-500 q-ml-sm">Pas inscrit</span>
      </div>
      <q-checkbox :model-value="!!statusByTrainee[trainee._id]" size="md" :disable="isDisabled"
        :checked-icon="statusByTrainee[trainee._id] === MISSING ? 'mdi-close-box-outline' : 'mdi-checkbox-marked'"
        unchecked-icon="mdi-checkbox-blank-outline"
        :color="statusByTrainee[trainee._id] === MISSING ? 'secondary' : 'primary'"
        @update:model-value="updateAttendance(trainee)" />
      <span class="text-copper-grey-500">{{ STATUS_LABELS[statusByTrainee[trainee._id] || ''] }}</span>
    </div>
    <q-btn v-if="!isSingleCourse && canUpdate && !isUpcoming" flat no-caps dense color="primary" icon="add"
      class="q-mt-sm" :disable="isDisabled"
      label="Ajouter un·e participant·e non inscrit·e" @click="addUnsubscribedTrainee" />
    <div class="text-copper-grey-500 q-mt-md">
      <template v-if="isUpcoming">Émargement possible à partir du début du créneau.</template>
      <div v-else class="row items-center">
        <q-icon name="mdi-checkbox-marked" color="primary" size="xs" class="q-mr-xs" />1 clic : présent·e
        <span class="q-mx-sm">·</span>
        <q-icon name="mdi-close-box-outline" color="secondary" size="xs" class="q-mr-xs" />2 clics : absent·e
        <span class="q-mx-sm">·</span>
        <q-icon name="mdi-checkbox-blank-outline" size="xs" class="q-mr-xs" />3 clics : non rempli
      </div>
    </div>
  </div>
</template>

<script>
import { computed, toRefs } from 'vue';
import { PRESENT, MISSING } from '@data/constants';
import { formatIdentity } from '@helpers/utils';

const STATUS_LABELS = { [PRESENT]: 'présent·e', [MISSING]: 'absent·e', '': 'non rempli' };

export default {
  name: 'SlotAttendanceDetail',
  props: {
    courseSlot: { type: Object, required: true },
    isSingleCourse: { type: Boolean, default: false },
    attendances: { type: Array, default: () => [] },
    trainees: { type: Array, default: () => [] },
    isUpcoming: { type: Boolean, default: false },
    disable: { type: Boolean, default: false },
    canUpdate: { type: Boolean, default: false },
  },
  emits: ['update-attendance', 'update-slot-attendance', 'add-unsubscribed-trainee'],
  setup (props, { emit }) {
    const { courseSlot, attendances, trainees, isSingleCourse, isUpcoming, disable } = toRefs(props);

    const registeredTraineeIds = computed(() => trainees.value.filter(t => !t.external).map(t => t._id));

    const slotAttendances = computed(() => attendances.value.filter(a => a.courseSlot === courseSlot.value._id));

    const concernedTraineeIds = computed(() => courseSlot.value.trainees || registeredTraineeIds.value);

    const statusByTrainee = computed(() => Object.fromEntries(slotAttendances.value.map(a => [a.trainee, a.status])));

    const displayedTrainees = computed(() => trainees.value.filter((trainee) => {
      if (trainee.external) return !isSingleCourse.value && !!statusByTrainee.value[trainee._id];

      return concernedTraineeIds.value.includes(trainee._id);
    }));

    const slotStatus = computed(() => [PRESENT, MISSING]
      .find(status => concernedTraineeIds.value.every(id => statusByTrainee.value[id] === status)) || '');

    const isDisabled = computed(() => disable.value || isUpcoming.value);

    const updateSlotAttendance = () => emit('update-slot-attendance', courseSlot.value._id, courseSlot.value.trainees);

    const updateAttendance = (trainee) => {
      emit('update-attendance', trainee._id, courseSlot.value._id, !!trainee.external);
    };

    const addUnsubscribedTrainee = () => emit('add-unsubscribed-trainee', courseSlot.value._id);

    return {
      // Data
      PRESENT,
      MISSING,
      STATUS_LABELS,
      // Computed
      registeredTraineeIds,
      concernedTraineeIds,
      displayedTrainees,
      statusByTrainee,
      slotStatus,
      isDisabled,
      // Methods
      formatIdentity,
      updateSlotAttendance,
      updateAttendance,
      addUnsubscribedTrainee,
    };
  },
};
</script>

<style lang="sass" scoped>
.attendance-container
  background-color: $copper-100
  border-radius: 8px
  padding: 16px 24px

.attendance-row
  display: grid
  grid-template-columns: minmax(200px, 40%) auto 1fr
  align-items: center
  column-gap: 16px
  padding: 4px 0
</style>

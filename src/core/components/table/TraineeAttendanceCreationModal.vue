<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input">
    <template #title>
      Ajouter une <span class="text-weight-bold">personne</span>
    </template>
    <ni-select :options="traineeFilterOptions" :model-value="newTraineeAttendance.trainee"
      @update:model-value="update($event, 'trainee')" caption="Participant·e" in-modal
      :error="validation.trainee.$error" :error-message="REQUIRED_LABEL" required-field />
    <div class="row q-pb-md">
      <ni-option-group :model-value="displayedAttendances" :error-message="REQUIRED_LABEL" required-field
        :options="slotsOptions" :error="validation.attendances.$error" type="checkbox" inline
        caption="Selectionner les créneaux auxquels a été présent·e le/la participant·e"
        @update:model-value="update($event, 'attendances')" />
    </div>
    <template #footer>
      <ni-button class="bg-primary full-width modal-btn" label="Ajouter la personne" color="white" :loading="loading"
        icon-right="add" @click="submit" />
    </template>
  </ni-modal>
</template>

<script>
import { toRefs, computed } from 'vue';
import set from 'lodash/set';
import Modal from '@components/modal/Modal';
import Button from '@components/Button';
import Select from '@components/form/Select';
import OptionGroup from '@components/form/OptionGroup';
import { REQUIRED_LABEL, HH_MM, DD_MM_YYYY } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';

export default {
  name: 'TraineeAttendanceCreationModal',
  props: {
    modelValue: { type: Boolean, default: false },
    course: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
    trainees: { type: Array, default: () => [] },
    traineeFilterOptions: { type: Array, default: () => [] },
    newTraineeAttendance: { type: Object, default: () => ({}) },
    attendances: { type: Array, default: () => [] },
    validation: { type: Object, default: () => ({}) },
    loggedTrainerId: { type: String, default: '' },
  },
  components: {
    'ni-select': Select,
    'ni-button': Button,
    'ni-option-group': OptionGroup,
    'ni-modal': Modal,
  },
  emits: ['hide', 'update:model-value', 'update:new-trainee-attendance', 'submit'],
  setup (props, { emit }) {
    const { course, newTraineeAttendance, loggedTrainerId, attendances } = toRefs(props);

    const isOtherTrainerSlot = slot => !!loggedTrainerId.value &&
      !(slot.trainers || []).some(trainer => trainer._id === loggedTrainerId.value);

    const getAttendedSlotIds = trainee => attendances.value.filter(a => a.trainee === trainee).map(a => a.courseSlot);

    const attendedSlotIds = computed(() => getAttendedSlotIds(newTraineeAttendance.value.trainee));

    const displayedAttendances = computed(() => [...newTraineeAttendance.value.attendances, ...attendedSlotIds.value]);

    const slotsOptions = computed(() => course.value.slots.map(s => ({
      label: `${CompaniDate(s.startDate).format(`${DD_MM_YYYY} ${HH_MM}`)} - ${CompaniDate(s.endDate).format(HH_MM)}`,
      value: s._id,
      disable: isOtherTrainerSlot(s) || attendedSlotIds.value.includes(s._id),
    })));

    const hide = () => emit('hide');

    const input = event => emit('update:model-value', event);

    const update = (event, path) => {
      const value = set({ ...newTraineeAttendance.value }, path, event);
      const attendedSlots = getAttendedSlotIds(value.trainee);
      value.attendances = value.attendances.filter(slotId => !attendedSlots.includes(slotId));
      emit('update:new-trainee-attendance', value);
    };

    const submit = () => emit('submit');

    return {
      // Data
      REQUIRED_LABEL,
      // Computed
      slotsOptions,
      displayedAttendances,
      // Methods
      hide,
      input,
      update,
      submit,
    };
  },
};
</script>

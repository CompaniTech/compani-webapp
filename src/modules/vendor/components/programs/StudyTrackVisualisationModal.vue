<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input" container-class="modal-container-lg">
    <template #title>
      <span class="text-weight-bold">Parcours type : {{ studyTrack.name }}</span>
    </template>
    <study-track-table :study-track="studyTrack" :validations="validations" visual-mode />
  </ni-modal>
</template>

<script>
import Modal from '@components/modal/Modal';
import StudyTrackTable from 'src/modules/vendor/components/programs/StudyTrackTable';

export default {
  name: 'StudyTrackVisualisationModal',
  props: {
    modelValue: { type: Boolean, default: false },
    studyTrack: { type: Object, default: () => ({ subProgram: { steps: [] }, detailsPerStep: [], milestones: [] }) },
  },
  components: {
    'ni-modal': Modal,
    'study-track-table': StudyTrackTable,
  },
  emits: ['hide', 'update:model-value'],
  setup (props, { emit }) {
    const validations = { monthsCount: { $error: false } };

    const hide = () => { emit('hide'); };
    const input = (event) => { emit('update:model-value', event); };

    return {
      // Data
      validations,
      // Methods
      hide,
      input,
    };
  },
};
</script>

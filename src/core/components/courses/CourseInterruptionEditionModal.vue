<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input">
    <template #title><span class="text-weight-bold">{{ title }}</span></template>
    <ni-date-input caption="Date de début" :model-value="startDate" @update:model-value="update($event, 'startDate')"
      in-modal required-field :error="validations.startDate.$error" @blur="validations.startDate.$touch" />
    <ni-date-input caption="Date de fin" :model-value="endDate" @update:model-value="update($event, 'endDate')"
      in-modal :min="startDate" clearable last />
    <template #footer>
      <ni-button class="full-width modal-btn bg-primary" :label="title" color="white" :loading="loading"
        @click="submit" />
    </template>
  </ni-modal>
</template>

<script>
import { computed, toRefs } from 'vue';
import Modal from '@components/modal/Modal';
import Button from '@components/Button';
import DateInput from '@components/form/DateInput';
import { CREATION, EDITION } from '@data/constants';

export default {
  name: 'CourseInterruptionEditionModal',
  props: {
    modelValue: { type: Boolean, default: false },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    validations: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
    type: { type: String, default: CREATION },
  },
  components: {
    'ni-modal': Modal,
    'ni-button': Button,
    'ni-date-input': DateInput,
  },
  emits: ['hide', 'update:model-value', 'submit', 'update:start-date', 'update:end-date'],
  setup (props, { emit }) {
    const { type } = toRefs(props);

    const isEdition = computed(() => type.value === EDITION);

    const title = computed(() => (isEdition.value ? 'Modifier la pause' : 'Ajouter une pause'));

    const hide = () => emit('hide');
    const input = event => emit('update:model-value', event);
    const submit = () => emit('submit');
    const update = (event, path) => emit(path === 'startDate' ? 'update:start-date' : 'update:end-date', event);

    return {
      // Computed
      title,
      // Methods
      hide,
      input,
      submit,
      update,
    };
  },
};
</script>

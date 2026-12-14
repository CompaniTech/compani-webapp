<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input">
    <template #title>Modifier la <span class="text-weight-bold">pause</span></template>
    <ni-date-input caption="Date de début" :model-value="startDate" @update:model-value="update($event, 'startDate')"
      in-modal required-field :error="validations.startDate.$error" @blur="validations.startDate.$touch" />
    <ni-date-input caption="Date de fin" :model-value="endDate" @update:model-value="update($event, 'endDate')"
      in-modal :min="startDate" last />
    <template #footer>
      <ni-button class="full-width modal-btn bg-primary" label="Modifier la pause" color="white" :loading="loading"
        @click="submit" />
    </template>
  </ni-modal>
</template>

<script>
import Modal from '@components/modal/Modal';
import Button from '@components/Button';
import DateInput from '@components/form/DateInput';

export default {
  name: 'CourseInterruptionEditionModal',
  props: {
    modelValue: { type: Boolean, default: false },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    validations: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
  },
  components: {
    'ni-modal': Modal,
    'ni-button': Button,
    'ni-date-input': DateInput,
  },
  emits: ['hide', 'update:model-value', 'submit', 'update:start-date', 'update:end-date'],
  setup (_, { emit }) {
    const hide = () => emit('hide');
    const input = event => emit('update:model-value', event);
    const submit = () => emit('submit');
    const update = (event, path) => emit(path === 'startDate' ? 'update:start-date' : 'update:end-date', event);

    return {
      // Methods
      hide,
      input,
      submit,
      update,
    };
  },
};
</script>

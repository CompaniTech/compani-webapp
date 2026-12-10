<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input" container-class="modal-container-lg">
    <template #title>
      {{ isEdition ? 'Modifier le' : 'Créer un' }} <span class="text-weight-bold">parcours</span>
    </template>
    <ni-input v-if="isNameDisplayed" in-modal :model-value="studyTrack.name" caption="Nom du parcours"
      required-field :error="validations.name.$error" :error-message="REQUIRED_LABEL" @blur="validations.name.$touch"
      @update:model-value="updateName($event.trim())" />
    <study-track-table :study-track="studyTrack" :validations="validations" :show-errors="showErrors"
      :reference="reference" :effective-month="effectiveMonth" @update:study-track="updateStudyTrack"
      @update:has-modifications="hasModifications = $event" />
    <template #footer>
      <q-btn no-caps class="full-width modal-btn" color="primary" :icon-right="isEdition ? 'edit' : 'add'"
        :loading="loading" :label="isEdition ? 'Modifier le parcours' : 'Créer le parcours type'"
        @click="submit" />
    </template>
  </ni-modal>
</template>

<script>
import { toRefs, ref, computed } from 'vue';
import { useQuasar } from 'quasar';
import { REQUIRED_LABEL, CREATION, EDITION } from '@data/constants';
import Modal from '@components/modal/Modal';
import Input from '@components/form/Input';
import StudyTrackTable from 'src/modules/vendor/components/programs/StudyTrackTable';

export default {
  name: 'StudyTrackEditionModal',
  props: {
    modelValue: { type: Boolean, default: false },
    studyTrack: { type: Object, default: () => ({ detailsPerStep: [], milestones: [] }) },
    validations: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
    type: { type: String, default: CREATION },
    reference: { type: Object, default: null },
    effectiveMonth: { type: Number, default: null },
  },
  components: {
    'ni-modal': Modal,
    'ni-input': Input,
    'study-track-table': StudyTrackTable,
  },
  emits: ['hide', 'update:model-value', 'update:study-track', 'submit'],
  setup (props, { emit }) {
    const $q = useQuasar();
    const { studyTrack, type, validations } = toRefs(props);
    const isEdition = computed(() => type.value === EDITION);
    const isNameDisplayed = computed(() => (
      !isEdition.value || studyTrack.value.isDefault || studyTrack.value.isReusable
    ));
    const showErrors = ref(false);
    const hasModifications = ref(false);

    const hide = () => {
      showErrors.value = false;
      hasModifications.value = false;
      emit('hide');
    };
    const input = (event) => { emit('update:model-value', event); };
    const submit = () => {
      showErrors.value = true;
      if (!hasModifications.value || validations.value.$invalid) return emit('submit');

      return $q.dialog({
        title: 'Confirmation',
        message: '<b>La modification d’un parcours type est une opération sensible</b> : valide cette modification '
          + 'avec ton/ta manager avant de l’enregistrer.',
        html: true,
        ok: 'Enregistrer',
        cancel: 'Annuler',
      }).onOk(() => emit('submit'));
    };

    const updateStudyTrack = (event) => { emit('update:study-track', event); };

    const updateName = (value) => { updateStudyTrack({ ...studyTrack.value, name: value }); };

    return {
      // Data
      REQUIRED_LABEL,
      showErrors,
      hasModifications,
      // Computed
      isEdition,
      isNameDisplayed,
      // Methods
      hide,
      input,
      submit,
      updateStudyTrack,
      updateName,
    };
  },
};
</script>

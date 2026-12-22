<template>
  <ni-modal :model-value="modelValue" @hide="hide" @update:model-value="input" @show="reset"
    container-class="modal-container-md">
    <template #title>
      Enregistrer cet <span class="text-weight-bold">export</span>
    </template>
    <p class="text-copper-grey-700">
      Il sera visible des personnes qui utilisent les exports enregistrés, et relancé sans passer par le modèle de
      langage. N'y mettez aucune donnée personnelle (noms de personnes compris).
    </p>
    <ni-input in-modal caption="Titre" required-field :model-value="newExport.title"
      @update:model-value="update($event, 'title')"
      :error="validations.title.$error" :error-message="titleErrorMessage" @blur="validations.title.$touch"
      data-cy="assistant-query-title" />
    <ni-input in-modal caption="Demande, sans donnée personnelle" type="textarea" :rows="3" required-field
      :model-value="newExport.question" @update:model-value="update($event, 'question')"
      :error="validations.question.$error" :error-message="questionErrorMessage" @blur="validations.question.$touch"
      data-cy="assistant-query-question" />
    <p v-if="query.scope" class="q-mb-md">
      <span class="text-weight-bold">Périmètre :</span> {{ query.scope }}
    </p>
    <template v-if="params.length">
      <p class="input-caption">Valeurs que la personne qui relance l'export pourra changer</p>
      <div v-for="(param, index) in params" :key="index" class="row items-center q-mb-sm">
        <q-checkbox v-model="param.selected" class="col-md-6 col-xs-12" :label="valueLabel(param)"
          :data-cy="`assistant-query-param-${index}`" />
        <ni-input v-if="param.selected" class="col-md-6 col-xs-12" in-modal caption="Nom du paramètre"
          :model-value="param.label" @update:model-value="param.label = $event" :error="!isLabelValid(param)"
          :error-message="labelErrorMessage" />
      </div>
    </template>
    <p class="input-caption">Requête associée</p>
    <pre class="assistant-pipeline q-mb-md">{{ pipelineJson }}</pre>
    <q-checkbox v-model="confirmed" data-cy="assistant-query-confirm"
      label="Je confirme que la demande et la requête ne contiennent aucune donnée personnelle." />
    <template #footer>
      <ni-primary-button icon="add" label="Enregistrer la requête" :disable="!canSubmit" :loading="loading"
        :mode="MODAL" @click="submit" />
    </template>
  </ni-modal>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import CompaniDate from '@helpers/dates/companiDates';
import Modal from '@components/modal/Modal';
import PrimaryButton from '@components/PrimaryButton';
import Input from '@components/form/Input';
import {
  MODAL,
  DD_MM_YYYY,
  ASSISTANT_TITLE_MIN_LENGTH,
  ASSISTANT_TITLE_MAX_LENGTH,
  ASSISTANT_QUESTION_MIN_LENGTH,
  ASSISTANT_QUESTION_MAX_LENGTH,
} from '@data/constants';

const LABEL_MAX_LENGTH = 50;
const DEFAULT_LABELS = { month: 'Mois', date: 'Date', text: 'Nom' };
const KIND_CAPTIONS = { month: 'Mois', date: 'Date', text: 'Texte cherché' };

export default {
  name: 'ExportAdditionModal',
  props: {
    modelValue: { type: Boolean, default: false },
    query: { type: Object, default: () => ({}) },
    newExport: { type: Object, default: () => ({}) },
    validations: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
  },
  components: {
    'ni-modal': Modal,
    'ni-input': Input,
    'ni-primary-button': PrimaryButton,
  },
  emits: ['hide', 'update:model-value', 'update:new-export', 'submit'],
  setup (props, { emit }) {
    const { query, newExport, validations } = toRefs(props);

    const confirmed = ref(false);
    const params = ref([]);

    const pipelineJson = computed(() => JSON.stringify(query.value.pipeline || [], null, 2));
    const titleErrorMessage = computed(
      () => `Le titre doit faire entre ${ASSISTANT_TITLE_MIN_LENGTH} et ${ASSISTANT_TITLE_MAX_LENGTH} caractères.`
    );
    const questionErrorMessage = computed(
      () => `La demande doit faire entre ${ASSISTANT_QUESTION_MIN_LENGTH} et `
        + `${ASSISTANT_QUESTION_MAX_LENGTH} caractères.`
    );
    const labelErrorMessage = `Le nom doit faire entre 1 et ${LABEL_MAX_LENGTH} caractères et être unique.`;
    const selectedParams = computed(() => params.value.filter(param => param.selected));

    const isLabelValid = (param) => {
      const label = param.label.trim().toLowerCase();

      return !!label && label.length <= LABEL_MAX_LENGTH &&
        selectedParams.value.filter(selected => selected.label.trim().toLowerCase() === label).length === 1;
    };
    const valueLabel = ({ kind, value }) => {
      const shown = kind === 'date' ? CompaniDate(value).format(DD_MM_YYYY) : value;

      return `${KIND_CAPTIONS[kind]} : ${shown}`;
    };

    const canSubmit = computed(() => confirmed.value && !validations.value.$invalid &&
      selectedParams.value.every(isLabelValid));

    const reset = () => {
      confirmed.value = false;
      const counts = {};
      params.value = (query.value.parameterCandidates || []).map(({ kind, value }) => {
        counts[kind] = (counts[kind] || 0) + 1;
        const suffix = counts[kind] > 1 ? ` ${counts[kind]}` : '';

        return { kind, value, label: `${DEFAULT_LABELS[kind]}${suffix}`, selected: false };
      });
    };
    const hide = () => emit('hide');
    const input = event => emit('update:model-value', event);
    const update = (event, prop) => emit('update:new-export', { ...newExport.value, [prop]: event });
    const submit = () => {
      if (!canSubmit.value) return;

      emit('submit', {
        params: selectedParams.value.map(({ kind, value, label }) => ({ kind, value, label: label.trim() })),
      });
    };

    return {
      // Data
      MODAL,
      confirmed,
      params,
      // Computed
      pipelineJson,
      titleErrorMessage,
      questionErrorMessage,
      labelErrorMessage,
      canSubmit,
      // Methods
      isLabelValid,
      valueLabel,
      reset,
      hide,
      input,
      update,
      submit,
    };
  },
};
</script>

<style lang="sass" scoped>
.assistant-pipeline
  max-height: 200px
  overflow: auto
  background-color: $grey-2
  padding: 8px
  font-size: 12px
  white-space: pre-wrap
</style>

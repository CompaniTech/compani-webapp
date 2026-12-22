<template>
  <q-page padding class="vendor-background q-pb-xl">
    <ni-title-header title="Assistant" class="q-mb-lg" />
    <q-banner rounded class="bg-grey-2 q-mb-lg">
      <template #avatar>
        <q-icon name="info" color="primary" />
      </template>
      Faites votre demande en français sur les formations, les structures, les apprenant.e.s... Votre demande est
      envoyée au modèle de langage qui la traduit en requête ; <b>les résultats ne lui sont jamais envoyés</b>.
      Évitez d'y écrire des noms ou adresses de personnes : seuls les emails, IBAN et numéros de téléphone sont masqués
      automatiquement.
    </q-banner>
    <q-input v-model="question" type="textarea" outlined bg-color="white" autogrow
      :maxlength="ASSISTANT_QUESTION_MAX_LENGTH" counter label="Votre demande" class="q-mb-md"
      data-cy="assistant-question" @keyup.ctrl.enter="submit" />
    <ni-primary-button icon="mdi-message-question-outline" label="Envoyer" :loading="loading"
      :disable="!isQuestionValid" @click="submit" data-cy="assistant-submit" />

    <q-banner v-if="errorMessage" rounded class="bg-red-1 text-negative q-mt-lg" data-cy="assistant-error">
      {{ errorMessage }}
    </q-banner>

    <assistant-result v-if="response" :response="response" class="q-mt-xl">
      <template #actions>
        <q-btn label="Enregistrer cet export" no-caps unelevated outline color="primary" icon="bookmark_border"
          @click="openExportAdditionModal" data-cy="assistant-save-query" />
      </template>
    </assistant-result>

    <export-addition-modal v-model="queryModal" v-model:new-export="newExport" :query="query"
      :validations="v$" :loading="savingQuery" @submit="saveQuery" @hide="resetExportAdditionModal" />
  </q-page>
</template>

<script>
import { useMeta } from 'quasar';
import { computed, onBeforeUnmount, ref } from 'vue';
import useVuelidate from '@vuelidate/core';
import { required, minLength, maxLength } from '@vuelidate/validators';
import get from 'lodash/get';
import {
  PENDING,
  ASSISTANT_TITLE_MIN_LENGTH,
  ASSISTANT_TITLE_MAX_LENGTH,
  ASSISTANT_QUESTION_MIN_LENGTH,
  ASSISTANT_QUESTION_MAX_LENGTH,
} from '@data/constants';
import Assistant from '@api/Assistant';
import TitleHeader from '@components/TitleHeader';
import PrimaryButton from '@components/PrimaryButton';
import { NotifyNegative, NotifyPositive } from '@components/popup/notify';
import AssistantResult from 'src/modules/vendor/components/assistant/AssistantResult';
import ExportAdditionModal from 'src/modules/vendor/components/assistant/ExportAdditionModal';

const POLLING_DELAY_MS = 2000;
const DEFAULT_ERRORS = {
  400: 'Impossible de répondre à cette demande.',
  429: 'Trop de demandes en cours : réessayez dans un instant.',
  503: 'L\'assistant est momentanément indisponible ou a mis trop de temps à répondre. Réessayez.',
};

const sleep = delay => new Promise((resolve) => { setTimeout(resolve, delay); });

export default {
  name: 'Assistant',
  components: {
    'ni-title-header': TitleHeader,
    'ni-primary-button': PrimaryButton,
    'assistant-result': AssistantResult,
    'export-addition-modal': ExportAdditionModal,
  },
  setup () {
    const metaInfo = { title: 'Assistant' };
    useMeta(metaInfo);

    let isLeaving = false;
    const question = ref('');
    const loading = ref(false);
    const errorMessage = ref('');
    const response = ref(null);
    const queryModal = ref(false);
    const savingQuery = ref(false);
    const newExport = ref({ title: '', question: '' });

    const rules = {
      title: {
        required,
        minLength: minLength(ASSISTANT_TITLE_MIN_LENGTH),
        maxLength: maxLength(ASSISTANT_TITLE_MAX_LENGTH),
      },
      question: {
        required,
        minLength: minLength(ASSISTANT_QUESTION_MIN_LENGTH),
        maxLength: maxLength(ASSISTANT_QUESTION_MAX_LENGTH),
      },
    };
    const trimmedExport = computed(() => ({
      title: newExport.value.title.trim(),
      question: newExport.value.question.trim(),
    }));
    const v$ = useVuelidate(rules, trimmedExport);

    const isQuestionValid = computed(() => {
      const { length } = question.value.trim();
      return length >= ASSISTANT_QUESTION_MIN_LENGTH && length <= ASSISTANT_QUESTION_MAX_LENGTH;
    });

    const query = computed(() => ({
      question: question.value.trim(),
      collection: get(response.value, 'spec.collection'),
      pipeline: get(response.value, 'spec.pipeline', []),
      scope: get(response.value, 'result.scope', ''),
      parameterCandidates: get(response.value, 'parameterCandidates', []),
    }));

    const waitForAnswer = async (questionId) => {
      const answer = await Assistant.getAnswer(questionId);
      if (answer.status !== PENDING || isLeaving) return answer;

      await sleep(POLLING_DELAY_MS);

      return waitForAnswer(questionId);
    };

    const showError = (statusCode, message) => {
      if (DEFAULT_ERRORS[statusCode]) {
        errorMessage.value = message || DEFAULT_ERRORS[statusCode];
        return;
      }

      NotifyNegative('Erreur lors du traitement de la demande.');
    };

    const submit = async () => {
      if (!isQuestionValid.value || loading.value) return;

      try {
        loading.value = true;
        errorMessage.value = '';
        response.value = null;

        const { taskId } = await Assistant.ask({ question: question.value.trim() });
        const answer = await waitForAnswer(taskId);

        if (answer.status === 'done') response.value = answer.response;
        if (answer.status === 'error') showError(answer.error.statusCode, answer.error.message);
      } catch (e) {
        console.error(e);
        showError(e.status, get(e, 'data.message'));
      } finally {
        loading.value = false;
      }
    };

    const openExportAdditionModal = () => {
      newExport.value = { title: '', question: question.value.trim() };
      queryModal.value = true;
    };

    const resetExportAdditionModal = () => {
      queryModal.value = false;
      v$.value.$reset();
      newExport.value = { title: '', question: '' };
    };

    const saveQuery = async ({ params }) => {
      try {
        savingQuery.value = true;

        await Assistant.saveQuery({
          title: trimmedExport.value.title,
          question: trimmedExport.value.question,
          collection: response.value.spec.collection,
          pipeline: response.value.spec.pipeline,
          scope: query.value.scope,
          params,
        });

        resetExportAdditionModal();
        NotifyPositive('Export enregistré.');
      } catch (e) {
        console.error(e);
        if ([400, 409].includes(e.status)) return NotifyNegative(get(e, 'data.message') || 'Export refusé.');
        NotifyNegative('Erreur lors de l\'enregistrement de l\'export.');
      } finally {
        savingQuery.value = false;
      }
    };

    onBeforeUnmount(() => { isLeaving = true; });

    return {
      // Data
      ASSISTANT_QUESTION_MAX_LENGTH,
      question,
      loading,
      errorMessage,
      response,
      queryModal,
      savingQuery,
      newExport,
      v$,
      // Computed
      isQuestionValid,
      query,
      // Methods
      submit,
      openExportAdditionModal,
      resetExportAdditionModal,
      saveQuery,
    };
  },
};
</script>

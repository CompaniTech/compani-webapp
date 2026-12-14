<template>
  <q-page padding class="vendor-background q-pb-xl">
    <ni-title-header title="Assistant" class="q-mb-lg" />
    <q-banner rounded class="bg-grey-2 q-mb-lg">
      <template #avatar>
        <q-icon name="info" color="primary" />
      </template>
      Posez votre question en français sur les formations, les structures, les apprenant.e.s... Votre question est
      envoyée au modèle de langage qui la traduit en requête ; <b>les résultats ne lui sont jamais envoyés</b>.
      Évitez d'y écrire des noms de personnes : seuls les emails, IBAN et numéros de téléphone sont masqués
      automatiquement.
    </q-banner>
    <q-input v-model="question" type="textarea" outlined bg-color="white" autogrow :maxlength="QUESTION_MAX_LENGTH"
      counter label="Votre question" class="q-mb-md" data-cy="assistant-question" @keyup.ctrl.enter="submit" />
    <ni-primary-button icon="mdi-message-question-outline" label="Interroger" :loading="loading"
      :disable="!isQuestionValid" @click="submit" data-cy="assistant-submit" />

    <q-banner v-if="errorMessage" rounded class="bg-red-1 text-negative q-mt-lg" data-cy="assistant-error">
      {{ errorMessage }}
    </q-banner>

    <template v-if="response">
      <div class="q-mt-xl row items-center justify-between q-mb-md">
        <div class="text-weight-bold" data-cy="assistant-summary">{{ summary }}</div>
        <q-btn v-if="rows.length" label="Exporter en CSV" no-caps unelevated outline color="primary"
          icon="file_download" @click="exportCsv" data-cy="assistant-export" />
      </div>
      <div v-if="scope" class="q-mb-md" data-cy="assistant-scope">
        <span class="text-weight-bold">Périmètre interrogé :</span> {{ scope }}
      </div>
      <q-banner v-if="isLimited" rounded class="bg-orange-1 q-mb-md">
        Résultat limité à {{ response.spec.limit }} lignes : affinez votre question pour voir la suite.
      </q-banner>
      <ni-simple-table v-if="rows.length" :data="rows" :columns="columns" :row-key="ASSISTANT_ROW_KEY"
        :pagination="{ rowsPerPage: 0 }" hide-bottom />
      <q-expansion-item class="q-mt-lg" label="Détail de la requête (pour vérifier ce qui a été exécuté)"
        icon="code">
        <pre class="assistant-spec">{{ specJson }}</pre>
      </q-expansion-item>
    </template>
  </q-page>
</template>

<script>
import { useMeta } from 'quasar';
import { computed, ref } from 'vue';
import get from 'lodash/get';
import Assistant from '@api/Assistant';
import TitleHeader from '@components/TitleHeader';
import PrimaryButton from '@components/PrimaryButton';
import SimpleTable from '@components/table/SimpleTable';
import { NotifyNegative } from '@components/popup/notify';
import { downloadCsv } from '@helpers/file';
import { buildTable, toCsvRows, ASSISTANT_ROW_KEY } from '@helpers/assistant';

const QUESTION_MIN_LENGTH = 3;
const QUESTION_MAX_LENGTH = 500;

export default {
  name: 'Assistant',
  components: {
    'ni-title-header': TitleHeader,
    'ni-primary-button': PrimaryButton,
    'ni-simple-table': SimpleTable,
  },
  setup () {
    const metaInfo = { title: 'Assistant' };
    useMeta(metaInfo);

    const question = ref('');
    const loading = ref(false);
    const errorMessage = ref('');
    const response = ref(null);

    const isQuestionValid = computed(() => {
      const { length } = question.value.trim();
      return length >= QUESTION_MIN_LENGTH && length <= QUESTION_MAX_LENGTH;
    });

    const documents = computed(() => get(response.value, 'result.documents', []));
    const table = computed(() => buildTable(documents.value));
    const columns = computed(() => table.value.columns);
    const rows = computed(() => table.value.rows);

    const summary = computed(() => {
      if (!response.value) return '';
      if (!rows.value.length) return 'Aucun résultat';

      return `${rows.value.length} résultat${rows.value.length > 1 ? 's' : ''}`;
    });

    const isLimited = computed(() => !!get(response.value, 'spec.limit'));

    const scope = computed(() => get(response.value, 'result.scope', ''));

    const specJson = computed(() => JSON.stringify(get(response.value, 'spec', {}), null, 2));

    const submit = async () => {
      if (!isQuestionValid.value || loading.value) return;

      try {
        loading.value = true;
        errorMessage.value = '';
        response.value = null;

        response.value = await Assistant.ask({ question: question.value.trim() });
      } catch (e) {
        console.error(e);
        if (e.status === 400) {
          errorMessage.value = get(e, 'data.message') || 'Impossible de répondre à cette question.';
          return;
        }
        if (e.status === 503) {
          errorMessage.value = get(e, 'data.message') ||
            'L\'assistant est momentanément indisponible ou a mis trop de temps à répondre. Réessayez.';
          return;
        }
        NotifyNegative('Erreur lors de l\'interrogation de l\'assistant.');
      } finally {
        loading.value = false;
      }
    };

    const exportCsv = () => {
      downloadCsv(toCsvRows(columns.value, rows.value), 'assistant.csv');
    };

    return {
      // Data
      QUESTION_MAX_LENGTH,
      ASSISTANT_ROW_KEY,
      question,
      loading,
      errorMessage,
      response,
      // Computed
      isQuestionValid,
      columns,
      rows,
      summary,
      scope,
      isLimited,
      specJson,
      // Methods
      submit,
      exportCsv,
    };
  },
};
</script>

<style lang="sass" scoped>
.assistant-spec
  max-height: 400px
  overflow: auto
  background-color: $grey-2
  padding: 8px
  font-size: 12px
  white-space: pre-wrap
</style>

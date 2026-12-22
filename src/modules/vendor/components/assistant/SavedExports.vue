<template>
  <div>
    <q-input v-model="search" outlined dense bg-color="white" clearable placeholder="Rechercher un export"
      class="q-mb-sm" data-cy="saved-exports-search" />
    <q-list separator bordered class="bg-white">
      <q-item v-for="savedExport in filteredExports" :key="savedExport._id" class="column">
        <div class="text-weight-bold">{{ savedExport.title }}</div>
        <div class="text-caption">{{ savedExport.question }}</div>
        <div class="text-caption text-grey-7">{{ caption(savedExport) }}</div>
        <div class="row items-end q-col-gutter-sm q-mt-xs">
          <div v-for="param in savedExport.params" :key="param.label" class="col-md-3 col-xs-12">
            <q-input :model-value="values[savedExport._id][param.label]" outlined dense bg-color="white"
              :label="param.label" :type="INPUT_TYPES[param.kind]"
              @update:model-value="values[savedExport._id][param.label] = $event" />
          </div>
          <ni-primary-button class="q-ml-md" label="Lancer" color="primary" :disable="!!runningId"
            :loading="runningId === savedExport._id" @click="run(savedExport)" />
          <q-btn v-if="isVendorAdmin" flat round icon="delete" @click="confirmRemoval(savedExport)"
            data-cy="saved-export-remove" />
        </div>
        <q-banner v-if="errors[savedExport._id]" rounded class="bg-red-1 text-negative q-mt-sm">
          {{ errors[savedExport._id] }}
        </q-banner>
        <assistant-result v-if="responses[savedExport._id]" :response="responses[savedExport._id]" class="q-mt-md" />
      </q-item>
      <q-item v-if="!filteredExports.length">
        <q-item-section class="text-italic text-grey-7">Aucun export enregistré.</q-item-section>
      </q-item>
    </q-list>
  </div>
</template>

<script>
import { useQuasar } from 'quasar';
import { useStore } from 'vuex';
import { computed, onMounted, ref } from 'vue';
import get from 'lodash/get';
import Assistant from '@api/Assistant';
import PrimaryButton from '@components/PrimaryButton';
import { NotifyNegative, NotifyPositive } from '@components/popup/notify';
import CompaniDate from '@helpers/dates/companiDates';
import { DD_MM_YYYY, VENDOR_ADMIN } from '@data/constants';
import { formatIdentity } from '@helpers/utils';
import AssistantResult from 'src/modules/vendor/components/assistant/AssistantResult';

const INPUT_TYPES = { month: 'month', date: 'date', text: 'text' };
const DATE_LENGTH = 'AAAA-MM-JJ'.length;

const initialValue = ({ kind, defaultValue }) => (kind === 'date' ? defaultValue.slice(0, DATE_LENGTH) : defaultValue);

export default {
  name: 'SavedExports',
  components: {
    'assistant-result': AssistantResult,
    'ni-primary-button': PrimaryButton,
  },
  setup () {
    const $q = useQuasar();
    const $store = useStore();
    const exportsList = ref([]);
    const values = ref({});
    const responses = ref({});
    const errors = ref({});
    const runningId = ref('');
    const search = ref('');

    const isVendorAdmin = computed(() => $store.getters['main/getVendorRole'] === VENDOR_ADMIN);

    const filteredExports = computed(() => {
      const term = (search.value || '').trim().toLowerCase();
      if (!term) return exportsList.value;

      return exportsList.value.filter(e => `${e.title} ${e.question}`.toLowerCase().includes(term));
    });

    const caption = (savedExport) => {
      const name = formatIdentity(get(savedExport, 'createdBy.identity', ''), 'FL');

      return `Enregistré par ${`${name}`.trim() || 'un utilisateur'} le `
        + `${CompaniDate(savedExport.createdAt).format(DD_MM_YYYY)} · lancé ${savedExport.runsCount || 0} fois`;
    };

    const refresh = async () => {
      try {
        exportsList.value = await Assistant.listQueries();
        exportsList.value.forEach((savedExport) => {
          if (values.value[savedExport._id]) return;
          values.value[savedExport._id] = Object.fromEntries(
            savedExport.params.map(param => [param.label, initialValue(param)])
          );
        });
      } catch (e) {
        console.error(e);
        NotifyNegative('Erreur lors de la récupération des exports enregistrés.');
      }
    };

    const run = async (savedExport) => {
      try {
        runningId.value = savedExport._id;
        errors.value[savedExport._id] = '';
        delete responses.value[savedExport._id];

        const changedValues = Object.fromEntries(
          savedExport.params
            .filter(param => values.value[savedExport._id][param.label] !== initialValue(param))
            .map(param => [param.label, values.value[savedExport._id][param.label]])
        );

        responses.value[savedExport._id] = await Assistant.runQuery(savedExport._id, { values: changedValues });
        await refresh();
      } catch (e) {
        console.error(e);
        if ([400, 404].includes(e.status)) {
          errors.value[savedExport._id] = get(e, 'data.message') || 'Impossible de lancer cet export.';
          return;
        }
        NotifyNegative('Erreur lors de l\'exécution de l\'export.');
      } finally {
        runningId.value = '';
      }
    };

    const removeExport = async (savedExport) => {
      try {
        await Assistant.removeQuery(savedExport._id);

        NotifyPositive('Export supprimé.');
        await refresh();
      } catch (e) {
        console.error(e);
        NotifyNegative('Erreur lors de la suppression de l\'export.');
      }
    };

    const confirmRemoval = (savedExport) => {
      $q.dialog({
        title: 'Confirmation',
        message: `Êtes-vous sûr(e) de vouloir supprimer l'export « ${savedExport.title} » ? `
          + 'Il sera supprimé pour tout le monde.',
        ok: 'OK',
        cancel: 'Annuler',
      }).onOk(() => removeExport(savedExport))
        .onCancel(() => NotifyPositive('Suppression annulée.'));
    };

    onMounted(refresh);

    return {
      INPUT_TYPES,
      isVendorAdmin,
      values,
      responses,
      errors,
      runningId,
      search,
      filteredExports,
      caption,
      run,
      confirmRemoval,
    };
  },
};
</script>

<template>
  <div>
    <div class="row items-center justify-between q-mb-md">
      <div class="text-weight-bold" data-cy="assistant-summary">{{ summary }}</div>
      <div class="row q-gutter-sm">
        <q-btn v-if="rows.length" label="Exporter en CSV" no-caps unelevated outline color="primary"
          icon="file_download" @click="exportCsv" data-cy="assistant-export" />
        <slot name="actions" />
      </div>
    </div>
    <div v-if="scope" class="q-mb-md" data-cy="assistant-scope">
      <span class="text-weight-bold">Périmètre interrogé :</span> {{ scope }}
    </div>
    <q-banner v-if="limit" rounded class="bg-orange-1 q-mb-md">
      Résultat limité à {{ limit }} lignes : affinez votre demande pour voir la suite.
    </q-banner>
    <ni-simple-table v-if="rows.length" :data="rows" :columns="columns" :row-key="ASSISTANT_ROW_KEY"
      :pagination="{ rowsPerPage: 0 }" hide-bottom />
    <q-expansion-item class="q-mt-lg" label="Détail de la requête (pour vérifier ce qui a été exécuté)" icon="code">
      <pre class="assistant-spec">{{ specJson }}</pre>
    </q-expansion-item>
  </div>
</template>

<script>
import { computed } from 'vue';
import get from 'lodash/get';
import SimpleTable from '@components/table/SimpleTable';
import { downloadCsv } from '@helpers/file';
import { buildTable, toCsvRows, ASSISTANT_ROW_KEY } from '@helpers/assistant';

export default {
  name: 'AssistantResult',
  components: { 'ni-simple-table': SimpleTable },
  props: {
    response: { type: Object, required: true },
  },
  setup (props) {
    const table = computed(() => buildTable(get(props.response, 'result.documents', [])));
    const columns = computed(() => table.value.columns);
    const rows = computed(() => table.value.rows);

    const summary = computed(() => {
      if (!rows.value.length) return 'Aucun résultat';

      return `${rows.value.length} résultat${rows.value.length > 1 ? 's' : ''}`;
    });

    const scope = computed(() => get(props.response, 'result.scope', ''));
    const limit = computed(() => get(props.response, 'spec.limit'));
    const specJson = computed(() => JSON.stringify(get(props.response, 'spec', {}), null, 2));

    const exportCsv = () => {
      downloadCsv(toCsvRows(columns.value, rows.value), 'export.csv');
    };

    return { ASSISTANT_ROW_KEY, columns, rows, summary, scope, limit, specJson, exportCsv };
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

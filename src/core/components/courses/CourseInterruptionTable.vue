<template>
  <ni-simple-table :data="sortedInterruptions" :columns="columns" v-model:pagination="pagination" row-key="_id">
    <template #body="{ props }">
      <q-tr :props="props" :class="['q-pa-sm', props.row.isDeleted ? 'bg-orange-100' : 'bg-white']">
        <q-td v-for="col in props.cols" :key="col.name" :props="props" :data-label="col.label" :style="col.style"
          :class="col.name">
          <template v-if="col.name === 'status'">
            <div v-if="props.row.isDeleted" class="chip-container">
              <q-chip class="orange-chip" label="supprimée" />
            </div>
          </template>
          <div v-else-if="col.name === 'actions'" class="row no-wrap table-actions justify-end">
            <template v-if="!props.row.isDeleted">
              <ni-button icon="edit" @click="edit(props.row)" />
              <ni-button icon="delete" @click="remove(props.row)" />
            </template>
          </div>
          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </ni-simple-table>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import SimpleTable from '@components/table/SimpleTable';
import Button from '@components/Button';
import { DD_MM_YYYY } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import { descendingSortBy } from '@helpers/dates/utils';
import { getInterruptionDuration, formatInterruptionDuration } from '@helpers/courses';

export default {
  name: 'CourseInterruptionTable',
  props: {
    interruptions: { type: Array, default: () => [] },
    canUpdate: { type: Boolean, default: false },
  },
  components: {
    'ni-simple-table': SimpleTable,
    'ni-button': Button,
  },
  emits: ['edit', 'delete'],
  setup (props, { emit }) {
    const { interruptions, canUpdate } = toRefs(props);

    const pagination = ref({ page: 1, rowsPerPage: 15 });

    const isUpcoming = row => !row.endDate && CompaniDate().isBefore(row.startDate);

    const formatEndDate = (value, row) => {
      if (value) return CompaniDate(value).format(DD_MM_YYYY);

      return (isUpcoming(row) || row.isDeleted) ? '-' : 'En cours';
    };

    const formatDuration = (_, row) => {
      if (isUpcoming(row) || (row.isDeleted && !row.endDate)) return '-';

      return formatInterruptionDuration(getInterruptionDuration(row));
    };

    const formatModificationDate = (_, row) => {
      const modificationDate = row.isDeleted ? row.deletedAt : row.updatedAt;

      return modificationDate ? CompaniDate(modificationDate).format(DD_MM_YYYY) : '-';
    };

    const columns = computed(() => [
      {
        name: 'startDate',
        label: 'Date de début',
        field: 'startDate',
        format: value => CompaniDate(value).format(DD_MM_YYYY),
        align: 'left',
      },
      {
        name: 'endDate',
        label: 'Date de fin',
        field: 'endDate',
        format: formatEndDate,
        align: 'left',
      },
      {
        name: 'interruptionDuration',
        label: 'Durée',
        format: formatDuration,
        align: 'center',
      },
      {
        name: 'modificationDate',
        label: 'Modifiée le',
        format: formatModificationDate,
        align: 'center',
      },
      { name: 'status', label: '', align: 'center', style: { width: '15%', minWidth: '110px' } },
      ...(canUpdate.value ? [{ name: 'actions', label: '', field: '_id', align: 'right' }] : []),
    ]);

    const sortedInterruptions = computed(() => [...interruptions.value].sort(descendingSortBy('startDate')));

    const edit = interruption => emit('edit', interruption);

    const remove = interruption => emit('delete', interruption);

    return {
      // Data
      pagination,
      // Computed
      columns,
      sortedInterruptions,
      // Methods
      edit,
      remove,
    };
  },
};
</script>

<style lang="sass" scoped>
:deep(.q-table)
  border-collapse: separate
  border-spacing: 0 4px
</style>

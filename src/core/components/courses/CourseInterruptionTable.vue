<template>
  <ni-simple-table :data="sortedInterruptions" :columns="columns" v-model:pagination="pagination" row-key="_id" />
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import SimpleTable from '@components/table/SimpleTable';
import { DD_MM_YYYY } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import { descendingSortBy } from '@helpers/dates/utils';
import { getInterruptionDuration, formatInterruptionDuration } from '@helpers/courses';

export default {
  name: 'CourseInterruptionTable',
  props: {
    interruptions: { type: Array, default: () => [] },
  },
  components: {
    'ni-simple-table': SimpleTable,
  },
  setup (props) {
    const { interruptions } = toRefs(props);

    const pagination = ref({ page: 1, rowsPerPage: 15 });

    const isUpcoming = row => !row.endDate && CompaniDate().isBefore(row.startDate);

    const formatEndDate = (value, row) => {
      if (value) return CompaniDate(value).format(DD_MM_YYYY);

      return isUpcoming(row) ? '-' : 'En cours';
    };

    const formatDuration = (_, row) => {
      if (isUpcoming(row)) return '-';

      return formatInterruptionDuration(getInterruptionDuration(row));
    };

    const columns = [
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
    ];

    const sortedInterruptions = computed(() => [...interruptions.value].sort(descendingSortBy('startDate')));

    return {
      // Data
      pagination,
      columns,
      // Computed
      sortedInterruptions,
    };
  },
};
</script>

<template>
  <q-card class="step-card q-pa-lg q-mb-md">
    <div class="row items-center no-wrap">
      <q-btn outline dense square class="chevron-btn" color="copper-grey-300" text-color="copper-grey-800"
        :icon="isExpanded ? 'arrow_drop_down' : 'arrow_right'" @click="isExpanded = !isExpanded" />
      <div class="step-index q-ml-md">{{ index + 1 }}</div>
      <div class="col text-weight-bold q-ml-md">{{ step.name }}</div>
      <q-btn v-if="canCreateSlot" outline no-caps color="copper-grey-800" icon="add" label="Ajouter des créneaux"
        @click="$emit('add-slots', step._id)" />
    </div>
    <q-table v-if="isExpanded" flat :rows="sortedSlots" :columns="columns" row-key="_id" hide-bottom
      :pagination="{ rowsPerPage: 0 }" table-header-class="text-copper-grey-500" class="q-mt-md">
      <template #body="props">
        <q-tr :props="props">
          <q-td v-for="col in props.cols" :key="col.name" :props="props"
            :class="{ 'text-weight-bold': col.name === 'date' && props.row.startDate,
              'text-italic': col.name === 'date' && !props.row.startDate }">
            <a v-if="col.name === 'address' && !props.row.startDate && canEdit" class="link cursor-pointer"
              @click="$emit('open-slot-edition', props.row)">
              Programmer
            </a>
            <a v-else-if="col.name === 'address' && step.type !== ON_SITE && props.row.meetingLink"
              class="link" :href="props.row.meetingLink" target="_blank">
              Visio
            </a>
            <q-btn v-else-if="col.name === 'actions' && props.row.startDate && canEdit" flat dense round size="sm"
              icon="edit" color="copper-grey-500" @click="$emit('open-slot-edition', props.row)" />
            <template v-else>{{ col.value }}</template>
          </q-td>
        </q-tr>
      </template>
    </q-table>
  </q-card>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import get from 'lodash/get';
import { DD_MM_YYYY, ON_SITE, SHORT_DURATION_H_MM } from '@data/constants';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { formatIntervalHourly, getISODuration } from '@helpers/dates/utils';
import { formatIdentity } from '@helpers/utils';

export default {
  name: 'StepSlotCard',
  props: {
    step: { type: Object, required: true },
    index: { type: Number, required: true },
    slots: { type: Array, default: () => [] },
    course: { type: Object, required: true },
    canEdit: { type: Boolean, default: false },
    canCreateSlot: { type: Boolean, default: false },
  },
  emits: ['add-slots', 'open-slot-edition'],
  setup (props) {
    const { step, slots, course } = toRefs(props);

    const isExpanded = ref(false);

    const getSlotTrainersName = (slot) => {
      if (get(slot, 'trainers.length')) return slot.trainers.map(t => formatIdentity(t.identity, 'Fl')).join(', ');
      if (course.value.trainers.length === 1) return formatIdentity(course.value.trainers[0].identity, 'Fl');

      return '—';
    };

    const getSlotAddress = (slot) => {
      if (step.value.type !== ON_SITE) return 'Visio';

      return get(slot, 'address.fullAddress') || 'Adresse non renseignée';
    };

    const columns = [
      {
        name: 'date',
        label: 'Date',
        align: 'left',
        field: row => (row.startDate ? CompaniDate(row.startDate).format(DD_MM_YYYY) : 'À programmer'),
      },
      {
        name: 'hours',
        label: 'Horaire',
        align: 'left',
        field: row => (row.startDate ? formatIntervalHourly(row) : '—'),
      },
      { name: 'address', label: 'Lieu', align: 'left', field: row => (row.startDate ? getSlotAddress(row) : '') },
      { name: 'trainers', label: 'Intervenant·e', align: 'left', field: getSlotTrainersName },
      {
        name: 'duration',
        label: 'Durée',
        align: 'left',
        field: row => (row.startDate ? CompaniDuration(getISODuration(row)).format(SHORT_DURATION_H_MM) : ''),
      },
      { name: 'actions', label: '', align: 'right', field: '' },
    ];

    const sortedSlots = computed(() => [...slots.value].sort((a, b) => {
      if (!a.startDate || !b.startDate) return !!a.startDate - !!b.startDate;

      return CompaniDate(b.startDate).isAfter(a.startDate) ? 1 : -1;
    }));

    return {
      // Data
      isExpanded,
      columns,
      ON_SITE,
      // Computed
      sortedSlots,
    };
  },
};
</script>

<style lang="sass" scoped>
.step-card
  border-radius: 12px

.chevron-btn
  border-radius: 4px
  color: $copper-grey-300

.step-index
  display: flex
  align-items: center
  justify-content: center
  width: 24px
  height: 24px
  border-radius: 50%
  background-color: $copper-grey-800
  color: white
  font-weight: bold

.link
  color: $copper-grey-800
  text-decoration: underline
</style>

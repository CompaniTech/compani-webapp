<template>
  <div>
    <ni-simple-table :data="formattedAttendanceSheets" :columns="attendanceSheetColumns"
      v-model:pagination="attendanceSheetPagination" :visible-columns="attendanceSheetVisibleColumns"
      :loading="attendanceSheetTableLoading">
      <template #body="{ props }">
        <q-tr :props="props">
          <q-td :props="props" v-for="col in props.cols" :key="col.name" :data-label="col.label" :class="col.name"
            :style="col.style">
            <template v-if="col.name === 'actions'">
              <div v-if="!props.row.file" class="justify-end overflow-hidden-nowrap flex items-center">
                <div v-if="areSignaturesMissing(props.row.slots)" class="text-italic text-primary">
                  En attente de signature
                  <q-tooltip v-if="[INTRA, INTRA_HOLDING].includes(course.type)">
                    {{ getMissingSignatures(props.row.slots) }}
                  </q-tooltip>
                </div>
                <div v-else-if="isInterCourseInProgress(props.row)" class="text-italic text-primary">
                  Formation en cours
                </div>
                <ni-primary-button v-else label="Générer" icon="add" :disabled="modalLoading"
                  @click="validateAttendanceSheetGeneration(props.row)" />
                <ni-button v-if="canUpdate" icon="delete" color="primary"
                  @click="validateAttendanceSheetDeletion(props.row)" :disable="!!course.archivedAt" />
              </div>
              <div v-else class="row no-wrap table-actions justify-end">
                <ni-button v-if="canUpdate && isSingleCourse" icon="edit" color="primary"
                  @click="openAttendanceSheetEditionModal(props.row)" :disable="disableSheetEdition(props.row)" />
                <ni-button icon="file_download" color="primary" type="a" :href="get(props.row, 'file.link')"
                  :disable="!get(props.row, 'file.link')" />
                <ni-button v-if="canUpdate" icon="delete" color="primary"
                  @click="validateAttendanceSheetDeletion(props.row)" :disable="disableSheetDeletion(props.row)" />
              </div>
            </template>
            <template v-else-if="col.name === 'trainee' && get(props.row, 'slots.length')">
              {{ formatSingleAttendanceSheetName(col.value, props.row.slots) }}
              <div v-if="get(props.row, 'trainee.external')" class="unsubscribed text-primary">Pas inscrit</div>
            </template>
            <template v-else>
              {{ col.value }}
              <div v-if="get(props.row, 'trainee.external')" class="unsubscribed text-primary">Pas inscrit</div>
            </template>
          </q-td>
        </q-tr>
      </template>
    </ni-simple-table>
    <div class="flex justify-end">
      <ni-button v-if="canUpdate" class="bg-primary" color="white" icon="add"
        label="Ajouter une feuille d'émargement" @click="openAttendanceSheetAdditionModal" />
    </div>

    <attendance-sheet-addition-modal v-model="attendanceSheetAdditionModal" @hide="resetAttendanceSheetAdditionModal"
      @submit="addAttendanceSheet" v-model:new-attendance-sheet="newAttendanceSheet" :loading="modalLoading"
      :steps-by-id="stepsById" :validations="attendanceSheetValidations.newAttendanceSheet" :course="course"
      :slots="notLinkedSlotOptions" :logged-user="loggedUser" />
    <attendance-sheet-edition-modal v-model="attendanceSheetEditionModal" @hide="resetAttendanceSheetEditionModal"
      @submit="updateAttendanceSheet" v-model:edited-attendance-sheet="editedAttendanceSheet" :loading="modalLoading"
      :validations="attendanceSheetValidations.editedAttendanceSheet" :steps-by-id="stepsById"
      :edition-slots-grouped-by-step="editionSlotsGroupedByStep" />
  </div>
</template>

<script>
import { useStore } from 'vuex';
import { computed, toRefs, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import pick from 'lodash/pick';
import get from 'lodash/get';
import { DD_MM_YYYY, INTER_B2B, INTRA, INTRA_HOLDING } from '@data/constants';
import { defineAbilitiesFor } from '@helpers/ability';
import { descendingSortBy } from '@helpers/dates/utils';
import { formatQuantity, formatIdentity } from '@helpers/utils';
import CompaniDate from '@helpers/dates/companiDates';
import Button from '@components/Button';
import PrimaryButton from '@components/PrimaryButton';
import SimpleTable from '@components/table/SimpleTable';
import AttendanceSheetAdditionModal from '@components/courses/AttendanceSheetAdditionModal';
import AttendanceSheetEditionModal from '@components/courses/AttendanceSheetEditionModal';
import { useAttendanceSheets } from './AttendanceTable/Composables/AttendanceSheets';

export default {
  name: 'AttendanceSheetTable',
  props: {
    course: { type: Object, default: () => ({}) },
  },
  components: {
    'ni-button': Button,
    'ni-primary-button': PrimaryButton,
    'ni-simple-table': SimpleTable,
    'attendance-sheet-addition-modal': AttendanceSheetAdditionModal,
    'attendance-sheet-edition-modal': AttendanceSheetEditionModal,
  },
  emits: ['refresh-attendances', 'update:slot-in-attendance-sheet'],
  setup (props, { emit }) {
    const { course } = toRefs(props);
    const $router = useRouter();
    const $store = useStore();

    const isClientInterface = !/\/ad\//.test($router.currentRoute.value.path);
    const attendanceSheetPagination = ref({ page: 1, rowsPerPage: 15 });
    const modalLoading = ref(false);

    const loggedUser = computed(() => $store.state.main.loggedUser);

    const canUpdate = computed(() => {
      const ability = defineAbilitiesFor(pick(loggedUser.value, ['role', 'company', '_id', 'sector']));

      return ability.can('update', 'course_trainee_follow_up');
    });

    const refreshAttendances = async () => emit('refresh-attendances');

    const {
      // Data
      attendanceSheetTableLoading,
      attendanceSheetAdditionModal,
      newAttendanceSheet,
      attendanceSheetColumns,
      attendanceSheetEditionModal,
      editedAttendanceSheet,
      stepsById,
      // Computed
      attendanceSheetVisibleColumns,
      formattedAttendanceSheets,
      notLinkedSlotOptions,
      editionSlotsGroupedByStep,
      isSingleCourse,
      slotInAttendanceSheet,
      // Methods
      disableSheetDeletion,
      disableSheetEdition,
      refreshAttendanceSheets,
      openAttendanceSheetAdditionModal,
      resetAttendanceSheetAdditionModal,
      addAttendanceSheet,
      validateAttendanceSheetDeletion,
      resetAttendanceSheetEditionModal,
      updateAttendanceSheet,
      openAttendanceSheetEditionModal,
      validateAttendanceSheetGeneration,
      // Validations
      attendanceSheetValidations,
    } = useAttendanceSheets(course, isClientInterface, canUpdate, loggedUser, modalLoading, refreshAttendances);

    const isInterCourseInProgress = (attendanceSheet) => {
      if (course.value.type !== INTER_B2B) return false;
      const lastSlot = course.value.slots
        .filter(s => !s.trainees || s.trainees.includes(attendanceSheet.trainee._id))
        .sort(descendingSortBy('startDate'))[0];
      return CompaniDate().isBefore(lastSlot.startDate);
    };

    const formatSingleAttendanceSheetName = (traineeName, slots) => {
      const dates = [...new Set(slots.map(slot => CompaniDate(slot.startDate).format(DD_MM_YYYY)))].join(', ');
      return `${traineeName} - ${dates}`;
    };

    const areSignaturesMissing = slots => slots
      .some(s => !s.traineesSignature || s.traineesSignature.some(signature => !signature.signature));

    const getMissingSignatures = (slots) => {
      const missingSignatureTraineesIds = slots
        .flatMap(s => s.traineesSignature.filter(signature => !signature.signature).map(t => t.traineeId));

      const missingNames = course.value.trainees
        .filter(t => missingSignatureTraineesIds.includes(t._id))
        .map(t => formatIdentity(t.identity, 'FL'));

      return `${formatQuantity('Signature', missingNames.length, 's', false)} de `
        + `${missingNames.join(', ')} ${formatQuantity('manquante', missingNames.length, 's', false)}`;
    };

    watch(slotInAttendanceSheet, value => emit('update:slot-in-attendance-sheet', value), { immediate: true });

    const created = async () => {
      await refreshAttendanceSheets();
    };

    created();

    return {
      // Data
      INTRA,
      INTRA_HOLDING,
      modalLoading,
      attendanceSheetTableLoading,
      attendanceSheetAdditionModal,
      newAttendanceSheet,
      attendanceSheetColumns,
      attendanceSheetPagination,
      attendanceSheetEditionModal,
      editedAttendanceSheet,
      stepsById,
      // Computed
      attendanceSheetVisibleColumns,
      formattedAttendanceSheets,
      canUpdate,
      notLinkedSlotOptions,
      editionSlotsGroupedByStep,
      isSingleCourse,
      loggedUser,
      // Methods
      get,
      disableSheetDeletion,
      disableSheetEdition,
      openAttendanceSheetAdditionModal,
      resetAttendanceSheetAdditionModal,
      addAttendanceSheet,
      validateAttendanceSheetDeletion,
      resetAttendanceSheetEditionModal,
      updateAttendanceSheet,
      openAttendanceSheetEditionModal,
      validateAttendanceSheetGeneration,
      formatSingleAttendanceSheetName,
      areSignaturesMissing,
      getMissingSignatures,
      isInterCourseInProgress,
      // Validations
      attendanceSheetValidations,
    };
  },
};
</script>

<style lang="sass" scoped>
.unsubscribed
  color: $secondary
  line-height: 1
  font-size: 11px
  font-style: italic
  padding-top: 3px
</style>

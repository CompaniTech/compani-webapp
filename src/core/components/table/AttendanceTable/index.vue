<template>
  <div>
    <attendance-indicators v-if="displayIndicators" :course="course" :attendances="attendances" />
    <q-card flat>
      <q-table v-if="courseHasSlot" :rows="traineesWithAttendance" :columns="attendanceColumns" class="q-pa-md table"
        separator="none" :hide-bottom="!noTrainees" :loading="loading" :pagination="attendancePagination">
        <template #header="props">
          <q-tr :props="props">
            <q-th v-for="col in props.cols" :key="col.name" :props="props">
              <div v-if="/(slot)/.test(col.name)">
                <span v-if="isSingleCourse && !isClientInterface">
                  <q-icon v-if="slotInAttendanceSheet[col.slot] === COMPLETED" name="mdi-checkbox-marked" color="green"
                    class="q-py-xs" />
                  <q-icon v-else-if="slotInAttendanceSheet[col.slot] === IN_PROGRESS" name="mdi-checkbox-marked"
                    color="secondary" class="q-py-xs" />
                  <q-icon v-else :class="{ invisible: slotInAttendanceSheet[col.slot] !== MISSING }"
                    name="mdi-alert-box" color="red" class="q-py-xs" />
                </span>
                <div class="text-primary date">{{ col.month }}</div>
                <div class="number">{{ col.day }}</div>
                <div class="text-weight-bold date">{{ col.weekDay }}</div>
                <div class="text-copper-grey-400">
                  <div>{{ col.startHour }}</div>
                  <div>{{ col.endHour }}</div>
                </div>
                <div class="text-copper-grey-800">
                  <q-icon name="supervisor_account" />
                  {{ traineesCount(col.slot) }}
                </div>
                <template v-if="slotCheckboxValue(col.slot, col.trainees, MISSING)">
                  <q-checkbox v-if="canUpdate && course.trainees.length" :model-value="true" dense size="sm"
                    @update:model-value="updateSlotCheckbox(col.slot, col.trainees)" :disable="disableCheckbox"
                    checked-icon="mdi-alert-box" color="secondary" />
                </template>
                <template v-else>
                  <q-checkbox v-if="canUpdate && course.trainees.length" :disable="disableCheckbox"
                    :model-value="slotCheckboxValue(col.slot, col.trainees, PRESENT)" dense size="sm"
                    @update:model-value="updateSlotCheckbox(col.slot, col.trainees)" />
                </template>
              </div>
            </q-th>
          </q-tr>
        </template>
        <template #body="props">
          <q-tr :props="props">
            <q-td v-for="col in props.cols" :key="col.name" :props="props" :class="getDelimiterClass(props.rowIndex)">
              <q-item v-if="col.name === 'trainee'" class="rows">
                <q-item-section avatar>
                  <img class="avatar" :src="props.row.picture ? props.row.picture.link : DEFAULT_AVATAR">
                </q-item-section>
                <q-item-section>
                  <q-item-label v-if="canAccessTrainee" class="ellipsis clickable-name cursor-pointer">
                    <router-link :to="goToLearnerProfile(props.row)">{{ col.value }}</router-link>
                  </q-item-label>
                  <q-item-label v-else class="ellipsis">{{ col.value }}</q-item-label>
                  <q-item-label v-if="props.row.external" class="unsubscribed">Pas inscrit</q-item-label>
                </q-item-section>
              </q-item>
              <q-checkbox v-else-if="attendanceCheckboxValue(col.value, col.slot, MISSING)" :model-value="true" dense
                size="sm" @update:model-value="updateAttendanceCheckbox(col.value, col.slot, props.row.external)"
                :disable="disableCheckbox || !isTraineeConcerned(col.trainees, props.row)"
                checked-icon="mdi-alert-box" color="secondary" />
              <q-checkbox v-else :model-value="attendanceCheckboxValue(col.value, col.slot, PRESENT)" dense size="sm"
                @update:model-value="updateAttendanceCheckbox(col.value, col.slot, props.row.external)"
                :disable="disableCheckbox || !isTraineeConcerned(col.trainees, props.row)" />
            </q-td>
          </q-tr>
        </template>
        <template #no-data>
          <div class="text-center text-italic">Aucun·e stagiaire n'a été ajouté·e à cette formation</div>
        </template>
      </q-table>
      <div v-if="!courseHasSlot" class="text-center text-italic q-pa-lg no-data">
        Aucun créneau n'a été ajouté à cette formation
      </div>
      <ni-button v-if="courseHasSlot && canUpdate && !isSingleCourse" color="primary" icon="add" class="q-mb-sm"
        :disable="loading" label="Ajouter un·e participant·e non inscrit·e"
        @click="openTraineeAttendanceAdditionModal()" />
      <div class="q-pa-md text-14">
        <span><q-icon name="mdi-checkbox-marked" color="primary" class="q-py-xs" />1 clic : présent / </span>
        <span><q-icon name="mdi-alert-box" color="secondary" class="q-py-xs" /> 2 clics : absent / </span>
        <span><q-icon name="mdi-checkbox-blank-outline" class="q-py-xs" /> par défaut : émargement non rempli</span>
      </div>
      <div v-if="isSingleCourse && !isClientInterface" class="q-px-md q-pb-md text-14">
        <span><q-icon name="mdi-checkbox-marked" color="green" class="q-py-xs" />
          feuille d'émargement complète /
        </span>
        <span><q-icon name="mdi-checkbox-marked" color="secondary" class="q-py-xs" />
          feuille d'émargement en attente de signature /
        </span>
        <span><q-icon name="mdi-alert-box" color="red" class="q-py-xs" />
          feuille d'émargement manquante
        </span>
      </div>
    </q-card>

    <attendance-sheet-table :course="course" :can-update="canUpdate"
      @refresh-attendances="refreshAttendances({ course: course._id })"
      @update-slot-in-attendance-sheet="setSlotInAttendanceSheet" />

    <trainee-attendance-creation-modal v-model="traineeAdditionModal" :course="course" @hide="resetNewTraineeAttendance"
      :loading="modalLoading" :validation="attendanceValidations.newTraineeAttendance"
      :trainee-filter-options="traineeFilterOptions" v-model:new-trainee-attendance="newTraineeAttendance"
      :trainees="traineesWithAttendance" @submit="addTrainee" />
  </div>
</template>

<script>
import { useStore } from 'vuex';
import { computed, toRefs, ref } from 'vue';
import { useRouter } from 'vue-router';
import pick from 'lodash/pick';
import {
  DEFAULT_AVATAR,
  TRAINING_ORGANISATION_MANAGER,
  VENDOR_ADMIN,
  PRESENT,
  MISSING,
  COMPLETED,
  IN_PROGRESS,
} from '@data/constants';
import { defineAbilitiesFor, defineAbilitiesForCourse } from '@helpers/ability';
import { descendingSortBy } from '@helpers/dates/utils';
import CompaniDate from '@helpers/dates/companiDates';
import Button from '@components/Button';
import AttendanceIndicators from '@components/courses/AttendanceIndicators';
import AttendanceSheetTable from '@components/table/AttendanceSheetTable';
import { useCourses } from '@composables/courses';
import TraineeAttendanceCreationModal from '../TraineeAttendanceCreationModal';
import { useAttendances } from './Composables/Attendances';

export default {
  name: 'AttendanceTable',
  props: {
    course: { type: Object, default: () => ({}) },
  },
  components: {
    'ni-button': Button,
    'trainee-attendance-creation-modal': TraineeAttendanceCreationModal,
    'attendance-indicators': AttendanceIndicators,
    'attendance-sheet-table': AttendanceSheetTable,
  },
  setup (props) {
    const { course } = toRefs(props);
    const $router = useRouter();
    const $store = useStore();

    const isClientInterface = !/\/ad\//.test($router.currentRoute.value.path);
    const attendancePagination = ref({ rowsPerPage: 0 });
    const modalLoading = ref(false);
    const slotInAttendanceSheet = ref({});

    const loggedUser = computed(() => $store.state.main.loggedUser);

    const canUpdate = computed(() => {
      const ability = defineAbilitiesFor(pick(loggedUser.value, ['role', 'company', '_id', 'sector']));

      return ability.can('update', 'course_trainee_follow_up');
    });

    const canAccessTrainee = computed(() => {
      const ability = defineAbilitiesForCourse(pick(loggedUser.value, ['role']));

      return ability.can('access', 'trainee');
    });

    const isLastSlotStarted = computed(() => {
      if (course.value.slotsToPlan.length) return false;

      const sortedSlots = [...course.value.slots].sort(descendingSortBy('startDate'));
      return CompaniDate().isSameOrAfter(sortedSlots[0].startDate);
    });

    const vendorRole = computed(() => $store.getters['main/getVendorRole']);

    const isRofOrVendorAdmin = computed(() => [TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN].includes(vendorRole.value));

    const displayIndicators = computed(() => !isClientInterface && isRofOrVendorAdmin.value &&
      isLastSlotStarted.value && course.value.trainees.length);

    const {
      // Data
      traineeAdditionModal,
      loading,
      newTraineeAttendance,
      attendances,
      // Computed
      attendanceColumns,
      traineesWithAttendance,
      noTrainees,
      courseHasSlot,
      traineeFilterOptions,
      disableCheckbox,
      canAccessLearnerProfile,
      // Methods
      traineesCount,
      getPotentialTrainees,
      attendanceCheckboxValue,
      refreshAttendances,
      updateAttendanceCheckbox,
      slotCheckboxValue,
      addTrainee,
      resetNewTraineeAttendance,
      openTraineeAttendanceAdditionModal,
      updateSlotCheckbox,
      goToLearnerProfile,
      isTraineeConcerned,
      // Validations
      attendanceValidations,
    } = useAttendances(course, isClientInterface, canUpdate, loggedUser, modalLoading);

    const { isSingleCourse } = useCourses(course);

    const lastPassedSlotId = computed(() => {
      const lastPassedSlot = [...course.value.slots]
        .sort(descendingSortBy('startDate'))
        .find(slot => CompaniDate(slot.startDate).isBefore(CompaniDate()));

      return lastPassedSlot ? lastPassedSlot._id : null;
    });

    const setSlotInAttendanceSheet = (value) => { slotInAttendanceSheet.value = value; };

    const getDelimiterClass = (index) => {
      if (index === course.value.trainees.length) return 'unsubscribed-delimiter';
      if (index === course.value.trainees.length - 1) return 'last-subscribed-interline';
    };

    const scrollToDate = () => {
      const lastPassedSlotIndex = course.value.slots.findIndex(slot => slot._id === lastPassedSlotId.value);
      if (lastPassedSlotIndex >= 0) {
        const column = document.querySelectorAll('th')[lastPassedSlotIndex];
        if (column) column.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    };

    const created = async () => {
      await Promise.all([
        refreshAttendances({ course: course.value._id }),
        ...!isSingleCourse.value ? [getPotentialTrainees()] : [],
      ]);

      if (lastPassedSlotId.value) scrollToDate();
    };

    created();

    return {
      // Data
      DEFAULT_AVATAR,
      MISSING,
      PRESENT,
      COMPLETED,
      IN_PROGRESS,
      loading,
      modalLoading,
      traineeAdditionModal,
      newTraineeAttendance,
      attendancePagination,
      slotInAttendanceSheet,
      attendances,
      // Computed
      canAccessLearnerProfile,
      attendanceColumns,
      noTrainees,
      courseHasSlot,
      traineesWithAttendance,
      traineeFilterOptions,
      canUpdate,
      canAccessTrainee,
      disableCheckbox,
      displayIndicators,
      isSingleCourse,
      isClientInterface,
      // Methods
      attendanceCheckboxValue,
      traineesCount,
      refreshAttendances,
      updateAttendanceCheckbox,
      addTrainee,
      resetNewTraineeAttendance,
      openTraineeAttendanceAdditionModal,
      slotCheckboxValue,
      updateSlotCheckbox,
      getDelimiterClass,
      setSlotInAttendanceSheet,
      goToLearnerProfile,
      isTraineeConcerned,
      // Validations
      attendanceValidations,
    };
  },
};
</script>

<style lang="sass" scoped>
.number
  font-size: 24px
.date
  font-size: 16px
.no-data
  font-size: 12px

.ellipsis
  white-space: nowrap
  overflow: hidden
  text-overflow: ellipsis
  display: block

.table
  thead tr:first-child th:first-child
    background-color: white
  td:first-child
    background-color: white
  th
    border-right: 1px solid $copper-grey-200
  tr:first-child
    td:first-child
      .rows
        border-top: 1px solid $copper-grey-200
        padding-top: 8px
        margin-right: 16px
  tr:last-child
    td:first-child
      .rows
        border-bottom: 1px solid $copper-grey-200
        padding-bottom: 8px
        margin-right: 16px
  td:first-child, th:first-child
    position: sticky
    left: 0
    z-index: 1

.unsubscribed
  color: $secondary
  line-height: 1
  font-size: 11px
  font-style: italic
  padding-top: 3px

.unsubscribed-delimiter
  border-top: 1px solid $copper-grey-200
  padding-top: 16px

.last-subscribed-interline
  padding-bottom: 16px
::v-deep .table thead th .q-checkbox__inner .q-icon
  font-size: 21px
</style>

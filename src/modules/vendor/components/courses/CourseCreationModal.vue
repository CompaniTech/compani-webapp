<template>
  <ni-modal :model-value="modelValue" @update:model-value="input" @hide="hide"
    :container-class="selectedStudyTrack ? 'modal-container-lg' : 'modal-container-sm'">
    <template #title>
        Créer une nouvelle <span class="text-weight-bold">formation</span>
      </template>
      <div :class="{ 'course-fields-grid': selectedStudyTrack }">
        <ni-option-group :model-value="newCourse.type" @update:model-value="updateType($event)" type="radio"
          caption="Type" required-field inline :error="validations.type.$error" :options="courseTypes" />
        <ni-select in-modal :model-value="newCourse.operationsRepresentative" caption="Chargé(e) des opérations"
          @update:model-value="update($event, 'operationsRepresentative')" :options="adminUserOptions"
          @blur="validations.operationsRepresentative.$touch" :error="validations.operationsRepresentative.$error"
          required-field />
        <ni-select in-modal :model-value="newCourse.program" @update:model-value="update($event, 'program')"
          @blur="validations.program.$touch" required-field caption="Programme" :error="validations.program.$error"
          :options="programOptions" />
        <ni-select in-modal :model-value="newCourse.subProgram" @update:model-value="update($event, 'subProgram')"
          @blur="validations.subProgram.$touch" required-field caption="Sous-programme" :options="subProgramOptions"
          :disable="disableSubProgram" :error="validations.subProgram.$error" />
        <ni-select in-modal :model-value="newCourse.tradeName" @update:model-value="update($event, 'tradeName')"
          @blur="validations.tradeName.$touch" required-field caption="Nom commercial" :options="tradeNameOptions"
          :error="validations.tradeName.$error" />
        <company-select v-if="isIntraCourse" in-modal :company="newCourse.company" :validation="validations.company"
          required-field :company-options="companyOptions" @update="update($event, 'company')" />
        <ni-select in-modal :model-value="newCourse.salesRepresentative" caption="Chargé(e) d'accompagnement"
          @update:model-value="update($event, 'salesRepresentative')" :options="adminUserOptions" clearable />
        <ni-select v-if="isIntraHoldingCourse" in-modal :model-value="newCourse.holding"
          @blur="validations.holding.$touch" required-field caption="Société mère" :options="holdingOptions"
          :error="validations.holding.$error" @update:model-value="update($event, 'holding')" />
        <ni-date-input caption="Date de démarrage souhaitée" :model-value="newCourse.estimatedStartDate" in-modal
          @update:model-value="update($event, 'estimatedStartDate')" />
        <ni-input v-if="isIntraCourse || isIntraHoldingCourse" in-modal required-field type="number"
          caption="Nombre d'inscrits max" :model-value="newCourse.maxTrainees" @blur="validations.maxTrainees.$touch"
          :error="validations.maxTrainees.$error" :error-message="maxTraineesErrorMessage"
          @update:model-value="update($event, 'maxTrainees')" />
        <ni-select v-if="isSingleCourse" in-modal caption="Apprenant" :model-value="newCourse.trainee"
          @update:model-value="update($event, 'trainee')" required-field :options="traineeOptions" option-slot
          :error="validations.trainee.$error">
          <template #option="{ scope }">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label class="details">
                  <div class="q-ms-xs">{{ scope.opt.company }}</div>
                </q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </ni-select>
        <ni-input v-if="isIntraCourse || isSingleCourse" :model-value="newCourse.expectedBillsCount" type="number"
          @update:model-value="update($event, 'expectedBillsCount')" caption="Nombre de factures" in-modal
          :error="validations.expectedBillsCount.$error" :error-message="expectedBillsCountErrorMessage"
          @blur="validations.expectedBillsCount.$touch" required-field />
        <ni-select in-modal :model-value="newCourse.certificateGenerationMode"
          caption="Mode de génération des certificats" @update:model-value="update($event, 'certificateGenerationMode')"
          :options="CERTIFICATE_GENERATION_MODE" :error="validations.certificateGenerationMode.$error" required-field />
        <ni-input v-if="!isSingleCourse" in-modal :model-value="newCourse.misc"
          @update:model-value="update($event.trim(), 'misc')" caption="Informations Complémentaires" />
        <ni-input v-if="isSingleCourse || isIntraCourse" in-modal :model-value="newCourse.prices.global"
          @update:model-value="update($event.trim(), 'prices.global')" caption="Prix de la formation" suffix="€"
          :error="validations.prices.global.$error" :error-message="globalPriceErrorMessage" type="number" />
        <ni-input v-if="isSingleCourse || isIntraCourse" in-modal :model-value="newCourse.prices.trainerFees"
          @update:model-value="update($event.trim(), 'prices.trainerFees')" caption="Frais de gestion" suffix="€"
          :error="validations.prices.trainerFees.$error" :error-message="trainerFeesErrorMessage" type="number" />
        <q-checkbox in-modal :model-value="newCourse.hasCertifyingTest" label="La formation est certifiante" dense
          @update:model-value="update($event, 'hasCertifyingTest')" class="q-mb-lg" />
      </div>
      <template v-if="isSingleCourse && studyTrackOptions.length">
        <q-separator class="q-my-lg" />
        <p class="study-track-title">Parcours type · {{ subProgramName }}</p>
        <ni-select in-modal :model-value="selectedStudyTrack" :options="studyTrackOptions"
          @update:model-value="selectStudyTrack" />
        <template v-if="selectedStudyTrack">
          <q-checkbox :model-value="!!newCourse.studyTrack.isReusable" dense class="q-mb-md"
            label="Rendre ce parcours modifié réutilisable pour d'autres formations"
            @update:model-value="updateStudyTrack($event, 'isReusable')" />
          <ni-input v-if="newCourse.studyTrack.isReusable" in-modal required-field caption="Nom du parcours"
            :model-value="newCourse.studyTrack.name" :error="validations.studyTrack.name.$error"
            :error-message="studyTrackNameError" @blur="validations.studyTrack.name.$touch"
            @update:model-value="updateStudyTrack($event.trim(), 'name')" />
          <study-track-table :study-track="newCourse.studyTrack" :validations="validations.studyTrack"
            :show-errors="showErrors" @update:study-track="update($event, 'studyTrack')"
            :reference="selectedStudyTrack" @update:has-modifications="hasModifications = $event" />
        </template>
      </template>
      <template #footer>
        <q-btn no-caps class="full-width modal-btn" label="Créer la formation" color="primary" :loading="loading"
          icon-right="add" @click="submit" />
      </template>
    </ni-modal>
</template>

<script>
import { ref, computed, toRefs, watch, nextTick } from 'vue';
import { useQuasar } from 'quasar';
import get from 'lodash/get';
import set from 'lodash/set';
import omit from 'lodash/omit';
import Modal from '@components/modal/Modal';
import Select from '@components/form/Select';
import CompanySelect from '@components/form/CompanySelect';
import DateInput from '@components/form/DateInput';
import OptionGroup from '@components/form/OptionGroup';
import Input from '@components/form/Input';
import StudyTrackTable from 'src/modules/vendor/components/programs/StudyTrackTable';
import {
  GROUP_COURSE_TYPES,
  REQUIRED_LABEL,
  INTRA,
  INTRA_HOLDING,
  PUBLISHED,
  CERTIFICATE_GENERATION_MODE,
  SINGLE,
  TRAINEE,
} from '@data/constants';
import { formatAndSortOptions, formatAndSortCompanyOptions } from '@helpers/utils';

export default {
  name: 'CourseCreationModal',
  props: {
    modelValue: { type: Boolean, default: false },
    newCourse: { type: Object, default: () => ({}) },
    programs: { type: Array, default: () => [] },
    companies: { type: Array, default: () => [] },
    holdingOptions: { type: Array, default: () => [] },
    adminUserOptions: { type: Array, default: () => [] },
    validations: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
    traineeOptions: { type: Array, default: () => [] },
    courseTypes: { type: Array, default: () => GROUP_COURSE_TYPES },
    studyTrackList: { type: Array, default: () => [] },
  },
  components: {
    'ni-option-group': OptionGroup,
    'ni-modal': Modal,
    'ni-select': Select,
    'company-select': CompanySelect,
    'ni-input': Input,
    'ni-date-input': DateInput,
    'study-track-table': StudyTrackTable,
  },
  emits: [
    'hide',
    'update:model-value',
    'submit',
    'update:new-course',
    'select-study-track',
  ],
  setup (props, { emit }) {
    const $q = useQuasar();
    const { programs, validations, newCourse, companies, traineeOptions, studyTrackList } = toRefs(props);

    const subProgramOptions = ref([]);
    const tradeNameOptions = ref([]);
    const disableSubProgram = ref(false);
    const showErrors = ref(false);
    const selectedStudyTrack = ref(null);
    const hasModifications = ref(false);

    const programOptions = computed(() => programs.value
      .map((p) => {
        const blendedPublishedSubPrograms = p.subPrograms
          .filter(sp => !sp.isStrictlyELearning && sp.status === PUBLISHED);

        return {
          label: p.name,
          value: p._id,
          disable: !blendedPublishedSubPrograms.length,
          blendedPublishedSubPrograms,
          tradeNames: p.tradeNames,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label)));

    const maxTraineesErrorMessage = computed(() => {
      if (get(validations.value, 'maxTrainees.required.$response') === false) return REQUIRED_LABEL;
      if (get(validations.value, 'maxTrainees.strictPositiveNumber.$response') === false ||
        get(validations.value, 'maxTrainees.integerNumber.$response') === false) {
        return 'Nombre non valide';
      }
      return '';
    });

    const expectedBillsCountErrorMessage = computed(() => {
      if (validations.value.expectedBillsCount.required.$response === false) return REQUIRED_LABEL;
      return 'Nombre non valide';
    });

    const globalPriceErrorMessage = computed(() => {
      if (validations.value.prices.global.required.$response === false) return REQUIRED_LABEL;
      return 'Nombre non valide';
    });

    const trainerFeesErrorMessage = computed(() => 'Nombre non valide');

    const isIntraCourse = computed(() => newCourse.value.type === INTRA);

    const isIntraHoldingCourse = computed(() => newCourse.value.type === INTRA_HOLDING);

    const isSingleCourse = computed(() => newCourse.value.type === SINGLE);

    const companyOptions = computed(() => formatAndSortCompanyOptions(companies.value));

    const studyTrackNameError = computed(() => (
      validations.value.studyTrack.name.notAlreadyUsed.$response === false
        ? 'Un parcours porte déjà ce nom pour ce sous-programme'
        : REQUIRED_LABEL
    ));

    const subProgramName = computed(() => (
      subProgramOptions.value.find(sp => sp.value === newCourse.value.subProgram)?.label || ''
    ));

    const studyTrackOptions = computed(() => (
      studyTrackList.value
        .filter(st => st.subProgram === newCourse.value.subProgram)
        .map(st => ({ label: st.name, value: st }))
    ));

    const hide = () => {
      selectedStudyTrack.value = null;
      hasModifications.value = false;
      showErrors.value = false;
      emit('hide');
    };

    const input = event => emit('update:model-value', event);

    const submit = () => {
      showErrors.value = true;
      if (!selectedStudyTrack.value || !hasModifications.value || validations.value.$invalid) return emit('submit');

      return $q.dialog({
        title: 'Confirmation',
        message: '<b>La modification d’un parcours type est une opération sensible</b> : valide cette modification '
          + 'avec ton/ta manager avant de l’enregistrer.',
        html: true,
        ok: 'Enregistrer',
        cancel: 'Annuler',
      }).onOk(() => emit('submit'));
    };

    const updateStudyTrack = (event, path) => {
      const isNotReusable = path === 'isReusable' && event === false;
      update({ ...newCourse.value.studyTrack, [path]: event, ...(isNotReusable && { name: '' }) }, 'studyTrack');
      if (isNotReusable) validations.value.studyTrack.name.$reset();
    };

    const selectStudyTrack = (studyTrack) => {
      selectedStudyTrack.value = studyTrack;
      emit('select-study-track', studyTrack);
    };

    const updateType = (event) => {
      emit(
        'update:new-course',
        {
          ...omit(newCourse.value, ['company', 'holding', 'maxTrainees', 'expectedBillsCount', 'trainee', 'prices']),
          ...(event === INTRA && {
            maxTrainees: '8',
            expectedBillsCount: '0',
            prices: { global: '', trainerFees: '' },
          }),
          ...(event === INTRA_HOLDING && { maxTrainees: '8' }),
          type: event,
        }
      );
    };

    const update = async (event, path) => {
      emit('update:new-course', set({ ...newCourse.value }, path, event));
      if (path === TRAINEE) {
        await nextTick();
        emit(
          'update:new-course',
          set({ ...newCourse.value }, 'misc', traineeOptions.value.find(o => o.value === event).label)
        );
      }
    };

    watch(
      () => newCourse.value.program,
      async (value) => {
        const selectedProgram = programOptions.value.find(p => p.value === value);
        if (selectedProgram) {
          const { blendedPublishedSubPrograms } = selectedProgram;

          subProgramOptions.value = formatAndSortOptions(blendedPublishedSubPrograms, 'name');
          disableSubProgram.value = !subProgramOptions.value.length;

          if (subProgramOptions.value.length === 1) await update(subProgramOptions.value[0].value, 'subProgram');
          else await update('', 'subProgram');

          tradeNameOptions.value = [
            { label: selectedProgram.label, value: selectedProgram.label },
            ...(selectedProgram.tradeNames || []).map(name => ({ label: name.name, value: name.name })),
          ];
          if (tradeNameOptions.value.length === 1) await update(tradeNameOptions.value[0].value, 'tradeName');
          else await update('', 'tradeName');
        }
      }
    );

    watch(
      () => newCourse.value.subProgram,
      (subProgramId) => {
        const defaultStudyTrack = studyTrackList.value.find(st => st.subProgram === subProgramId && st.isDefault);
        selectStudyTrack(defaultStudyTrack || null);
      }
    );

    watch(
      () => newCourse.value.company,
      (companyId) => {
        const selectedCompany = companies.value.find(c => c._id === companyId);

        const value = get(selectedCompany, 'salesRepresentative') || '';
        update(value, 'salesRepresentative');
      }
    );

    return {
      // Data
      CERTIFICATE_GENERATION_MODE,
      REQUIRED_LABEL,
      subProgramOptions,
      disableSubProgram,
      selectedStudyTrack,
      hasModifications,
      showErrors,
      // Computed
      programOptions,
      tradeNameOptions,
      maxTraineesErrorMessage,
      expectedBillsCountErrorMessage,
      globalPriceErrorMessage,
      trainerFeesErrorMessage,
      isIntraCourse,
      isIntraHoldingCourse,
      companyOptions,
      isSingleCourse,
      studyTrackOptions,
      subProgramName,
      studyTrackNameError,
      // Methods
      hide,
      input,
      submit,
      updateType,
      update,
      updateStudyTrack,
      selectStudyTrack,
    };
  },
};
</script>

<style lang="sass" scoped>
.details
  font-size: 14px
  color: $copper-grey-500
.course-fields-grid
  display: grid
  grid-template-columns: repeat(3, minmax(0, 1fr))
  gap: 0 24px
  @media (max-width: 767px)
    grid-template-columns: minmax(0, 1fr)
.study-track-title
  font-size: 20px
  font-weight: bold
  margin-bottom: 16px
</style>

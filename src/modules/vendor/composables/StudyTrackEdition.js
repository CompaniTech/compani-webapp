import { ref, computed } from 'vue';
import { useQuasar } from 'quasar';
import cloneDeep from 'lodash/cloneDeep';
import useVuelidate from '@vuelidate/core';
import { studyTrackValidation } from '@helpers/studyTracks';
import StudyTracks from '@api/StudyTracks';
import { hoursToSeconds, secondsToHours } from '@helpers/dates/utils';
import { E_LEARNING, DEFAULT_STUDY_TRACK_MONTHS } from '@data/constants';
import { NotifyNegative, NotifyWarning, NotifyPositive } from '@components/popup/notify';

export const useStudyTrackEdition = (modalLoading, refreshProgram) => {
  const $q = useQuasar();
  const studyTrackCreationModal = ref(false);
  const studyTrackEditionModal = ref(false);
  const studyTrackVisualisationModal = ref(false);

  const newStudyTrack = ref({
    subProgram: { _id: '', steps: [] },
    name: '',
    monthsCount: DEFAULT_STUDY_TRACK_MONTHS,
    detailsPerStep: [],
    milestones: [],
  });
  const editedStudyTrack = ref({
    name: '',
    monthsCount: DEFAULT_STUDY_TRACK_MONTHS,
    detailsPerStep: [],
    milestones: [],
  });
  const editedStudyTrackId = ref('');
  const reference = ref(null);
  const isEditionDisabled = ref(false);

  const rules = computed(() => ({
    newStudyTrack: studyTrackValidation(true),
    editedStudyTrack: studyTrackValidation(true),
  }));
  const v$ = useVuelidate(rules, { newStudyTrack, editedStudyTrack });

  const formatPayload = (studyTrack) => {
    const { detailsPerStep, eLearningDurations, milestones } = studyTrack;

    return {
      name: studyTrack.name,
      ...studyTrack.subProgram && { subProgram: studyTrack.subProgram._id },
      detailsPerStep: detailsPerStep.map(d => ({
        step: d.step,
        durations: d.durations.map(hoursToSeconds),
        ...d.targets.length && { targets: d.targets },
      })),
      ...eLearningDurations && { eLearningDurations: eLearningDurations.map(hoursToSeconds) },
      ...milestones.length && { milestones },
    };
  };

  const openStudyTrackCreationModal = (subProgram) => {
    const steps = subProgram.steps.filter(s => s.type !== E_LEARNING);
    const hasELearning = subProgram.steps.some(s => s.type === E_LEARNING);
    const emptyDurations = () => Array(DEFAULT_STUDY_TRACK_MONTHS).fill(0);

    newStudyTrack.value = {
      name: '',
      monthsCount: DEFAULT_STUDY_TRACK_MONTHS,
      milestones: [],
      subProgram: { _id: subProgram._id, steps: steps.map(s => ({ _id: s._id, name: s.name })) },
      detailsPerStep: steps.map(s => ({ step: s._id, durations: emptyDurations(), targets: [] })),
      ...hasELearning && { eLearningDurations: emptyDurations() },
    };
    studyTrackCreationModal.value = true;
  };

  const resetStudyTrackCreationModal = () => {
    newStudyTrack.value = {
      subProgram: { _id: '', steps: [] },
      name: '',
      monthsCount: DEFAULT_STUDY_TRACK_MONTHS,
      detailsPerStep: [],
      milestones: [],
    };
    v$.value.newStudyTrack.$reset();
  };

  const createStudyTrack = async () => {
    try {
      v$.value.newStudyTrack.$touch();
      if (v$.value.newStudyTrack.$error) return NotifyWarning('Champ(s) invalide(s).');

      modalLoading.value = true;
      await StudyTracks.create(formatPayload(newStudyTrack.value));
      NotifyPositive('Parcours type créé.');
      studyTrackCreationModal.value = false;
      await refreshProgram();
    } catch (e) {
      console.error(e);
      if (e.data && [403, 409].includes(e.data.statusCode) && e.data.message) return NotifyWarning(e.data.message);
      NotifyNegative('Erreur lors de la création du parcours type.');
    } finally {
      modalLoading.value = false;
    }

    return null;
  };

  const formatStudyTrackForForm = (studyTrack) => {
    const details = studyTrack.detailsPerStep || [];
    const { eLearningDurations } = studyTrack;

    return {
      name: studyTrack.name || '',
      subProgram: {
        _id: studyTrack.subProgram,
        steps: details.map(d => ({ _id: d.step._id, name: d.step.name })),
      },
      monthsCount: (details.length ? details[0].durations : eLearningDurations).length,
      detailsPerStep: details.map(d => ({
        step: d.step._id,
        durations: d.durations.map(secondsToHours),
        targets: d.targets || [],
      })),
      ...eLearningDurations && { eLearningDurations: eLearningDurations.map(secondsToHours) },
      milestones: studyTrack.milestones || [],
    };
  };

  const openStudyTrackEditionModal = () => {
    studyTrackVisualisationModal.value = false;
    studyTrackEditionModal.value = true;
  };

  const openStudyTrackVisualisationModal = (subProgram) => {
    const { studyTrack } = subProgram;
    editedStudyTrackId.value = studyTrack._id;
    editedStudyTrack.value = formatStudyTrackForForm(studyTrack);
    reference.value = cloneDeep(studyTrack);
    isEditionDisabled.value = !!subProgram.archivedAt;
    studyTrackVisualisationModal.value = true;
  };

  const confirmStudyTrackEditionClose = () => {
    $q.dialog({
      title: 'Confirmation',
      message: 'Êtes-vous sûr(e) de vouloir quitter sans enregistrer les modifications&nbsp;?',
      html: true,
      ok: 'Oui',
      cancel: 'Non',
    }).onOk(() => { studyTrackEditionModal.value = false; });
  };

  const resetStudyTrackEditionModal = () => {
    editedStudyTrack.value = {
      name: '',
      monthsCount: DEFAULT_STUDY_TRACK_MONTHS,
      detailsPerStep: [],
      milestones: [],
    };
    editedStudyTrackId.value = '';
    reference.value = null;
    v$.value.editedStudyTrack.$reset();
  };

  const editStudyTrack = async () => {
    try {
      v$.value.editedStudyTrack.$touch();
      if (v$.value.editedStudyTrack.$error) return NotifyWarning('Champ(s) invalide(s).');

      modalLoading.value = true;
      await StudyTracks.update(editedStudyTrackId.value, formatPayload(editedStudyTrack.value));
      NotifyPositive('Parcours type modifié.');
      studyTrackEditionModal.value = false;
      await refreshProgram();
    } catch (e) {
      console.error(e);
      if (e.data && [403, 409].includes(e.data.statusCode) && e.data.message) return NotifyWarning(e.data.message);
      NotifyNegative('Erreur lors de la modification du parcours type.');
    } finally {
      modalLoading.value = false;
    }

    return null;
  };

  return {
    studyTrackCreationModal,
    studyTrackEditionModal,
    studyTrackVisualisationModal,
    newStudyTrack,
    editedStudyTrack,
    reference,
    isEditionDisabled,
    v$,
    // Methods
    openStudyTrackCreationModal,
    resetStudyTrackCreationModal,
    createStudyTrack,
    openStudyTrackEditionModal,
    confirmStudyTrackEditionClose,
    resetStudyTrackEditionModal,
    editStudyTrack,
    openStudyTrackVisualisationModal,
  };
};

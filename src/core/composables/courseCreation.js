import { ref } from 'vue';
import get from 'lodash/get';
import omit from 'lodash/omit';
import pickBy from 'lodash/pickBy';
import Courses from '@api/Courses';
import StudyTracks from '@api/StudyTracks';
import { NotifyNegative, NotifyPositive, NotifyWarning } from '@components/popup/notify';
import { BLENDED, OPERATIONS } from '@data/constants';
import { hoursToSeconds } from '@helpers/dates/utils';

export const useCourseCreation = (newCourse, activeCourses, archivedCourses, v$) => {
  const modalLoading = ref(false);
  const courseCreationModal = ref(false);
  const studyTrackList = ref([]);

  const refreshActiveCourses = async (types) => {
    try {
      const courseList = await Courses
        .list({ format: BLENDED, action: OPERATIONS, isArchived: false, type: types });
      activeCourses.value = courseList;
    } catch (e) {
      console.error(e);
      activeCourses.value = [];
    }
  };

  const refreshArchivedCourses = async (types) => {
    try {
      const archivedCourseList = await Courses
        .list({ format: BLENDED, action: OPERATIONS, isArchived: true, type: types });
      archivedCourses.value = archivedCourseList;
    } catch (e) {
      console.error(e);
      archivedCourses.value = [];
    }
  };

  const formatStudyTrackPayload = (studyTrack) => {
    const { detailsPerStep, eLearningDurations, milestones, isReusable, name } = studyTrack;

    return {
      ...isReusable && { name, isReusable },
      subProgram: studyTrack.subProgram._id,
      detailsPerStep: detailsPerStep.map(d => ({
        step: d.step,
        durations: d.durations.map(hoursToSeconds),
        ...d.targets.length && { targets: d.targets },
      })),
      ...eLearningDurations && { eLearningDurations: eLearningDurations.map(hoursToSeconds) },
      ...milestones.length && { milestones },
    };
  };

  const refreshStudyTracks = async () => {
    try {
      studyTrackList.value = await StudyTracks.list();
    } catch (e) {
      console.error(e);
      studyTrackList.value = [];
    }
  };

  const createCourseStudyTrack = async (payload) => {
    try {
      await StudyTracks.create(payload);
      if (payload.isReusable) await refreshStudyTracks();
    } catch (e) {
      console.error(e);
      NotifyNegative('La formation a été créée, mais son parcours type n\'a pas pu être enregistré.');
    }
  };

  const createCourse = async (types) => {
    try {
      v$.value.newCourse.$touch();
      if (v$.value.newCourse.$error) return NotifyWarning('Champ(s) invalide(s)');

      modalLoading.value = true;
      const course = await Courses.create({
        ...pickBy(omit(newCourse.value, ['program', 'prices', 'studyTrack'])),
        ...get(newCourse.value, 'prices.global') && {
          prices: {
            global: newCourse.value.prices.global,
            ...newCourse.value.prices.trainerFees && { trainerFees: newCourse.value.prices.trainerFees },
          },
        },
        hasCertifyingTest: newCourse.value.hasCertifyingTest,
      });

      courseCreationModal.value = false;
      NotifyPositive('Formation créée.');

      if (get(newCourse.value, 'studyTrack.subProgram._id')) {
        const payload = formatStudyTrackPayload(newCourse.value.studyTrack);
        await createCourseStudyTrack({ ...payload, course: course._id });
      }
      await refreshActiveCourses(types);
    } catch (e) {
      console.error(e);
      NotifyNegative('Impossible de créer la formation.');
    } finally {
      modalLoading.value = false;
    }
  };

  return {
    // Data
    modalLoading,
    courseCreationModal,
    studyTrackList,
    // Methods
    createCourse,
    refreshActiveCourses,
    refreshArchivedCourses,
    refreshStudyTracks,
  };
};

import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { subject } from '@casl/ability';
import get from 'lodash/get';
import pick from 'lodash/pick';
import Courses from '@api/Courses';
import { NotifyNegative } from '@components/popup/notify';
import { INTRA, COURSE_TYPES, INTRA_HOLDING, INTER_B2B, SINGLE, DD_MM_YYYY } from '@data/constants';
import {
  formatIdentity,
  formatDownloadName,
  readAPIResponseWithTypeArrayBuffer,
} from '@helpers/utils';
import { composeCourseName, isInterrupted } from '@helpers/courses';
import { downloadFile } from '@helpers/file';
import { defineAbilitiesForCourse } from '@helpers/ability';
import CompaniDate from '@helpers/dates/companiDates';
import CompaniDuration from '@helpers/dates/companiDurations';
import { ascendingSort } from '@helpers/dates/utils';

export const useCourses = (course) => {
  const $store = useStore();
  const $router = useRouter();
  const $q = useQuasar();

  const pdfLoading = ref(false);
  const courseLoading = ref(false);

  const isIntraCourse = computed(() => (get(course.value, 'type') === INTRA));

  const isInterCourse = computed(() => (get(course.value, 'type') === INTER_B2B));

  const isIntraHoldingCourse = computed(() => (get(course.value, 'type') === INTRA_HOLDING));

  const isSingleCourse = computed(() => (get(course.value, 'type') === SINGLE));

  const isVendorInterface = /\/ad\//.test($router.currentRoute.value.path);

  const isClientInterface = !isVendorInterface;

  const followUpMissingInfo = computed(() => {
    const missingInfo = [];
    if (!get(course.value, 'trainers', []).some(t => t._id)) missingInfo.push('l\'intervenant(e)');
    if (!course.value.slots || !course.value.slots.length) missingInfo.push('minimum 1 créneau');

    return missingInfo;
  });

  const followUpDisabled = computed(() => followUpMissingInfo.value.length > 0);

  const disableAttendanceSheetDownload = computed(() => followUpDisabled.value || pdfLoading.value);

  const isArchived = computed(() => !!course.value.archivedAt);

  const isIntraOrIntraHoldingOrVendor =
    computed(() => isIntraCourse.value || isIntraHoldingCourse.value || isVendorInterface);

  const vendorRole = computed(() => $store.getters['main/getVendorRole']);

  const courseType = computed(() => {
    const type = COURSE_TYPES.find(t => t.value === get(course.value, 'type'));
    return type ? type.label : '';
  });

  const trainersName = computed(() => get(course.value, 'trainers', [])
    .map(trainer => formatIdentity(trainer.identity, 'FL'))
    .join(', '));

  const salesRepresentativeName = computed(
    () => formatIdentity(get(course.value, 'salesRepresentative.identity'), 'FL')
  );

  const loggedUser = computed(() => $store.state.main.loggedUser);

  const displaySalesRepresentative = computed(() => {
    const ability = defineAbilitiesForCourse(pick(loggedUser.value, ['role']));

    const canReadSalesRepresentative = ability.can('read', subject('Course', course.value), 'sales_representative');
    return canReadSalesRepresentative && get(course.value, 'salesRepresentative._id');
  });

  const isConsultingCourse = computed(() => process.env.CONSULTING_PROGRAM_IDS
    .split(',')
    .includes(get(course.value, 'subProgram.program._id')));

  const effectiveMonth = computed(() => {
    const slotStartDates = course.value.slots.filter(s => !!s.startDate).map(s => s.startDate);
    if (!slotStartDates.length) return null;

    const firstSlotDate = CompaniDate([...slotStartDates].sort(ascendingSort)[0]);
    const now = CompaniDate();
    if (now.isBefore(firstSlotDate)) return null;

    const interruptionsDuration = (course.value.interruptionDates || []).reduce((acc, interruption) => {
      const start = CompaniDate(interruption.startDate).isAfter(firstSlotDate)
        ? CompaniDate(interruption.startDate)
        : firstSlotDate;
      const end = interruption.endDate && CompaniDate(interruption.endDate).isBefore(now)
        ? CompaniDate(interruption.endDate)
        : now;
      if (!end.isAfter(start)) return acc;

      return acc.add(end.diff(start, 'seconds'));
    }, CompaniDuration());

    const todayLessInterruptions = now.subtract(interruptionsDuration.toISO());
    const { year: startYear, month: startMonth } = firstSlotDate.getUnits(['year', 'month']);
    const { year: endYear, month: endMonth } = todayLessInterruptions.getUnits(['year', 'month']);

    let elapsedMonths = (endYear - startYear) * 12 + (endMonth - startMonth);
    if (firstSlotDate.add(`P${elapsedMonths}M`).isAfter(todayLessInterruptions)) elapsedMonths -= 1;

    return elapsedMonths + 1;
  });

  const headerInfo = computed(() => {
    const isCourseInterrupted = isInterrupted(course.value.interruptionDates);

    const interruptedLabel = `Périodes de pause : ${(course.value.interruptionDates || [])
      .map((dates) => {
        if (dates.endDate) {
          return ` du ${CompaniDate(dates.startDate).format(DD_MM_YYYY)}
            au ${CompaniDate(dates.endDate).format(DD_MM_YYYY)}`;
        }
        return ` depuis le ${CompaniDate(dates.startDate).format(DD_MM_YYYY)}`;
      })
      .join(',')
    }`;

    return [
      { icon: 'bookmark_border', label: courseType.value },
      ...(displaySalesRepresentative.value ? [{ icon: 'fa fa-handshake', label: salesRepresentativeName.value }] : []),
      ...(trainersName.value ? [{ icon: 'emoji_people', label: trainersName.value }] : []),
      ...(course.value.archivedAt
        ? [{
          icon: 'circle',
          label: course.value.isAbandoned ? 'Archivée (abandon)' : 'Archivée',
          iconClass: 'info-archived',
        }]
        : []),
      ...(isCourseInterrupted && !course.value.archivedAt
        ? [{ icon: 'circle', label: 'En pause', iconClass: 'info-warning', class: 'text-orange' }]
        : []
      ),
      ...(course.value.interruptionDates ? [{ icon: 'pause', label: interruptedLabel }] : []),
      ...(isConsultingCourse.value
        ? [{ icon: 'mdi-account-tie', label: 'Action de conseil' }]
        : [{ icon: 'mdi-human-male-board', label: 'Action de formation' }]
      ),
    ];
  });

  const validateAttendanceSheetDownload = async () => {
    if (isIntraCourse.value || isIntraHoldingCourse.value) {
      $q.dialog({
        title: 'Pré-remplir les feuilles d\'émargement',
        message: 'Voulez-vous que les feuilles d\'émargement soient pré-remplies avec l\'identité des stagiaires ?',
        ok: 'Oui',
        cancel: 'Non',
        persistent: true,
      })
        .onOk(() => downloadAttendanceSheet(true))
        .onCancel(() => downloadAttendanceSheet(false));
    } else {
      await downloadAttendanceSheet();
    }
  };

  const refreshCourse = async () => {
    try {
      courseLoading.value = true;
      await $store.dispatch('course/fetchCourse', { courseId: course.value._id });
    } catch (e) {
      console.error(e);
    } finally {
      courseLoading.value = false;
    }
  };

  const downloadAttendanceSheet = async (isPreFilled = false) => {
    if (disableAttendanceSheetDownload.value) return;

    try {
      pdfLoading.value = true;
      const pdf = await Courses.downloadAttendanceSheet(course.value._id, isPreFilled && { isPreFilled });
      const formattedName = formatDownloadName(`feuilles d'emargement ${composeCourseName(course.value, true)}`);
      const pdfName = `${formattedName}.pdf`;
      downloadFile(pdf, pdfName, 'application/octet-stream');
    } catch (e) {
      console.error(e);
      const decodedRep = readAPIResponseWithTypeArrayBuffer(e);
      if (decodedRep.statusCode === 404 && decodedRep.message) return NotifyNegative(decodedRep.message);
      NotifyNegative('Erreur lors du téléchargement de la feuille d\'émargement.');
    } finally {
      pdfLoading.value = false;
    }
  };

  return {
    // Computed
    isIntraCourse,
    isInterCourse,
    isIntraHoldingCourse,
    isSingleCourse,
    isConsultingCourse,
    effectiveMonth,
    courseType,
    headerInfo,
    vendorRole,
    disableAttendanceSheetDownload,
    isVendorInterface,
    isClientInterface,
    isIntraOrIntraHoldingOrVendor,
    followUpDisabled,
    isArchived,
    pdfLoading,
    courseLoading,
    followUpMissingInfo,
    // Methods
    validateAttendanceSheetDownload,
    refreshCourse,
  };
};

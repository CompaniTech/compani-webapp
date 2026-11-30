<template>
  <div v-if="displayMetaInfos">
    <q-card class="q-my-md" flat>
      <p class="q-pa-md section-title text-weight-bold ">Données générales *</p>
      <div class="meta-infos">
        <div class="column items-center">
          <ni-indicator :indicator="registeredTraineesCount" />
          <span class="text-center">
            {{ formatQuantity('apprenant·e inscrit·e', registeredTraineesCount, 's', false) }}
          </span>
        </div>
        <div class="column items-center">
          <ni-indicator :indicator="presentTraineesCount" />
          <span class="text-center">
            {{ formatQuantity('apprenant·e inscrit·e', presentTraineesCount, 's', false) }}
            présent·es<br>au moins une fois
          </span>
        </div>
        <div class="column items-center">
          <ni-indicator :indicator="absenceRate" is-percentage />
          <span class="text-center">de taux d'absence</span>
        </div>
        <div class="column items-center">
          <ni-indicator :indicator="realAbsenceRate" is-percentage />
          <span class="text-center">de taux d'absence réel **</span>
        </div>
      </div>
      <div class="column q-my-md">
        <span class="meta-infos-footer">
          * Ces données ne prennent pas en compte les émargements des stagiaires non-inscrits<br>
        </span>
        <span class="meta-infos-footer">
          ** Taux d'absence réel : ne prend en compte que les apprenant·es inscrit·es présent·es au moins une fois
        </span>
      </div>
    </q-card>
  </div>
</template>

<script>
import { useStore } from 'vuex';
import { computed, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN, PRESENT, MISSING } from '@data/constants';
import { descendingSortBy } from '@helpers/dates/utils';
import { formatQuantity } from '@helpers/utils';
import CompaniDate from '@helpers/dates/companiDates';
import { multiply, divide } from '@helpers/numbers';
import Indicator from '@components/courses/Indicator';

export default {
  name: 'AttendanceIndicators',
  props: {
    course: { type: Object, default: () => ({}) },
    attendances: { type: Array, default: () => [] },
  },
  components: {
    'ni-indicator': Indicator,
  },
  setup (props) {
    const { course, attendances } = toRefs(props);
    const $router = useRouter();
    const $store = useStore();

    const isClientInterface = !/\/ad\//.test($router.currentRoute.value.path);

    const vendorRole = computed(() => $store.getters['main/getVendorRole']);

    const isRofOrVendorAdmin = computed(() => [TRAINING_ORGANISATION_MANAGER, VENDOR_ADMIN].includes(vendorRole.value));

    const isLastSlotStarted = computed(() => {
      if (course.value.slotsToPlan.length) return false;

      const sortedSlots = [...course.value.slots].sort(descendingSortBy('startDate'));
      return CompaniDate().isSameOrAfter(sortedSlots[0].startDate);
    });

    const registeredTraineesCount = computed(() => course.value.trainees.length);

    const displayMetaInfos = computed(() => !isClientInterface && isRofOrVendorAdmin.value && isLastSlotStarted.value &&
      registeredTraineesCount.value);

    const attendancesForRegisteredTrainees = computed(() => attendances.value
      .filter(a => course.value.trainees.some(t => t._id === a.trainee)));

    const traineesWithPresences = computed(() => course.value.trainees
      .map(trainee => attendancesForRegisteredTrainees.value.filter(a => a.trainee === trainee._id))
      .filter(traineeAttendances => traineeAttendances.some(a => a.status === PRESENT)));

    const presentTraineesCount = computed(() => traineesWithPresences.value.length);

    const absenceRate = computed(() => {
      const numerator = attendancesForRegisteredTrainees.value.filter(a => a.status === MISSING).length;
      const denominator = attendancesForRegisteredTrainees.value.length;
      const res = denominator ? multiply(divide(numerator, denominator), 100) : 100;
      return Math.round(res);
    });

    const realAbsenceRate = computed(() => {
      const denominator = traineesWithPresences.value.flat().length;
      const numerator = traineesWithPresences.value.flat().filter(a => a.status === MISSING).length;
      const res = denominator ? multiply(divide(numerator, denominator), 100) : 100;
      return Math.round(res);
    });

    return {
      // Computed
      displayMetaInfos,
      registeredTraineesCount,
      presentTraineesCount,
      absenceRate,
      realAbsenceRate,
      // Methods
      formatQuantity,
    };
  },
};
</script>

<style lang="sass" scoped>
.meta-infos
  display: flex
  flex-direction: row
  justify-content: space-around
  @media screen and (max-width: 767px)
    flex-direction: column

.meta-infos-footer
  font-size: 12px
  font-style: italic
  padding: 4px 16px
</style>

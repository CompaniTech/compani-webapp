<template>
  <q-card flat class="q-pa-md q-mb-sm">
    <div class="row items-center justify-between">
      <div class="col-md-8 col-xs-12">
        <div class="column">
          <router-link :to="goToCourse" @click.stop>
            <span class="text-weight-bold text-copper-500 clickable-name">{{ courseName }}</span>
          </router-link>
          <span class="text-weight-bold text-copper-500">{{ companiesLabel }} : {{ companiesName }}</span>
        </div>
        <template v-if="!isPaidBeforeBillingSystem">
          <div v-if="hasPlannedSalary">Honoraires prévus : {{ formatPrice(course.plannedSalary) }}</div>
          <div :class="{ 'text-red-800': course.plannedSalary && course.invoicedAmount > course.plannedSalary }">
            Montant déjà facturé : {{ formatPrice(course.invoicedAmount) }}
          </div>
          <div>Montant réglé : {{ formatPrice(course.paidAmount) }}</div>
        </template>
        <div :class="['text-weight-bold', TRAINER_COURSE_BILLING_STATUS_COLORS[course.status]]">
          <span v-if="formattedBillingDates">
            {{ TRAINER_COURSE_BILLING_STATUS[course.status] }} le {{ formattedBillingDates }}
          </span>
          <span v-else>{{ TRAINER_COURSE_BILLING_STATUS[course.status] }}</span>
        </div>
      </div>
      <ni-primary-button v-if="isTrainer" label="Facturer le groupe" :disabled="isBilled || isPaidBeforeBillingSystem"
        @click="$emit('bill', course)" />
    </div>
  </q-card>
</template>

<script>
import { computed, toRefs } from 'vue';
import PrimaryButton from '@components/PrimaryButton';
import { composeCourseName } from '@helpers/courses';
import { formatPrice, formatQuantity } from '@helpers/utils';
import CompaniDate from '@helpers/dates/companiDates';
import {
  TRAINER_COURSE_BILLING_STATUS,
  INVOICED,
  PAID,
  NOT_INVOICED,
  PARTIALLY_INVOICED,
  DD_MM_YYYY,
} from '@data/constants';

export default {
  name: 'CollectiveCourseBillingItem',
  components: { 'ni-primary-button': PrimaryButton },
  props: {
    course: { type: Object, required: true },
    isTrainer: { type: Boolean, default: false },
  },
  emits: ['bill'],
  setup (props) {
    const { course, isTrainer } = toRefs(props);

    const TRAINER_COURSE_BILLING_STATUS_COLORS = {
      [NOT_INVOICED]: 'text-orange-500',
      [PARTIALLY_INVOICED]: 'text-orange-500',
      [INVOICED]: 'text-copper-500',
      [PAID]: 'text-green-600',
    };

    const courseName = computed(() => composeCourseName(course.value));

    const companiesName = computed(() => course.value.companies.map(c => c.name).join(', '));

    const companiesLabel = computed(() => formatQuantity('Structure', course.value.companies.length, 's', false));

    const hasPlannedSalary = computed(() => !!course.value.plannedSalary);

    const isBilled = computed(() => hasPlannedSalary.value && [INVOICED, PAID].includes(course.value.status));

    // Courses ended before trainer billing was tracked in the app (01/10/2026) are paid without any bill
    const isPaidBeforeBillingSystem = computed(() => course.value.status === PAID && !course.value.invoicedAmount);

    const goToCourse = computed(() => ({
      name: isTrainer.value ? 'trainers courses info' : 'ni management blended courses info',
      params: { courseId: course.value._id },
      query: { defaultTab: 'pedagogicalFollowUp' },
    }));

    const formattedBillingDates = computed(() => {
      if (!course.value.billsSubmissionDates || !course.value.billsSubmissionDates.length) return '';
      const formattedDates = course.value.billsSubmissionDates.map(date => CompaniDate(date).format(DD_MM_YYYY));
      return formattedDates.join(', ');
    });

    return {
      // Data
      TRAINER_COURSE_BILLING_STATUS,
      TRAINER_COURSE_BILLING_STATUS_COLORS,
      // Computed
      courseName,
      hasPlannedSalary,
      isBilled,
      isPaidBeforeBillingSystem,
      goToCourse,
      formattedBillingDates,
      companiesName,
      companiesLabel,
      // Methods
      formatPrice,
    };
  },
};
</script>

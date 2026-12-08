<template>
  <q-card class="q-mt-lg q-pa-md">
    <div class="highlight-row highlight-card q--avoid-card-border global-progress-banner" :class="globalProgressClass">
      <span class="text-weight-bold text-subtitle1">Avancement pédagogique global</span>
      <span class="highlight-value global-progress" :class="{ 'text-secondary': globalRatio > 1 }">
        {{ globalProgress }}
      </span>
    </div>
    <div v-for="step in expectedProgressByStep" :key="step._id" class="q-mb-md">
      <div class="row justify-between">
        <span class="text-weight-bold">{{ step.name }}</span>
        <span class="text-weight-bold" :class="{ 'text-secondary': step.isOverrun }">
          {{ step.progressRatio }}
        </span>
      </div>
      <div class="progress-container">
        <q-linear-progress :value="step.progress" size="12px" rounded color="primary" track-color="copper-grey-200" />
        <div class="expected-marker" :style="{ left: `${step.expectedProgress}%` }" />
      </div>
      <p class="text-caption q-mb-none" :class="{ 'text-secondary': step.isOverrun }">
        <template v-if="step.effectiveDuration > step.totalDuration">
          {{ formatHours(step.effectiveDuration - step.totalDuration) }} <b>de dépassement</b>
        </template>
        <template v-else>{{ formatHours(step.totalDuration - step.effectiveDuration) }} <b>restants</b></template> ·
        {{ formatHours(step.effectiveDuration) }} <b>{{ step.isELearning ? 'faites' : 'émargées' }} sur</b>
        {{ formatHours(step.totalDuration) }} <b>prévus</b> ·
        <b>théorie à date</b> {{ formatHours(step.expectedDuration) }}
      </p>
    </div>
    <div class="highlight-row highlight-card q--avoid-card-border q-pa-md"
      :class="{ 'text-secondary': remainingDuration < 0 }">
      <span class="text-weight-bold text-subtitle1">
        {{ remainingDuration < 0 ? 'Dépassement sur le parcours' : 'Heures restantes à réaliser' }}
      </span>
      <span class="highlight-value">{{ formatHours(Math.abs(remainingDuration)) }}</span>
    </div>
  </q-card>
</template>

<script>
import { toRefs, computed } from 'vue';
import groupBy from 'lodash/groupBy';
import { PRESENT } from '@data/constants';
import { getISOTotalDuration, secondsToHours } from '@helpers/dates/utils';
import { formatDecimal } from '@helpers/numbers';
import CompaniDuration from '@helpers/dates/companiDurations';

export default {
  name: 'StudyTrackProgress',
  props: {
    studyTrack: { type: Object, required: true },
    attendances: { type: Array, default: () => [] },
    slots: { type: Array, default: () => [] },
    elearning: { type: Object, default: null },
    effectiveMonth: { type: Number, default: null },
  },
  setup (props) {
    const { studyTrack, attendances, slots, elearning, effectiveMonth } = toRefs(props);

    const collectiveStepIds = (process.env.COLLECTIVE_STEP_IDS || '').split(',').filter(Boolean);

    const sum = values => values.reduce((acc, value) => acc + value, 0);

    const formatHours = seconds => formatDecimal(secondsToHours(seconds), 'h');

    const attendedSlotIds = computed(() => new Set(attendances.value
      .filter(attendance => attendance.status === PRESENT)
      .map(attendance => attendance.courseSlot)));

    const durationPerStep = computed(() => {
      const attendedSlots = slots.value.filter(slot => attendedSlotIds.value.has(slot._id));

      return Object.fromEntries(Object.entries(groupBy(attendedSlots, 'step'))
        .map(([stepId, stepSlots]) => [stepId, CompaniDuration(getISOTotalDuration(stepSlots)).asSeconds()]));
    });

    const theoreticalElearningDuration = computed(() => sum((elearning.value?.steps || [])
      .filter(step => step.theoreticalDuration)
      .map(step => CompaniDuration(step.theoreticalDuration).asSeconds() * (step.progress?.eLearning || 0))));

    const expectedProgressByStep = computed(() => {
      const { detailsPerStep = [], eLearningDurations } = studyTrack.value;
      const rows = [
        ...detailsPerStep.map(d => ({
          _id: d.step._id,
          name: d.step.name,
          durations: d.durations,
          effectiveDuration: durationPerStep.value[d.step._id] || 0,
        })),
        ...eLearningDurations
          ? [{
            _id: 'e_learning',
            name: 'E-learning',
            isELearning: true,
            durations: eLearningDurations,
            effectiveDuration: theoreticalElearningDuration.value,
          }]
          : [],
      ];

      return rows.map((row) => {
        const totalDuration = sum(row.durations);
        const expectedDuration = sum(row.durations.slice(0, effectiveMonth.value || 0));
        const { effectiveDuration } = row;
        // Nothing expected yet: the step is on schedule
        const ratio = expectedDuration ? effectiveDuration / expectedDuration : 1;

        return {
          ...row,
          totalDuration,
          expectedDuration,
          ratio,
          // E-learning duration is theoretical: going over the planned duration is not flagged
          isOverrun: !row.isELearning && effectiveDuration > totalDuration,
          progressRatio: `${Math.round(ratio * 100)} % du rythme`,
          progress: totalDuration ? Math.min(effectiveDuration / totalDuration, 1) : 0,
          expectedProgress: totalDuration ? Math.min(expectedDuration / totalDuration, 1) * 100 : 0,
        };
      });
    });

    const remainingDuration = computed(() => {
      const steps = expectedProgressByStep.value.filter(s => !s.isELearning && !collectiveStepIds.includes(s._id));
      return sum(steps.map(s => s.totalDuration)) - sum(steps.map(s => s.effectiveDuration));
    });

    // Average of the steps ratios, excluding e-learning and collective steps. Unknown before the course starts
    const globalRatio = computed(() => {
      if (!effectiveMonth.value) return null;

      const ratios = expectedProgressByStep.value
        .filter(s => !s.isELearning && !collectiveStepIds.includes(s._id))
        .map(s => s.ratio);
      if (!ratios.length) return null;

      return sum(ratios) / ratios.length;
    });

    const globalProgress = computed(() => (
      globalRatio.value === null ? '—' : `${Math.round(globalRatio.value * 100)} %`
    ));

    const globalProgressClass = computed(() => {
      if (globalRatio.value === null) return '';
      if (globalRatio.value >= 0.9) return 'progress-on-track';
      if (globalRatio.value >= 0.8) return 'progress-slightly-late';

      return 'progress-late';
    });

    return {
      // Computed
      expectedProgressByStep,
      remainingDuration,
      globalRatio,
      globalProgress,
      globalProgressClass,
      // Methods
      formatHours,
    };
  },
};
</script>

<style lang="sass" scoped>
.highlight-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 16px
.highlight-value
  font-size: 32px
  font-weight: bold
  line-height: 1.1
.highlight-card
  margin: 4px 2px 2px
  border-radius: 4px
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25)
.global-progress-banner
  margin-bottom: 16px
  padding: 12px 16px
.global-progress
  color: $primary
.progress-on-track
  background-color: $green-100
.progress-slightly-late
  background-color: $yellow-200
.progress-late
  background-color: rgba($red-800, 0.25)
.progress-container
  position: relative
  margin: 4px 0
.expected-marker
  position: absolute
  top: -3px
  bottom: -3px
  width: 3px
  background-color: $orange-500
  transform: translateX(-50%)
</style>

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
        <span class="text-weight-bold" :class="{ 'text-secondary': step.isOverrun }">{{ step.progressRatio }}</span>
      </div>
      <div class="progress-container">
        <q-linear-progress :value="step.progress" size="12px" rounded color="primary" track-color="copper-grey-200" />
        <div class="expected-marker" :style="{ left: `${step.expectedProgress}%` }" />
      </div>
      <p class="text-caption q-mb-none" :class="{ 'text-secondary': step.isOverrun }">
        <template v-if="step.effectiveDuration > step.totalDuration">
          {{ formatHours(step.effectiveDuration - step.totalDuration) }} <b>de dépassement</b>
        </template>
        <template v-else>{{ formatHours(step.totalDuration - step.effectiveDuration) }} <b>restantes</b></template> ·
        {{ formatHours(step.effectiveDuration) }} <b>émargées sur</b> {{ formatHours(step.totalDuration) }}
        <b>prévues</b> · <b>théorie à date</b> {{ formatHours(step.expectedDuration) }}
      </p>
    </div>
    <div class="highlight-row highlight-card q--avoid-card-border q-pa-md q-mb-md"
      :class="{ 'text-secondary': isCourseOverrun }">
      <span class="text-weight-bold text-subtitle1">
        {{ isCourseOverrun ? 'Dépassement sur le parcours' : 'Heures restantes à réaliser' }}
      </span>
      <span class="highlight-value">{{ formatHours(isCourseOverrun ? overrunDuration : remainingDuration) }}</span>
    </div>
    <template v-if="expectedElearningProgress">
      <q-separator size="4px" class="q-my-xl" />
      <div class="row justify-between">
        <span class="text-weight-bold">{{ expectedElearningProgress.name }}</span>
        <span class="text-weight-bold">{{ expectedElearningProgress.progressRatio }}</span>
      </div>
      <div class="progress-container">
        <q-linear-progress :value="expectedElearningProgress.progress" size="12px" rounded color="primary"
          track-color="copper-grey-200" />
        <div class="expected-marker" :style="{ left: `${expectedElearningProgress.expectedProgress}%` }" />
      </div>
      <p class="text-caption q-mb-none">
        <template v-if="expectedElearningProgress.isOverrun">
          {{ formatHours(expectedElearningProgress.effectiveDuration - expectedElearningProgress.totalDuration) }}
          <b>de dépassement</b>
        </template>
        <template v-else>
          {{ formatHours(expectedElearningProgress.totalDuration - expectedElearningProgress.effectiveDuration) }}
          <b>restantes</b>
        </template> ·
        {{ formatHours(expectedElearningProgress.effectiveDuration) }} <b>faites sur</b>
        {{ formatHours(expectedElearningProgress.totalDuration) }} <b>prévues</b> ·
        <b>théorie à date</b> {{ formatHours(expectedElearningProgress.expectedDuration) }}
      </p>
    </template>
  </q-card>
</template>

<script>
import { toRefs, computed } from 'vue';
import groupBy from 'lodash/groupBy';
import { PRESENT } from '@data/constants';
import { getISOTotalDuration, secondsToHours } from '@helpers/dates/utils';
import { sum } from '@helpers/utils';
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

    const formatHours = seconds => formatDecimal(secondsToHours(seconds), 'h');

    const presentSlotIds = computed(() => new Set(attendances.value
      .filter(attendance => attendance.status === PRESENT)
      .map(attendance => attendance.courseSlot)));

    const durationPerStep = computed(() => {
      const attendedSlots = slots.value.filter(slot => presentSlotIds.value.has(slot._id));

      return Object.fromEntries(Object.entries(groupBy(attendedSlots, 'step'))
        .map(([stepId, stepSlots]) => [stepId, CompaniDuration(getISOTotalDuration(stepSlots)).asSeconds()]));
    });

    const theoreticalElearningDuration = computed(() => sum((elearning.value?.steps || [])
      .filter(step => step.theoreticalDuration)
      .map(step => CompaniDuration(step.theoreticalDuration).asSeconds() * (step.progress?.eLearning || 0))));

    const formatProgress = (row) => {
      const totalDuration = sum(row.durations);
      const expectedDuration = sum(row.durations.slice(0, effectiveMonth.value || 0));
      const { effectiveDuration } = row;
      // Nothing expected yet: the step is on schedule
      const ratio = expectedDuration ? effectiveDuration / expectedDuration : null;

      return {
        ...row,
        totalDuration,
        expectedDuration,
        ratio,
        isOverrun: effectiveDuration > totalDuration,
        progressRatio: ratio !== null ? `${Math.round(ratio * 100)} % du rythme` : 'pas encore démarré',
        progress: totalDuration ? Math.min(effectiveDuration / totalDuration, 1) : 0,
        expectedProgress: totalDuration ? Math.min(expectedDuration / totalDuration, 1) * 100 : 0,
      };
    };

    const expectedProgressByStep = computed(() => (studyTrack.value.detailsPerStep || [])
      .map(d => formatProgress({
        _id: d.step._id,
        name: d.step.name,
        durations: d.durations,
        effectiveDuration: durationPerStep.value[d.step._id] || 0,
      })));

    const expectedElearningProgress = computed(() => {
      const { eLearningDurations } = studyTrack.value;
      if (!eLearningDurations) return null;

      return formatProgress({
        _id: 'e_learning',
        name: 'E-learning',
        durations: eLearningDurations,
        effectiveDuration: theoreticalElearningDuration.value,
      });
    });

    // Hours left are counted step by step: an overrun on a step does not make up for the hours left on another one
    const remainingDuration = computed(() => (
      sum(expectedProgressByStep.value.map(s => s.totalDuration))
      - sum(expectedProgressByStep.value.map(s => Math.min(s.totalDuration, s.effectiveDuration)))
    ));

    const overrunDuration = computed(() => sum(
      expectedProgressByStep.value.map(s => Math.max(s.effectiveDuration - s.totalDuration, 0))
    ));

    const isCourseOverrun = computed(() => !remainingDuration.value && overrunDuration.value > 0);

    const globalRatio = computed(() => {
      if (!effectiveMonth.value || !expectedProgressByStep.value.length) return null;

      const stepsWithRatio = expectedProgressByStep.value.filter(s => s.ratio !== null).map(s => s.ratio);
      return stepsWithRatio.length ? sum(stepsWithRatio) / stepsWithRatio.length : null;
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
      expectedElearningProgress,
      remainingDuration,
      overrunDuration,
      isCourseOverrun,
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

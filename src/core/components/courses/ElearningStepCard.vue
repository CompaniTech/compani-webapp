<template>
  <step-card title="Formation théorique" :step-type="E_LEARNING" :default-expanded="false">
    <template #header-right>
      <ni-progress class="progress" :value="get(learner, 'progress.eLearning') || 0" />
      <span class="text-copper-grey-500 q-ml-md">
        {{ finishedSteps.length }} / {{ steps.length }} modules terminés
      </span>
    </template>
    <template #content>
      <div v-for="step in displayedSteps" :key="step._id" class="row items-center no-wrap module-row">
        <div class="col">{{ step.name }}</div>
        <ni-progress class="progress" :value="step.progress.eLearning" />
      </div>
      <div v-if="finishedSteps.length"
        class="bg-copper-grey-100 text-center text-copper-grey-600 cursor-pointer q-py-sm q-mt-sm"
        @click="showFinishedSteps = !showFinishedSteps">
        <q-icon :name="showFinishedSteps ? 'expand_less' : 'expand_more'" size="sm" />
        {{ toggleFinishedStepsLabel }}
      </div>
    </template>
  </step-card>
</template>

<script>
import { computed, ref, toRefs } from 'vue';
import get from 'lodash/get';
import Progress from '@components/CourseProgress';
import { E_LEARNING } from '@data/constants';
import StepCard from '@components/courses/StepCard';

export default {
  name: 'ElearningStepCard',
  components: {
    'ni-progress': Progress,
    'step-card': StepCard,
  },
  props: {
    learner: { type: Object, default: () => ({}) },
  },
  setup (props) {
    const { learner } = toRefs(props);

    const showFinishedSteps = ref(false);

    const steps = computed(() => get(learner.value, 'steps') || []);

    const isFinished = step => step.progress.eLearning === 1;

    const finishedSteps = computed(() => steps.value.filter(isFinished));

    const unfinishedSteps = computed(() => steps.value.filter(step => !isFinished(step)));

    const displayedSteps = computed(() => [
      ...unfinishedSteps.value,
      ...(showFinishedSteps.value ? finishedSteps.value : []),
    ]);

    const toggleFinishedStepsLabel = computed(() => (showFinishedSteps.value
      ? 'Masquer les modules terminés'
      : `Afficher les modules terminés (${finishedSteps.value.length})`));

    return {
      // Data
      E_LEARNING,
      showFinishedSteps,
      // Computed
      steps,
      finishedSteps,
      displayedSteps,
      toggleFinishedStepsLabel,
      // Methods
      get,
    };
  },
};
</script>

<style lang="sass" scoped>
.progress
  width: 300px

.module-row
  padding: 12px 0 12px 48px
  border-bottom: 1px solid $copper-grey-100
</style>

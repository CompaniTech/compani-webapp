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
      <a v-if="finishedSteps.length" class="link cursor-pointer text-12 q-mt-sm inline-block"
        @click="showFinishedSteps = !showFinishedSteps">
        {{ showFinishedSteps ? 'Masquer les modules terminés' : `Voir les modules terminés (${finishedSteps.length})` }}
      </a>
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

    const displayedSteps = computed(() => (showFinishedSteps.value
      ? steps.value
      : steps.value.filter(step => !isFinished(step))));

    return {
      // Data
      E_LEARNING,
      showFinishedSteps,
      // Computed
      steps,
      finishedSteps,
      displayedSteps,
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

.link
  color: $copper-grey-800
  text-decoration: underline
</style>

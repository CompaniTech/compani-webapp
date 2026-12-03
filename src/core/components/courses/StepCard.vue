<template>
  <q-card class="step-card q-pa-lg q-mb-md">
    <div class="row items-center no-wrap">
      <q-btn outline dense square class="chevron-btn" :class="{ invisible: !$slots.content }"
        :icon="isExpanded ? 'arrow_drop_down' : 'arrow_right'" @click="isExpanded = !isExpanded" />
      <div v-if="index !== null" class="step-index q-ml-md">{{ index + 1 }}</div>
      <div class="col q-mx-md">
        <div class="text-weight-bold">{{ title }}</div>
        <div class="row items-center">
          <q-chip dense class="step-type-chip q-ml-none">{{ getStepTypeLabel(stepType) }}</q-chip>
          <span v-if="subtitle" class="text-copper-grey-500 q-ml-sm">{{ subtitle }}</span>
        </div>
      </div>
      <slot name="header-right" />
    </div>
    <slot v-if="isExpanded" name="content" />
  </q-card>
</template>

<script>
import { ref } from 'vue';
import { getStepTypeLabel } from '@helpers/courses';

export default {
  name: 'StepCard',
  props: {
    title: { type: String, required: true },
    stepType: { type: String, required: true },
    index: { type: Number, default: null },
    subtitle: { type: String, default: '' },
    defaultExpanded: { type: Boolean, default: true },
  },
  setup (props) {
    const isExpanded = ref(props.defaultExpanded);

    return {
      // Data
      isExpanded,
      // Methods
      getStepTypeLabel,
    };
  },
};
</script>

<style lang="sass" scoped>
.step-card
  border-radius: 12px

.chevron-btn
  border-radius: 4px
  color: $copper-grey-300

.step-index
  display: flex
  align-items: center
  justify-content: center
  flex-shrink: 0
  width: 24px
  height: 24px
  border-radius: 50%
  font-size: 13px
  line-height: 1
  background-color: $copper-grey-800
  color: white
  font-weight: bold

.step-type-chip
  background-color: $copper-grey-100
  color: $copper-grey-800
</style>

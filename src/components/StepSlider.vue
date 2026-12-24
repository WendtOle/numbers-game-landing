<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  question: string;
  unit: string;
  // Selectable values in ascending order; the slider moves between them.
  values: number[];
}>();

const value = defineModel<number>({ required: true });

const format = new Intl.NumberFormat("de-DE");

const index = computed({
  get: () => Math.max(0, props.values.indexOf(value.value)),
  set: (newIndex: number) => {
    value.value = props.values[newIndex] ?? value.value;
  },
});

const lastIndex = computed(() => props.values.length - 1);

function nudge(direction: 1 | -1): void {
  index.value = Math.min(lastIndex.value, Math.max(0, index.value + direction));
}

function stepTo(direction: 1 | -1): number {
  const neighbour = props.values[index.value + direction] ?? value.value;
  return Math.abs(neighbour - value.value);
}
</script>

<template>
  <section class="flex flex-1 flex-col justify-center gap-10">
    <h1 class="text-2xl font-semibold leading-tight text-slate-900 dark:text-slate-50">
      {{ question }}
    </h1>

    <div class="flex items-center justify-between gap-4">
      <button
        type="button"
        class="size-14 shrink-0 rounded-full bg-slate-100 text-2xl font-medium text-slate-700 active:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
        :disabled="index <= 0"
        :aria-label="`Decrease by ${stepTo(-1)} ${unit}`"
        @click="nudge(-1)"
      >
        −
      </button>
      <output class="text-5xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
        {{ format.format(value) }}<span class="ml-1 text-2xl font-medium text-slate-500">{{ unit }}</span>
      </output>
      <button
        type="button"
        class="size-14 shrink-0 rounded-full bg-slate-100 text-2xl font-medium text-slate-700 active:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
        :disabled="index >= lastIndex"
        :aria-label="`Increase by ${stepTo(1)} ${unit}`"
        @click="nudge(1)"
      >
        +
      </button>
    </div>

    <div>
      <input
        v-model.number="index"
        type="range"
        class="h-10 w-full accent-emerald-600"
        min="0"
        :max="lastIndex"
        step="1"
        :aria-label="question"
        :aria-valuetext="`${format.format(value)} ${unit}`"
      />
      <div class="flex justify-between text-sm tabular-nums text-slate-500">
        <span>{{ format.format(values[0] ?? 0) }} {{ unit }}</span>
        <span>{{ format.format(values[lastIndex] ?? 0) }} {{ unit }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import NeighborhoodPicker from "./components/NeighborhoodPicker.vue";
import StepSlider from "./components/StepSlider.vue";
import {
  countMatching,
  days,
  districts,
  neighborhoodNames,
  postalCodesOf,
  priceRange,
  sizeRange,
  totalFlats,
} from "./flats.ts";

// The fine steps must match PRICE_STEP and SIZE_STEP in scripts/preprocess.ts.
const PRICE_STEPS = { fine: 50, coarseFrom: 1400, coarse: 200 };
const SIZE_STEPS = { fine: 5, coarseFrom: 90, coarse: 10 };
const STEP_COUNT = 4;

const priceValues = sliderValues(priceRange, PRICE_STEPS);
const sizeValues = sliderValues(sizeRange, SIZE_STEPS);

const step = ref(1);
const maxPrice = ref(nearest(priceValues, 1000));
const minSize = ref(nearest(sizeValues, 50));
const selectedNeighborhoods = ref(new Set(neighborhoodNames));

const matching = computed(() =>
  countMatching(maxPrice.value, minSize.value, postalCodesOf(selectedNeighborhoods.value)),
);
const regionLabel = computed(() => {
  const count = selectedNeighborhoods.value.size;
  if (count === neighborhoodNames.length) return "all neighborhoods";
  if (count === 1) return [...selectedNeighborhoods.value][0];
  return `${count} neighborhoods`;
});
const canContinue = computed(() => step.value !== 3 || selectedNeighborhoods.value.size > 0);
const perWeek = computed(() => (days > 0 ? (matching.value / days) * 7 : 0));

const format = new Intl.NumberFormat("de-DE");
const formatOneDecimal = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

// Values from min to max: fine steps below coarseFrom, coarse steps from there on.
// max is always the last value, so every flat stays selectable.
function sliderValues(
  range: { min: number; max: number },
  steps: { fine: number; coarseFrom: number; coarse: number },
): number[] {
  const values: number[] = [];
  for (let value = range.min; value < range.max; ) {
    values.push(value);
    value += value < steps.coarseFrom ? Math.min(steps.fine, steps.coarseFrom - value) : steps.coarse;
  }
  values.push(range.max);
  return values;
}

function nearest(values: number[], target: number): number {
  return values.reduce((best, value) => (Math.abs(value - target) < Math.abs(best - target) ? value : best));
}

function restart(): void {
  step.value = 1;
}

// The neighborhood list is long, so start every step at the top.
watch(step, () => window.scrollTo({ top: 0 }));
</script>

<template>
  <div
    class="min-h-dvh bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-50"
    style="padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)"
  >
    <div class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-6">
      <header class="flex items-center justify-between">
        <span class="text-sm font-medium text-slate-500">Step {{ step }} of {{ STEP_COUNT }}</span>
        <div class="flex gap-1.5" aria-hidden="true">
          <span
            v-for="n in STEP_COUNT"
            :key="n"
            class="h-1.5 w-8 rounded-full transition-colors"
            :class="n <= step ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'"
          />
        </div>
      </header>

      <main class="flex flex-1 flex-col">
        <StepSlider
          v-if="step === 1"
          v-model="maxPrice"
          question="What's the most you want to pay per month?"
          unit="€"
          :values="priceValues"
        />

        <StepSlider
          v-else-if="step === 2"
          v-model="minSize"
          question="How big should the flat be at least?"
          unit="m²"
          :values="sizeValues"
        />

        <NeighborhoodPicker
          v-else-if="step === 3"
          v-model="selectedNeighborhoods"
          question="Where do you want to live?"
          :districts="districts"
        />

        <section v-else class="flex flex-1 flex-col justify-center gap-6 text-center">
          <p class="text-lg text-slate-500">
            Up to {{ format.format(maxPrice) }} € with at least {{ format.format(minSize) }} m² in {{ regionLabel }}
          </p>
          <p class="text-8xl font-bold tabular-nums tracking-tight text-emerald-600">
            {{ format.format(matching) }}
          </p>
          <p class="text-xl font-medium">
            {{ matching === 1 ? "matching flat" : "matching flats" }} in the last {{ format.format(days) }} days
          </p>
          <p class="text-slate-500">
            That's about {{ formatOneDecimal.format(perWeek) }} per week, out of {{ format.format(totalFlats) }} flats
            in total.
          </p>
        </section>
      </main>

      <footer class="sticky bottom-0 -mx-4 flex gap-3 bg-white px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] dark:bg-slate-900">
        <button
          v-if="step > 1"
          type="button"
          class="h-14 flex-1 rounded-2xl bg-slate-100 text-lg font-semibold text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
          @click="step--"
        >
          Back
        </button>
        <button
          v-if="step < STEP_COUNT"
          type="button"
          class="h-14 flex-[2] rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700 disabled:opacity-40"
          :disabled="!canContinue"
          @click="step++"
        >
          Next
        </button>
        <button
          v-else
          type="button"
          class="h-14 flex-[2] rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700"
          @click="restart"
        >
          Start over
        </button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import {
  countMatching,
  days,
  neighborhoodCount,
  postalCodesOf,
  priceRange,
  sizeRange,
} from "../flats.ts";
import BerlinMap from "./BerlinMap.vue";
import RegionMap from "./RegionMap.vue";
import SearchSheet from "./SearchSheet.vue";
import StepSlider from "./StepSlider.vue";

// The fine steps must match PRICE_STEP and SIZE_STEP in scripts/preprocess.ts.
const PRICE_STEPS = { fine: 50, coarseFrom: 1400, coarse: 200 };
const SIZE_STEPS = { fine: 5, coarseFrom: 90, coarse: 10 };
const STEP_COUNT = 4;

defineProps<{
  // Id for the sheet's hidden title, so the sheet can be named after it.
  titleId: string;
}>();

const emit = defineEmits<{ close: [] }>();

const RATINGS = {
  low: {
    emoji: "😕",
    title: "Slim chances",
    text: "Less than one matching flat a day. A higher budget, a smaller minimum size or more neighborhoods would widen your search.",
    number: "text-rose-600 dark:text-rose-400",
    card: "bg-rose-50 text-rose-900 dark:bg-rose-950 dark:text-rose-100",
  },
  medium: {
    emoji: "🙂",
    title: "Good prospects",
    text: "One to three matching flats a day. Keep an eye out and apply quickly.",
    number: "text-amber-500 dark:text-amber-400",
    card: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  },
  high: {
    emoji: "😄",
    title: "Excellent chances",
    text: "More than three matching flats a day. Your new home is within reach.",
    number: "text-emerald-600 dark:text-emerald-400",
    card: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  },
};

const priceValues = sliderValues(priceRange, PRICE_STEPS);
const sizeValues = sliderValues(sizeRange, SIZE_STEPS);

const step = ref(1);
const maxPrice = ref(nearest(priceValues, 1000));
const minSize = ref(nearest(sizeValues, 50));
const selectedNeighborhoods = ref(new Set<string>());

const matching = computed(() =>
  countMatching(maxPrice.value, minSize.value, postalCodesOf(selectedNeighborhoods.value)),
);
const regionLabel = computed(() => {
  const count = selectedNeighborhoods.value.size;
  if (count === neighborhoodCount) return "all neighborhoods";
  if (count === 1) return [...selectedNeighborhoods.value][0];
  return `${count} neighborhoods`;
});
const canContinue = computed(() => step.value !== 3 || selectedNeighborhoods.value.size > 0);
// Rounded to the one decimal place shown, so the rating always matches the number on screen.
const perDay = computed(() => (days > 0 ? Math.round((matching.value / days) * 10) / 10 : 0));
const perWeek = computed(() => (days > 0 ? Math.round((matching.value / days) * 7) : 0));
const rating = computed(() => {
  if (perDay.value < 1) return RATINGS.low;
  if (perDay.value <= 3) return RATINGS.medium;
  return RATINGS.high;
});

const format = new Intl.NumberFormat("de-DE");
const formatOneDecimal = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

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

const sheetOpen = ref(false);
const scroller = useTemplateRef("scroller");

// Steps can be taller than the screen, so start every step at the top.
watch(step, () => scroller.value?.scrollTo({ top: 0 }));
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <h2 :id="titleId" class="sr-only">Check your chances</h2>
    <header class="flex items-center gap-3 px-4 pt-3">
      <span class="text-sm font-medium text-slate-500">Step {{ step }} of {{ STEP_COUNT }}</span>
      <div class="ml-auto flex gap-1.5" aria-hidden="true">
        <span
          v-for="n in STEP_COUNT"
          :key="n"
          class="h-1.5 w-8 rounded-full transition-colors"
          :class="n <= step ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'"
        />
      </div>
      <button
        type="button"
        class="size-9 shrink-0 rounded-full bg-slate-100 text-lg text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
        aria-label="Close"
        @click="emit('close')"
      >
        ×
      </button>
    </header>

    <div ref="scroller" class="flex flex-1 flex-col overflow-y-auto px-4">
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

      <RegionMap v-else-if="step === 3" v-model="selectedNeighborhoods" question="Where do you want to live?" />

      <section v-else class="flex flex-1 flex-col gap-5 pt-6 text-center">
        <div class="mx-auto w-3/4">
          <BerlinMap readonly :selected="selectedNeighborhoods" />
        </div>
        <p class="text-slate-500">
          Up to {{ format.format(maxPrice) }} € with at least {{ format.format(minSize) }} m² in {{ regionLabel }}
        </p>
        <div>
          <p class="text-7xl font-bold tabular-nums tracking-tight" :class="rating.number">
            {{ formatOneDecimal.format(perDay) }}
          </p>
          <p class="mt-1 text-xl font-medium">matching flats per day</p>
          <p class="mt-1 text-slate-500">about {{ format.format(perWeek) }} per week</p>
        </div>
        <div class="mt-auto mb-3 flex items-center gap-4 rounded-2xl p-4 text-left" :class="rating.card">
          <span class="text-4xl" aria-hidden="true">{{ rating.emoji }}</span>
          <div>
            <p class="font-semibold">{{ rating.title }}</p>
            <p class="text-sm">{{ rating.text }}</p>
          </div>
        </div>
      </section>
    </div>

    <footer class="flex gap-3 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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
        @click="sheetOpen = true"
      >
        Share search
      </button>
    </footer>

    <SearchSheet
      :open="sheetOpen"
      :max-price="maxPrice"
      :min-size="minSize"
      :neighborhoods="selectedNeighborhoods"
      @close="sheetOpen = false"
    />
  </div>
</template>

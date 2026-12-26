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
import HelpTooltip from "./HelpTooltip.vue";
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
    title: "Geringe Chancen",
    text: "Weniger als eine passende Wohnung pro Tag. Eine kleinere Mindestgröße oder mehr Ortsteile erweitern deine Suche und verbessern deine Chancen.",
    number: "text-rose-600",
    card: "bg-rose-50 text-rose-900",
  },
  medium: {
    emoji: "🙂",
    title: "Gute Aussichten",
    text: "Teile jetzt deine Suchparameter und lass uns mit der Suche beginnen.",
    number: "text-amber-500",
    card: "bg-amber-50 text-amber-900",
  },
  high: {
    emoji: "😄",
    title: "Ausgezeichnete Chancen",
    text: "Teile jetzt deine Suchparameter und lass uns mit der Suche beginnen.",
    number: "text-emerald-600",
    card: "bg-emerald-50 text-emerald-900",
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
  if (count === neighborhoodCount) return "allen Ortsteilen";
  if (count === 1) return [...selectedNeighborhoods.value][0];
  return `${count} Ortsteilen`;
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

const disclaimer = "\
Diese Hochrechnungen basieren auf vergangenen Wohnungssuchen und spiegeln nicht den gesamten Berliner Wohnungsmarkt wieder. \
Es wurden ausschließlich die Wohnungen der \"WBM\", \"HOWOGE\", \"GEWOBAG\" und \"STADT UND LAND\" betrachtet. \
Es handelt sich bei diesen Daten somit um Schätzungen und Durchschnittswerte, welche keinen Anspruch auf Vollständigkeit haben.\
"

// Steps can be taller than the screen, so start every step at the top.
watch(step, () => scroller.value?.scrollTo({ top: 0 }));
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <h2 :id="titleId" class="sr-only">Chancen prüfen</h2>
    <header class="flex items-center gap-3 px-4 pt-3">
      <span class="text-sm font-medium text-slate-500">Schritt {{ step }} von {{ STEP_COUNT }}</span>
      <div class="ml-auto flex gap-1.5" aria-hidden="true">
        <span
          v-for="n in STEP_COUNT"
          :key="n"
          class="h-1.5 w-8 rounded-full transition-colors"
          :class="n <= step ? 'bg-emerald-600' : 'bg-slate-200'"
        />
      </div>
      <button
        type="button"
        class="size-9 shrink-0 rounded-full bg-slate-100 text-lg text-slate-700 active:bg-slate-200"
        aria-label="Schließen"
        @click="emit('close')"
      >
        ×
      </button>
    </header>

    <div ref="scroller" class="flex flex-1 flex-col overflow-y-auto px-4">
      <StepSlider
        v-if="step === 1"
        v-model="maxPrice"
        question="Wie viel möchtest du höchstens pro Monat zahlen?"
        unit="€"
        :values="priceValues"
      />

      <StepSlider
        v-else-if="step === 2"
        v-model="minSize"
        question="Wie groß soll die Wohnung mindestens sein?"
        unit="m²"
        :values="sizeValues"
      />

      <RegionMap v-else-if="step === 3" v-model="selectedNeighborhoods" question="Wo möchtest du wohnen?" />

      <section v-else class="flex flex-1 justify-around flex-col pt-3 text-center [@media(min-height:740px)]:pt-6">
        <div>
          <div class="mx-auto w-1/2 [@media(max-height:680px)]:w-2/5 [@media(min-height:740px)]:w-3/4">
            <BerlinMap readonly :selected="selectedNeighborhoods" />
          </div>
          <p class="text-slate-500">
              Bis {{ format.format(maxPrice) }} € ab {{ format.format(minSize) }} m² in {{ regionLabel }}
          </p>
        </div>
        <div>
          <div class="mb-3 relative">
            <HelpTooltip 
              class="absolute top-0 right-8" 
              :text="disclaimer" 
            />
            <p class="text-5xl font-bold tabular-nums tracking-tight [@media(max-height:680px)]:text-4xl [@media(min-height:740px)]:text-7xl" :class="rating.number">
              {{ formatOneDecimal.format(perDay) }}
            </p>
            <p class="relative mt-1 text-lg font-medium [@media(min-height:740px)]:text-xl">
              passende Wohnungen pro Tag
            </p>
            <p class="mt-1 text-slate-500">etwa {{ format.format(perWeek) }} pro Woche</p>
          </div>
          <div class="mb-3 flex items-center gap-4 rounded-2xl p-3 text-left" :class="rating.card">
            <span class="text-4xl" aria-hidden="true">{{ rating.emoji }}</span>
            <div>
              <p class="font-semibold">{{ rating.title }}</p>
              <p class="text-sm">{{ rating.text }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <footer class="flex gap-3 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <button
        v-if="step > 1"
        type="button"
        class="h-14 flex-1 rounded-2xl bg-slate-100 text-lg font-semibold text-slate-700 active:bg-slate-200"
        @click="step--"
      >
        Zurück
      </button>
      <button
        v-if="step < STEP_COUNT"
        type="button"
        class="h-14 flex-[2] rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700 disabled:opacity-40"
        :disabled="!canContinue"
        @click="step++"
      >
        Weiter
      </button>
      <button
        v-else
        type="button"
        class="h-14 flex-[2] rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700"
        @click="sheetOpen = true"
      >
        Suchauftrag erstellen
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

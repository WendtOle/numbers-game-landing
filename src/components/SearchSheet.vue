<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { postalCodesOf } from "../flats.ts";
import BottomSheet from "./BottomSheet.vue";

// Typical room count from a flat's size: the median rooms per size in data/data.json are
// 1 below 45 m², then 2, 3, 4 and 5 rooms from these sizes on.
const ROOMS_FROM_SIZE = [
  { size: 110, rooms: 5 },
  { size: 85, rooms: 4 },
  { size: 70, rooms: 3 },
  { size: 45, rooms: 2 },
];

const props = defineProps<{
  open: boolean;
  maxPrice: number;
  minSize: number;
  neighborhoods: Set<string>;
}>();

const emit = defineEmits<{ close: [] }>();

const price = ref(0);
const size = ref(0);
const rooms = ref(0);
const status = ref("");

const format = new Intl.NumberFormat("de-DE");

function roomsFor(squareMeters: number): number {
  return ROOMS_FROM_SIZE.find((step) => squareMeters >= step.size)?.rooms ?? 1;
}

const neighborhoodNames = computed(() => [...props.neighborhoods].sort((a, b) => a.localeCompare(b, "de")));

const isValid = computed(() => [price.value, size.value, rooms.value].every((value) => Number.isFinite(value) && value > 0));

const shareText = computed(() =>
  [
    "Flat search in Berlin",
    "",
    `Max. price: ${format.format(price.value)} €`,
    `Min. size: ${format.format(size.value)} m²`,
    `Min. rooms: ${format.format(rooms.value)}`,
    "",
    "Neighborhoods:",
    neighborhoodNames.value.join(", "),
    [...postalCodesOf(neighborhoodNames.value)].sort().join(", "),
  ].join("\n"),
);

async function copyToClipboard(): Promise<void> {
  try {
    await navigator.clipboard.writeText(shareText.value);
    status.value = "Copied to the clipboard.";
  } catch {
    status.value = "Sharing isn't available in this browser.";
  }
}

// The phone's share menu needs HTTPS (or localhost) and isn't available in every browser,
// so fall back to copying the text.
async function share(): Promise<void> {
  status.value = "";
  if (navigator.share === undefined) return copyToClipboard();
  try {
    // No separate title: the text already starts with it, and many apps would show both.
    await navigator.share({ text: shareText.value });
  } catch (error) {
    // AbortError means the user closed the share menu themselves.
    if (!(error instanceof DOMException && error.name === "AbortError")) await copyToClipboard();
  }
}

// Prefill from the earlier steps; edits survive closing the sheet until those steps change.
watch(
  () => [props.maxPrice, props.minSize],
  () => {
    price.value = props.maxPrice;
    size.value = props.minSize;
    rooms.value = roomsFor(props.minSize);
  },
  { immediate: true },
);

watch(
  () => props.open,
  (open) => {
    if (open) status.value = "";
  },
);
</script>

<template>
  <BottomSheet :open="open" labelledby="search-sheet-title" @close="emit('close')">
    <div class="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div class="mb-5 flex items-center justify-between">
        <h2 id="search-sheet-title" class="text-xl font-semibold">Your search</h2>
        <button
          type="button"
          class="size-9 rounded-full bg-slate-100 text-lg text-slate-700 active:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:active:bg-slate-600"
          aria-label="Close"
          @click="emit('close')"
        >
          ×
        </button>
      </div>

      <form class="flex flex-col gap-4" @submit.prevent="share">
        <label class="flex flex-col gap-1.5">
          <span class="text-sm font-medium text-slate-500">Max. price</span>
          <span class="relative">
            <input
              v-model.number="price"
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              required
              class="h-12 w-full rounded-xl bg-slate-100 pr-12 pl-4 text-lg tabular-nums outline-emerald-600 dark:bg-slate-700"
            />
            <span class="absolute inset-y-0 right-4 flex items-center text-slate-500">€</span>
          </span>
        </label>

        <div class="grid grid-cols-2 gap-3">
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium text-slate-500">Min. size</span>
            <span class="relative">
              <input
                v-model.number="size"
                type="number"
                inputmode="numeric"
                min="1"
                step="1"
                required
                class="h-12 w-full rounded-xl bg-slate-100 pr-12 pl-4 text-lg tabular-nums outline-emerald-600 dark:bg-slate-700"
              />
              <span class="absolute inset-y-0 right-4 flex items-center text-slate-500">m²</span>
            </span>
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-sm font-medium text-slate-500">Min. rooms</span>
            <input
              v-model.number="rooms"
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              required
              class="h-12 w-full rounded-xl bg-slate-100 px-4 text-lg tabular-nums outline-emerald-600 dark:bg-slate-700"
            />
          </label>
        </div>

        <div class="flex flex-col gap-1.5">
          <span id="search-sheet-region" class="text-sm font-medium text-slate-500">
            Neighborhoods <span class="font-normal">· from your map selection</span>
          </span>
          <p
            class="rounded-xl bg-slate-50 px-4 py-3 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300"
            aria-labelledby="search-sheet-region"
          >
            {{ neighborhoodNames.join(", ") }}
          </p>
        </div>

        <button
          type="submit"
          class="mt-2 h-14 rounded-2xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700 disabled:opacity-40"
          :disabled="!isValid"
        >
          Share
        </button>
        <p class="min-h-5 text-center text-sm text-slate-500" role="status">{{ status }}</p>
      </form>
    </div>
  </BottomSheet>
</template>


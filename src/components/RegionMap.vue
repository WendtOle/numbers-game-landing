<script setup lang="ts">
import { computed, ref } from "vue";
import rawMap from "../map.json";
import type { MapData } from "../types.ts";
import BerlinMap from "./BerlinMap.vue";

const map: MapData = rawMap;

defineProps<{ question: string }>();

const selected = defineModel<Set<string>>({ required: true });

const focusedName = ref<string>();
const focused = computed(() => map.districts.find((district) => district.name === focusedName.value));

function setSelected(names: string[], select: boolean): void {
  const next = new Set(selected.value);
  for (const name of names) {
    if (select) next.add(name);
    else next.delete(name);
  }
  selected.value = next;
}

function toggle(name: string): void {
  setSelected([name], !selected.value.has(name));
}

const allInFocusedSelected = computed(
  () => focused.value !== undefined && focused.value.neighborhoods.every(({ name }) => selected.value.has(name)),
);

function toggleFocusedDistrict(): void {
  if (focused.value === undefined) return;
  setSelected(
    focused.value.neighborhoods.map(({ name }) => name),
    !allInFocusedSelected.value,
  );
}

const selectedNames = computed(() => [...selected.value].sort((a, b) => a.localeCompare(b, "de")));
</script>

<template>
  <section class="flex flex-1 flex-col gap-4 pt-6">
    <h1 class="text-2xl font-semibold leading-tight text-slate-900 dark:text-slate-50">
      {{ question }}
    </h1>

    <div class="flex min-h-9 items-center justify-between gap-3">
      <template v-if="focused">
        <button
          type="button"
          class="h-9 shrink-0 rounded-full bg-slate-100 px-4 text-sm font-medium text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
          @click="focusedName = undefined"
        >
          ‹ Berlin
        </button>
        <span class="truncate text-sm font-semibold">{{ focused.name }}</span>
        <button
          type="button"
          class="shrink-0 text-sm font-medium text-emerald-600 active:text-emerald-700"
          @click="toggleFocusedDistrict"
        >
          {{ allInFocusedSelected ? "Deselect all" : "Select all" }}
        </button>
      </template>
      <span v-else class="text-sm text-slate-500">Tap a district to choose its neighborhoods.</span>
    </div>

    <BerlinMap :selected="selected" :focused="focusedName" @focus="focusedName = $event" @toggle="toggle" />

    <div class="flex items-center justify-between gap-3">
      <span class="text-sm text-slate-500">
        {{ selected.size === 0 ? "No neighborhood selected yet" : `${selected.size} selected` }}
      </span>
      <button
        v-if="selected.size > 0"
        type="button"
        class="text-sm font-medium text-emerald-600 active:text-emerald-700"
        @click="selected = new Set()"
      >
        Clear
      </button>
    </div>
    <ul v-if="selected.size > 0" class="flex flex-wrap gap-2">
      <li v-for="name in selectedNames" :key="name">
        <button
          type="button"
          class="h-8 rounded-full bg-emerald-50 px-3 text-sm font-medium text-emerald-800 active:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-200"
          :aria-label="`Remove ${name}`"
          @click="toggle(name)"
        >
          {{ name }} ×
        </button>
      </li>
    </ul>
  </section>
</template>

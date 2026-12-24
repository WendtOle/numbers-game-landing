<script setup lang="ts">
import type { District } from "../flats.ts";

const props = defineProps<{
  question: string;
  districts: District[];
}>();

const selected = defineModel<Set<string>>({ required: true });

const total = props.districts.reduce((sum, district) => sum + district.neighborhoods.length, 0);

function setAll(names: string[], select: boolean): void {
  const next = new Set(selected.value);
  for (const name of names) {
    if (select) next.add(name);
    else next.delete(name);
  }
  selected.value = next;
}

function toggle(name: string): void {
  setAll([name], !selected.value.has(name));
}

function namesOf(district: District): string[] {
  return district.neighborhoods.map(({ name }) => name);
}

function allSelected(district: District): boolean {
  return namesOf(district).every((name) => selected.value.has(name));
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-4 pt-6">
    <h1 class="text-2xl font-semibold leading-tight text-slate-900 dark:text-slate-50">
      {{ question }}
    </h1>

    <div class="flex items-center justify-between gap-3">
      <span class="text-sm text-slate-500">{{ selected.size }} of {{ total }} selected</span>
      <div class="flex gap-2">
        <button
          type="button"
          class="h-9 rounded-full bg-slate-100 px-4 text-sm font-medium text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
          @click="setAll(districts.flatMap(namesOf), true)"
        >
          All
        </button>
        <button
          type="button"
          class="h-9 rounded-full bg-slate-100 px-4 text-sm font-medium text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
          @click="setAll(districts.flatMap(namesOf), false)"
        >
          None
        </button>
      </div>
    </div>

    <div v-for="district in districts" :key="district.name">
      <div class="flex items-center justify-between py-2">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">{{ district.name }}</h2>
        <button
          type="button"
          class="text-sm font-medium text-emerald-600 active:text-emerald-700"
          @click="setAll(namesOf(district), !allSelected(district))"
        >
          {{ allSelected(district) ? "Deselect all" : "Select all" }}
        </button>
      </div>
      <ul class="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-slate-50 dark:divide-slate-800 dark:bg-slate-800/50">
        <li v-for="neighborhood in district.neighborhoods" :key="neighborhood.name">
          <label class="flex min-h-12 cursor-pointer items-center gap-3 px-4 active:bg-slate-100 dark:active:bg-slate-800">
            <input
              type="checkbox"
              class="size-5 shrink-0 accent-emerald-600"
              :checked="selected.has(neighborhood.name)"
              @change="toggle(neighborhood.name)"
            />
            <span>{{ neighborhood.name }}</span>
          </label>
        </li>
      </ul>
    </div>
  </section>
</template>

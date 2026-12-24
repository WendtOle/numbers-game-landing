<script setup lang="ts">
import { computed, ref } from "vue";
import rawMap from "../map.json";
import type { MapData } from "../types.ts";

const map: MapData = rawMap;

// Share of the map that Berlin or a focused district fills, leaving a margin around it.
const BERLIN_FILL = 0.95;
const FOCUS_FILL = 0.9;
// Label sizes in map units; the map is about 360px wide on a phone, so 34 is roughly 12px.
const LABEL_SIZE = 34;
const DISTRICT_LABEL_SIZE = 28;

defineProps<{ question: string }>();

const selected = defineModel<Set<string>>({ required: true });

const focusedName = ref<string>();
const focused = computed(() => map.districts.find((district) => district.name === focusedName.value));

// Zoom and pan that fit the focused district into the map, or show all of Berlin.
const view = computed(() => {
  const [x0 = 0, y0 = 0, x1 = map.width, y1 = map.height] = focused.value?.bounds ?? [];
  const fill = focused.value === undefined ? BERLIN_FILL : FOCUS_FILL;
  const scale = fill * Math.min(map.width / (x1 - x0), map.height / (y1 - y0));
  return { scale, x: map.width / 2 - (scale * (x0 + x1)) / 2, y: map.height / 2 - (scale * (y0 + y1)) / 2 };
});

const zoomStyle = computed(
  () => `transform: translate(${view.value.x}px, ${view.value.y}px) scale(${view.value.scale})`,
);

function labelStyle([x = 0, y = 0]: number[]): string {
  return `transform: translate(${view.value.x + x * view.value.scale}px, ${view.value.y + y * view.value.scale}px)`;
}

// "Friedrichshain-Kreuzberg" -> ["Friedrichshain-", "Kreuzberg"], so long names fit small districts.
function labelLines(name: string): string[] {
  return name.split(/(?<=-)/);
}

function selectedIn(districtName: string): number {
  const district = map.districts.find(({ name }) => name === districtName);
  return district?.neighborhoods.filter(({ name }) => selected.value.has(name)).length ?? 0;
}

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
  () => focused.value !== undefined && selectedIn(focused.value.name) === focused.value.neighborhoods.length,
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

    <svg
      :viewBox="`0 0 ${map.width} ${map.height}`"
      class="w-full touch-manipulation overflow-hidden rounded-2xl bg-slate-50 select-none dark:bg-slate-800/50"
      role="group"
      :aria-label="focused ? `Neighborhoods of ${focused.name}` : 'Districts of Berlin'"
    >
      <!-- Only the inside of a shape reacts to taps, so outlines drawn on top don't steal them. -->
      <g class="origin-top-left transition-transform duration-700 ease-in-out motion-reduce:transition-none" :style="zoomStyle">
        <g
          v-for="district in map.districts"
          :key="district.name"
          class="transition-opacity duration-700"
          :class="focused && focused !== district ? 'opacity-40' : ''"
        >
          <!--
            Neighborhoods: tappable only inside the focused district. Outside it the green is
            softer, so the district names stay readable.
          -->
          <path
            v-for="neighborhood in district.neighborhoods"
            :key="neighborhood.name"
            :d="neighborhood.path"
            vector-effect="non-scaling-stroke"
            class="stroke-white stroke-1 transition-colors [pointer-events:fill] dark:stroke-slate-900"
            :class="[
              selected.has(neighborhood.name)
                ? focused === district
                  ? 'fill-emerald-500'
                  : 'fill-emerald-300 dark:fill-emerald-800'
                : 'fill-slate-200 dark:fill-slate-700',
              focused === district ? 'cursor-pointer outline-none' : 'pointer-events-none',
            ]"
            :role="focused === district ? 'checkbox' : undefined"
            :aria-checked="focused === district ? selected.has(neighborhood.name) : undefined"
            :aria-label="focused === district ? neighborhood.name : undefined"
            :tabindex="focused === district ? 0 : undefined"
            @click="toggle(neighborhood.name)"
            @keydown.enter.space.prevent="toggle(neighborhood.name)"
          />
          <!-- District outline on top; tapping it focuses the district. -->
          <path
            :d="district.path"
            vector-effect="non-scaling-stroke"
            class="fill-transparent stroke-slate-500 stroke-2 [pointer-events:fill] dark:stroke-slate-400"
            :class="focused === district ? 'pointer-events-none' : 'cursor-pointer outline-none'"
            :role="focused === district ? undefined : 'button'"
            :aria-label="
              focused === district ? undefined : `${district.name}, ${selectedIn(district.name)} selected`
            "
            :tabindex="focused === district ? undefined : 0"
            @click="focusedName = district.name"
            @keydown.enter.space.prevent="focusedName = district.name"
          />
        </g>
      </g>

      <!--
        Labels sit outside the zoomed group so they keep their size. They fade out at once
        and fade in near the end of the zoom, instead of appearing before the map has arrived.
      -->
      <Transition
        enter-active-class="transition-opacity duration-300 delay-500 motion-reduce:transition-none"
        enter-from-class="opacity-0"
        leave-active-class="transition-opacity duration-150 motion-reduce:transition-none"
        leave-to-class="opacity-0"
      >
        <g v-if="focused === undefined" class="pointer-events-none" aria-hidden="true">
          <text
            v-for="district in map.districts"
            :key="district.name"
            text-anchor="middle"
            paint-order="stroke"
            stroke-linejoin="round"
            class="fill-slate-700 stroke-white stroke-[6px] font-semibold dark:fill-slate-200 dark:stroke-slate-900"
            :font-size="DISTRICT_LABEL_SIZE"
            :style="labelStyle(district.label)"
          >
            <tspan
              v-for="(line, index) in labelLines(district.name)"
              :key="line"
              x="0"
              :y="(index - (labelLines(district.name).length - 1) / 2 + 0.35) * DISTRICT_LABEL_SIZE"
            >
              {{ line }}
            </tspan>
          </text>
        </g>
      </Transition>
      <Transition
        enter-active-class="transition-opacity duration-300 delay-500 motion-reduce:transition-none"
        enter-from-class="opacity-0"
        leave-active-class="transition-opacity duration-150 motion-reduce:transition-none"
        leave-to-class="opacity-0"
      >
        <g v-if="focused" :key="focused.name" class="pointer-events-none" aria-hidden="true">
          <text
            v-for="neighborhood in focused.neighborhoods"
            :key="neighborhood.name"
            text-anchor="middle"
            dominant-baseline="middle"
            paint-order="stroke"
            stroke-linejoin="round"
            class="fill-slate-900 stroke-white stroke-[6px] font-medium dark:fill-slate-50 dark:stroke-slate-900"
            :font-size="LABEL_SIZE"
            :style="labelStyle(neighborhood.label)"
          >
            {{ neighborhood.name }}
          </text>
        </g>
      </Transition>
    </svg>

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

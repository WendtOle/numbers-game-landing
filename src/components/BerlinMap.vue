<script setup lang="ts">
import { computed } from "vue";
import rawMap from "../map.json";
import type { MapData } from "../types.ts";

const map: MapData = rawMap;

// Share of the map that Berlin or a focused district fills, leaving a margin around it.
const BERLIN_FILL = 0.95;
const FOCUS_FILL = 0.9;
// Label sizes in map units; the map is about 360px wide on a phone, so 34 is roughly 12px.
const LABEL_SIZE = 34;
const DISTRICT_LABEL_SIZE = 28;

const props = defineProps<{
  selected: Set<string>;
  // District to zoom into; all of Berlin when undefined.
  focused?: string;
  // Only shows the selection: no labels, no taps.
  readonly?: boolean;
}>();

const emit = defineEmits<{
  focus: [district: string];
  toggle: [neighborhood: string];
}>();

const focused = computed(() => map.districts.find((district) => district.name === props.focused));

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

function selectedIn(district: MapData["districts"][number]): number {
  return district.neighborhoods.filter(({ name }) => props.selected.has(name)).length;
}

function neighborhoodFill(name: string, district: MapData["districts"][number]): string {
  if (!props.selected.has(name)) return "fill-slate-200 dark:fill-slate-700";
  // Softer green under the district names; full green where there are none or the user is choosing.
  return props.readonly || focused.value === district ? "fill-emerald-500" : "fill-emerald-300 dark:fill-emerald-800";
}

const ariaLabel = computed(() => {
  if (props.readonly) return `Map of the ${props.selected.size} selected neighborhoods`;
  return focused.value ? `Neighborhoods of ${focused.value.name}` : "Districts of Berlin";
});
</script>

<template>
  <svg
    :viewBox="`0 0 ${map.width} ${map.height}`"
    class="w-full touch-manipulation overflow-hidden rounded-2xl bg-slate-50 select-none dark:bg-slate-800/50"
    :class="readonly ? 'pointer-events-none' : ''"
    :role="readonly ? 'img' : 'group'"
    :aria-label="ariaLabel"
  >
    <!-- Only the inside of a shape reacts to taps, so outlines drawn on top don't steal them. -->
    <g class="origin-top-left transition-transform duration-700 ease-in-out motion-reduce:transition-none" :style="zoomStyle">
      <g
        v-for="district in map.districts"
        :key="district.name"
        class="transition-opacity duration-700"
        :class="focused && focused !== district ? 'opacity-40' : ''"
      >
        <!-- Neighborhoods: tappable only inside the focused district. -->
        <path
          v-for="neighborhood in district.neighborhoods"
          :key="neighborhood.name"
          :d="neighborhood.path"
          vector-effect="non-scaling-stroke"
          class="stroke-white stroke-1 transition-colors [pointer-events:fill] dark:stroke-slate-900"
          :class="[
            neighborhoodFill(neighborhood.name, district),
            focused === district ? 'cursor-pointer outline-none' : 'pointer-events-none',
          ]"
          :role="focused === district ? 'checkbox' : undefined"
          :aria-checked="focused === district ? selected.has(neighborhood.name) : undefined"
          :aria-label="focused === district ? neighborhood.name : undefined"
          :tabindex="focused === district ? 0 : undefined"
          @click="emit('toggle', neighborhood.name)"
          @keydown.enter.space.prevent="emit('toggle', neighborhood.name)"
        />
        <!-- District outline on top; tapping it focuses the district. -->
        <path
          :d="district.path"
          vector-effect="non-scaling-stroke"
          class="fill-transparent stroke-slate-500 stroke-2 [pointer-events:fill] dark:stroke-slate-400"
          :class="readonly || focused === district ? 'pointer-events-none' : 'cursor-pointer outline-none'"
          :role="readonly || focused === district ? undefined : 'button'"
          :aria-label="readonly || focused === district ? undefined : `${district.name}, ${selectedIn(district)} selected`"
          :tabindex="readonly || focused === district ? undefined : 0"
          @click="emit('focus', district.name)"
          @keydown.enter.space.prevent="emit('focus', district.name)"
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
      <g v-if="!readonly && focused === undefined" class="pointer-events-none" aria-hidden="true">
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
</template>

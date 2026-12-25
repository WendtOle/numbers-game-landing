<script setup lang="ts">
// One dot per application: a few lead to a viewing, one to the flat.
const DOT_COUNT = 50;
const VIEWINGS = new Set([3, 18, 37, 46]);
const FLAT = 24;

function dotKind(index: number): "flat" | "viewing" | "application" {
  if (index === FLAT) return "flat";
  return VIEWINGS.has(index) ? "viewing" : "application";
}
</script>

<template>
  <figure class="dot-field flex flex-col gap-5">
    <div class="grid grid-cols-10 justify-items-center gap-y-4" aria-hidden="true">
      <span
        v-for="(_, index) in DOT_COUNT"
        :key="index"
        class="dot size-3 rounded-full"
        :class="`dot-${dotKind(index)}`"
        :style="{ '--index': index }"
      />
    </div>
    <figcaption class="flex justify-center gap-4 text-sm text-slate-500 dark:text-slate-400">
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-application)" />Applications</span>
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-viewing)" />Viewings</span>
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-flat)" />Your flat</span>
    </figcaption>
  </figure>
</template>

<style scoped>
/* Shared by the dots and the legend, so both always match. */
.dot-field {
  --dot-application: var(--color-slate-300);
  --dot-viewing: var(--color-emerald-400);
  --dot-flat: var(--color-emerald-600);
}

@media (prefers-color-scheme: dark) {
  .dot-field {
    --dot-application: var(--color-slate-700);
    --dot-viewing: var(--color-emerald-600);
    --dot-flat: var(--color-emerald-300);
  }
}

/*
  The dots appear one after another, then the viewings light up, then the flat.
  The later animations fill forwards only: filling backwards would override the entrance.
  --index staggers only the entrance; an inline animation-delay would delay every animation.
*/
.dot {
  background: var(--dot-application);
  animation: dot-appear 400ms ease-out calc(var(--index) * 12ms) both;
}

.dot-viewing {
  animation:
    dot-appear 400ms ease-out calc(var(--index) * 12ms) both,
    dot-viewing 500ms ease-out 1100ms forwards;
}

.dot-flat {
  animation:
    dot-appear 400ms ease-out calc(var(--index) * 12ms) both,
    dot-flat 600ms ease-out 1700ms forwards,
    dot-glow 2400ms ease-in-out 2300ms infinite;
}

@keyframes dot-appear {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
}

@keyframes dot-viewing {
  to {
    background: var(--dot-viewing);
  }
}

@keyframes dot-flat {
  to {
    background: var(--dot-flat);
    transform: scale(1.6);
  }
}

@keyframes dot-glow {
  from,
  to {
    background: var(--dot-flat);
    transform: scale(1.6);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--dot-flat) 50%, transparent);
  }
  50% {
    background: var(--dot-flat);
    transform: scale(1.6);
    box-shadow: 0 0 0 8px transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dot,
  .dot-viewing,
  .dot-flat {
    animation: none;
  }
  .dot-viewing {
    background: var(--dot-viewing);
  }
  .dot-flat {
    background: var(--dot-flat);
    transform: scale(1.6);
  }
}
</style>

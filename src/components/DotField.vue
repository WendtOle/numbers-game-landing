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
  <figure class="dot-field flex flex-col gap-4 [@media(max-height:600px)]:gap-3">
    <div class="grid grid-cols-10 justify-items-center gap-y-3 [@media(max-height:600px)]:gap-y-2" aria-hidden="true">
      <span
        v-for="(_, index) in DOT_COUNT"
        :key="index"
        class="dot size-2.5 rounded-full"
        :class="`dot-${dotKind(index)}`"
        :style="{ '--index': index }"
      />
    </div>
    <figcaption class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm whitespace-nowrap text-slate-500">
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-application)" />Bewerbungen</span>
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-viewing)" />Besichtigungen</span>
      <span class="flex items-center gap-1.5"><span class="legend size-2 rounded-full bg-(--dot-flat)" />Deine Wohnung</span>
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

/*
  The dots fade in one after another, then the viewings light up, then the flat.
  The flat's dot itself only animates once: animating it endlessly makes Safari jitter.
  Its pulsing ring is a separate pseudo-element, so the dot stays still.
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
    dot-flat 600ms ease-out 1700ms forwards;
  position: relative;
}

.dot-flat::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--dot-flat);
  opacity: 0;
  animation: dot-pulse 2400ms ease-out 2300ms infinite;
}

@keyframes dot-appear {
  from {
    opacity: 0;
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

@keyframes dot-pulse {
  from {
    opacity: 0.5;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dot,
  .dot-viewing,
  .dot-flat,
  .dot-flat::after {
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

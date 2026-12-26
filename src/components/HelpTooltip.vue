<script setup lang="ts">
import { onUnmounted, ref, useId, useTemplateRef } from "vue";

// Gap between icon and tooltip, and the least distance the tooltip keeps from the screen edges.
const GAP = 8;
const EDGE = 16;
const MAX_WIDTH = 288;

defineProps<{ text: string }>();

// The native popover handles tapping, light dismiss and Escape, and renders in the top layer,
// so no scroll container or transformed sheet can clip or shift it.
const tooltipId = useId();
const button = useTemplateRef("button");
const tooltip = useTemplateRef("tooltip");
const open = ref(false);
// A mouse opens the tooltip by hovering, so its click must not close it again.
const hovering = ref(false);
const position = ref<Record<string, string>>({});

// Below the icon, or above it in the lower half of the screen; centered on the icon,
// but kept clear of the screen edges.
function place(): void {
  const icon = button.value?.getBoundingClientRect();
  if (!icon) return;
  const width = Math.min(MAX_WIDTH, window.innerWidth - 2 * EDGE);
  const left = Math.min(
    Math.max(EDGE, icon.left + icon.width / 2 - width / 2),
    window.innerWidth - EDGE - width,
  );
  const vertical: Record<string, string> =
    icon.top > window.innerHeight / 2
      ? { bottom: `${window.innerHeight - icon.top + GAP}px` }
      : { top: `${icon.bottom + GAP}px` };
  position.value = { left: `${left}px`, width: `${width}px`, ...vertical };
}

function onBeforeToggle(event: ToggleEvent): void {
  if (event.newState === "open") place();
}

function onToggle(event: ToggleEvent): void {
  open.value = event.newState === "open";
  if (open.value) {
    window.addEventListener("keydown", onKeydown, { capture: true });
    window.addEventListener("scroll", place, { capture: true, passive: true });
    window.addEventListener("resize", place);
  } else {
    removeListeners();
  }
}

// Close only the tooltip: without this, the sheet around it would see the Escape too.
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape") return;
  event.stopPropagation();
  tooltip.value?.hidePopover();
}

function onPointerEnter(event: PointerEvent): void {
  if (event.pointerType !== "mouse") return;
  hovering.value = true;
  if (!open.value) tooltip.value?.showPopover();
}

function onPointerLeave(event: PointerEvent): void {
  if (event.pointerType !== "mouse") return;
  hovering.value = false;
  if (open.value) tooltip.value?.hidePopover();
}

function onClick(event: MouseEvent): void {
  if (hovering.value && open.value) event.preventDefault();
}

function removeListeners(): void {
  window.removeEventListener("keydown", onKeydown, { capture: true });
  window.removeEventListener("scroll", place, { capture: true });
  window.removeEventListener("resize", place);
}

onUnmounted(removeListeners);
</script>

<template>
  <span>
    <button
      ref="button"
      type="button"
      class="inline-flex size-5 items-center justify-center rounded-full bg-slate-200 align-middle text-xs font-bold text-slate-600 active:bg-slate-300"
      aria-label="Hilfe"
      :popovertarget="tooltipId"
      :aria-describedby="open ? tooltipId : undefined"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @click="onClick"
    >
      ?
    </button>
    <div
      :id="tooltipId"
      ref="tooltip"
      popover
      role="tooltip"
      class="inset-auto m-0 rounded-xl border-0 bg-slate-800 p-3 text-left text-sm font-normal text-white shadow-lg"
      :style="position"
      @beforetoggle="onBeforeToggle"
      @toggle="onToggle"
    >
      {{ text }}
    </div>
  </span>
</template>

<script lang="ts">
// Open sheets, topmost last: Escape closes only the topmost one, and the page behind
// stays locked while any sheet is open.
const openSheets: symbol[] = [];
</script>

<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from "vue";

// Pulling the handle down closes the sheet when pulled this share of its height, or flicked
// faster than this many px/ms.
const CLOSE_DISTANCE = 0.25;
const CLOSE_VELOCITY = 0.5;
// A flick only counts if the finger was still moving when it let go.
const FLICK_WINDOW = 100;

const props = defineProps<{
  open: boolean;
  // Id of the element that names the sheet.
  labelledby: string;
  // Take up the whole screen except a small gap at the top, instead of fitting the content.
  full?: boolean;
}>();

const emit = defineEmits<{ close: [] }>();

const id = Symbol();
const panel = useTemplateRef("panel");

// How far the sheet is pulled down; kept while it slides out, so it leaves from where it was let go.
const dragOffset = ref(0);
const dragging = ref(false);
let drag: { startY: number; lastY: number; lastTime: number; velocity: number } | undefined;

function onDragStart(event: PointerEvent): void {
  drag = { startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 };
  dragging.value = true;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function onDragMove(event: PointerEvent): void {
  if (!drag) return;
  const elapsed = event.timeStamp - drag.lastTime;
  if (elapsed > 0) drag.velocity = (event.clientY - drag.lastY) / elapsed;
  drag.lastY = event.clientY;
  drag.lastTime = event.timeStamp;
  dragOffset.value = Math.max(0, event.clientY - drag.startY);
}

function onDragEnd(event: PointerEvent): void {
  if (!drag) return;
  const height = panel.value?.offsetHeight ?? Infinity;
  const pulledFar = dragOffset.value > height * CLOSE_DISTANCE;
  const flicked =
    drag.velocity > CLOSE_VELOCITY && event.timeStamp - drag.lastTime < FLICK_WINDOW && dragOffset.value > 0;
  drag = undefined;
  dragging.value = false;
  if (pulledFar || flicked) emit("close");
  else dragOffset.value = 0;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || openSheets.at(-1) !== id) return;
  // Stop here: the list of open sheets can update before the next sheet's handler runs,
  // which would then see itself as topmost and close as well.
  event.stopImmediatePropagation();
  emit("close");
}

function forget(): void {
  const index = openSheets.indexOf(id);
  if (index !== -1) openSheets.splice(index, 1);
  document.body.style.overflow = openSheets.length > 0 ? "hidden" : "";
}

watch(
  () => props.open,
  async (open) => {
    if (!open) return forget();
    openSheets.push(id);
    document.body.style.overflow = "hidden";
    await nextTick();
    panel.value?.focus();
  },
);

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
  forget();
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-300 motion-reduce:transition-none"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-200 motion-reduce:transition-none"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-10 bg-slate-950/50" aria-hidden="true" @click="emit('close')" />
    </Transition>

    <!-- v-show keeps the content, and with it what the user entered, while the sheet is closed. -->
    <Transition
      enter-active-class="transition-transform duration-300 ease-out motion-reduce:transition-none"
      enter-from-class="translate-y-full"
      leave-active-class="transition-transform duration-200 ease-in motion-reduce:transition-none"
      leave-to-class="translate-y-full"
      @after-leave="dragOffset = 0"
    >
      <div
        v-show="open"
        ref="panel"
        class="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-md flex-col rounded-t-3xl bg-white text-slate-900 shadow-2xl outline-none"
        :class="[
          full ? 'top-[max(0.75rem,env(safe-area-inset-top))]' : 'max-h-[90dvh] overflow-y-auto',
          dragging ? '' : 'transition-transform duration-200 ease-out motion-reduce:transition-none',
        ]"
        :style="dragOffset > 0 ? `transform: translateY(${dragOffset}px)` : undefined"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="labelledby"
        tabindex="-1"
      >
        <!-- Grab area around the handle: wider and taller than the handle, so it is easy to hit. -->
        <div
          class="flex h-6 shrink-0 cursor-grab touch-none justify-center pt-3 active:cursor-grabbing"
          aria-hidden="true"
          @pointerdown="onDragStart"
          @pointermove="onDragMove"
          @pointerup="onDragEnd"
          @pointercancel="onDragEnd"
        >
          <div class="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>
        <slot />
      </div>
    </Transition>
  </Teleport>
</template>

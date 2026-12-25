<script lang="ts">
// Open sheets, topmost last: Escape closes only the topmost one, and the page behind
// stays locked while any sheet is open.
const openSheets: symbol[] = [];
</script>

<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, useTemplateRef, watch } from "vue";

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
    >
      <div
        v-show="open"
        ref="panel"
        class="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-md flex-col rounded-t-3xl bg-white text-slate-900 shadow-2xl outline-none dark:text-slate-50"
        :class="
          full
            ? 'top-[max(0.75rem,env(safe-area-inset-top))] dark:bg-slate-900'
            : 'max-h-[90dvh] overflow-y-auto dark:bg-slate-800'
        "
        role="dialog"
        aria-modal="true"
        :aria-labelledby="labelledby"
        tabindex="-1"
      >
        <div class="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
        <slot />
      </div>
    </Transition>
  </Teleport>
</template>

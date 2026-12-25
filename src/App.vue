<script setup lang="ts">
import { ref } from "vue";
import BottomSheet from "./components/BottomSheet.vue";
import ChancesFlow from "./components/ChancesFlow.vue";
import DotField from "./components/DotField.vue";

const flowOpen = ref(false);
</script>

<template>
  <main
    class="min-h-dvh bg-slate-50 text-slate-900"
    style="padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"
  >
    <div class="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-6 [@media(max-height:600px)]:gap-4 [@media(max-height:600px)]:py-4 [@media(min-height:740px)]:gap-8 [@media(min-height:740px)]:py-8">
      <header class="flex flex-col gap-3 [@media(max-height:600px)]:gap-2">
        <p class="text-xs font-semibold tracking-widest text-emerald-700 uppercase">
          Wohnungssuche in Berlin
        </p>
        <h1 class="text-4xl leading-none font-black tracking-tight [@media(min-height:680px)]:text-5xl [@media(min-height:740px)]:text-6xl">
          It's a numbers game.
        </h1>
        <p class="text-slate-600 [@media(max-height:600px)]:text-sm [@media(min-height:740px)]:text-lg">
          Eine Wohnung in Berlin zu finden, ist leider Glückssache: Wer zur Besichtigung eingeladen
          wird, entscheidet der Zufall. Dein Hebel ist deshalb, dich auf möglichst viele passende
          Wohnungen zu bewerben.
        </p>
      </header>

      <DotField class="flex-1 justify-center" />

      <div class="flex flex-col gap-4">
        <p class="text-center text-slate-600 [@media(max-height:600px)]:text-sm">
          <strong class="font-semibold text-slate-900">Der erste Schritt:</strong> Leg deine
          Suchparameter fest und prüf, wie gut deine Chancen stehen.
        </p>
        <button
          type="button"
          class="h-14 w-full rounded-2xl bg-emerald-600 text-lg font-bold text-white shadow-lg shadow-emerald-600/20 active:bg-emerald-700"
          @click="flowOpen = true"
        >
          Chancen prüfen →
        </button>
      </div>
    </div>

    <BottomSheet full :open="flowOpen" labelledby="chances-title" @close="flowOpen = false">
      <ChancesFlow title-id="chances-title" @close="flowOpen = false" />
    </BottomSheet>
  </main>
</template>

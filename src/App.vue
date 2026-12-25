<script setup lang="ts">
import { ref } from "vue";
import BottomSheet from "./components/BottomSheet.vue";
import ChancesFlow from "./components/ChancesFlow.vue";
import DotField from "./components/DotField.vue";

const NOTES = ["🏢 State-owned flats only", "⚡ Apply fast"];

const flowOpen = ref(false);
</script>

<template>
  <main
    class="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50"
    style="padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"
  >
    <div class="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-8">
      <header class="flex flex-col gap-3">
        <p class="text-sm font-semibold tracking-widest text-emerald-700 uppercase dark:text-emerald-400">
          Renting in Berlin
        </p>
        <h1 class="text-5xl leading-none font-black tracking-tight [@media(min-height:740px)]:text-6xl">
          It's a numbers game.
        </h1>
        <p class="text-lg text-slate-600 dark:text-slate-300">
          Apply often enough and luck finds you – first a viewing, then the flat.
        </p>
      </header>

      <DotField class="flex-1 justify-center" />

      <div class="flex flex-col gap-4">
        <ul class="flex flex-wrap justify-center gap-2" aria-label="Good to know">
          <li
            v-for="note in NOTES"
            :key="note"
            class="rounded-full bg-white px-3 py-1.5 text-sm font-medium shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
          >
            {{ note }}
          </li>
        </ul>
        <button
          type="button"
          class="h-14 w-full rounded-2xl bg-emerald-600 text-lg font-bold text-white shadow-lg shadow-emerald-600/20 active:bg-emerald-700"
          @click="flowOpen = true"
        >
          Check your chances →
        </button>
      </div>
    </div>

    <BottomSheet full :open="flowOpen" labelledby="chances-title" @close="flowOpen = false">
      <ChancesFlow title-id="chances-title" @close="flowOpen = false" />
    </BottomSheet>
  </main>
</template>

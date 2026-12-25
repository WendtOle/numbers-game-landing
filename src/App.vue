<script setup lang="ts">
import { ref } from "vue";
import BottomSheet from "./components/BottomSheet.vue";
import ChancesFlow from "./components/ChancesFlow.vue";

const flowOpen = ref(false);
</script>

<template>
  <main
    class="flex min-h-dvh flex-col items-center justify-center gap-8 bg-slate-50 px-4 text-center text-slate-900 dark:bg-slate-950 dark:text-slate-50"
  >
    <h1 class="text-5xl font-bold tracking-tight">Numbers game</h1>
    <button
      type="button"
      class="h-14 rounded-2xl bg-emerald-600 px-8 text-lg font-semibold text-white active:bg-emerald-700"
      @click="flowOpen = true"
    >
      Check your chances
    </button>

    <BottomSheet full :open="flowOpen" labelledby="chances-title" @close="flowOpen = false">
      <ChancesFlow title-id="chances-title" @close="flowOpen = false" />
    </BottomSheet>
  </main>
</template>

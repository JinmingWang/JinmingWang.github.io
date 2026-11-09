<script setup lang="ts">
import { ref, inject, watch } from 'vue';
import { demos } from '../content';
import type { Language } from '../types';
import DemoHost from './DemoHost.vue';
defineProps<{ language: Language }>();
import { collapse_key } from '../navigation';
const collapse_version = inject(collapse_key, ref(0));
const active_demo = ref<number | null>(null);
watch(collapse_version, () => { active_demo.value = null; });
</script>
<template>
  <h1 class="chapter-title">{{ demos.title[language] }}</h1>
  <div v-for="(section, section_index) in demos.sections" :key="section.demoScript" class="collapsible-section demo-section" :class="{ collapsed: active_demo !== section_index }">
    <h2><button type="button" class="section-header demo-section-title" :aria-expanded="active_demo === section_index" :aria-controls="`demo-panel-${section_index}`" @click="active_demo = active_demo === section_index ? null : section_index"><span class="toggle-icon" aria-hidden="true">▼</span><span>{{ section.title[language] }}</span></button></h2>
    <div :id="`demo-panel-${section_index}`" v-if="active_demo === section_index" class="section-content demo-content-wrapper">
      <div class="demo-explanation">{{ section.explanation[language] }}</div>
      <DemoHost :script_path="section.demoScript" :language="language" :title="section.title[language]" />
    </div>
  </div>
</template>

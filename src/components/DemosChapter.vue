<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue';
import { ArrowLeft, ChevronLeft, ChevronRight, MousePointerClick } from '@lucide/vue';
import { demos } from '../content';
import { collapse_key } from '../navigation';
import type { Language, DemoSection } from '../types';
import DemoHost from './DemoHost.vue';
import DemoGallery from './DemoGallery.vue';

const props = defineProps<{ language: Language; active?: DemoSection }>();
const entries = demos.sections;
const index = computed(() => props.active ? entries.indexOf(props.active) : -1);
const panel = ref<HTMLElement>();
function adjacent(offset: number) {
  return '#demos/' + entries[(index.value + offset + entries.length) % entries.length].id;
}
watch(inject(collapse_key, ref(0)), () => { if (props.active) location.hash = 'demos'; });
watch(() => props.active, async (current, last) => {
  await nextTick();
  const destination = current ? panel.value : document.getElementById('open-' + last?.id);
  destination?.focus({ preventScroll: !!current });
});
</script>

<template>
  <template v-if="!active">
    <h1 class="chapter-title">{{ demos.title[language] }}</h1>
    <DemoGallery :language="language" :entries="entries"/>
  </template>
  <template v-else>
    <div class="demo-navigation">
      <a class="demo-back" href="#demos"><ArrowLeft :size="18"/>{{ language === 'en' ? 'All demos' : '全部演示' }}</a>
      <span>{{ index + 1 }} / {{ entries.length }}</span>
      <a :href="adjacent(-1)" :aria-label="language === 'en' ? 'Previous demo' : '上一个演示'"><ChevronLeft :size="20"/></a>
      <a :href="adjacent(1)" :aria-label="language === 'en' ? 'Next demo' : '下一个演示'"><ChevronRight :size="20"/></a>
    </div>
    <article :key="active.id" class="demo-content-wrapper" ref="panel" tabindex="-1" aria-labelledby="demo-title">
      <div class="demo-explanation">
        <span class="eyebrow">{{ active.topic[language] }}</span>
        <h1 id="demo-title">{{ active.title[language] }}</h1>
        <p class="demo-hint"><MousePointerClick :size="22"/>{{ active.hint[language] }}</p>
      </div>
      <DemoHost :script_path="active.demoScript" :language="language" :title="active.title[language]" />
      <div class="demo-method">
        <h2>{{ language === 'en' ? 'How it works' : '演示原理' }}</h2>
        <p v-for="(paragraph, i) in active.explanation[language].split('\n\n')" :key="i">{{ paragraph }}</p>
      </div>
    </article>
  </template>
</template>

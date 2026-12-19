<script setup lang="ts">
import { inject, ref, watch } from 'vue';
import { ArrowUpRight, ChevronDown, Maximize2, X } from '@lucide/vue';
import { publications } from '../content';
import { collapse_key } from '../navigation';
import type { Language, Publication } from '../types';

defineProps<{ language: Language }>();
const expanded = ref(new Set<string>());
const viewer = ref<HTMLDialogElement>();
const viewed = ref<Publication>();
watch(inject(collapse_key, ref(0)), () => expanded.value.clear());
function viewFigure(item: Publication) {
  viewed.value = item;
  viewer.value?.showModal();
}
function toggleAbstract(url: string) {
  if (expanded.value.has(url)) expanded.value.delete(url);
  else expanded.value.add(url);
}
</script>
<template>
  <h1 class="chapter-title">{{ publications.title[language] }}</h1>
  <article v-for="(paper, i) in publications.publications" :key="paper.url" class="publication-item">
    <button class="figure-preview" type="button" @click="viewFigure(paper)"
            :aria-label="(language === 'en' ? 'Enlarge figure · ' : '放大图片 · ') + paper.title[language]">
      <img :src="paper.image" :alt="paper.title[language]" loading="lazy"><Maximize2 :size="27"/>
    </button>
    <div>
      <span class="eyebrow">{{ paper.meta[language] }}</span>
      <h2 class="section-header">{{ paper.title[language] }}</h2>
      <div class="paper-actions">
        <button :aria-expanded="expanded.has(paper.url)" :aria-controls="'abstract-' + i" @click="toggleAbstract(paper.url)">
          {{ language === 'en' ? 'Abstract' : '摘要' }}<ChevronDown :size="16" class="toggle-icon"/>
        </button>
        <a :href="paper.url" target="_blank" rel="noopener noreferrer">
          {{ language === 'en' ? 'Read paper' : '阅读论文' }}<ArrowUpRight :size="17"/>
        </a>
      </div>
      <div class="publication-abstract" v-show="expanded.has(paper.url)" :id="'abstract-' + i">
        <p>{{ paper.abstract[language] }}</p>
      </div>
    </div>
  </article>
  <dialog ref="viewer" class="figure-viewer" @keydown.esc.stop @click.self="viewer?.close()" :aria-label="viewed?.title[language]">
    <button type="button" autofocus @click="viewer?.close()" :aria-label="language === 'en' ? 'Close' : '关闭'"><X/></button>
    <img v-if="viewed" :src="viewed.image" :alt="viewed.title[language]">
  </dialog>
</template>

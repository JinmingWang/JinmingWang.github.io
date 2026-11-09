<script setup lang="ts">
import { publications } from '../content';
import type { Language } from '../types';
import CollapsibleSection from './CollapsibleSection.vue';
defineProps<{ language: Language }>();
</script>
<template>
  <h1 class="chapter-title">{{ publications.title[language] }}</h1>
  <CollapsibleSection v-for="publication in publications.publications" :key="publication.url" :title="publication.title[language]" class="publication-item">
    <p class="publication-meta">{{ publication.meta[language] }}<br><a :href="publication.url" target="_blank" rel="noopener noreferrer">{{ publication.url }}</a></p>
    <div class="publication-image"><img :src="publication.image" :alt="publication.title[language]" loading="lazy"></div>
    <div class="publication-abstract"><h3>{{ language === 'en' ? 'Abstract' : '摘要' }}</h3><p>{{ publication.abstract[language] }}</p></div>
  </CollapsibleSection>
</template>

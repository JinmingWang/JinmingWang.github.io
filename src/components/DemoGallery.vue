<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue';
import type { DemoSection, Language } from '../types';
import DemoArt from './DemoArt.vue';
import './demos.css';

defineProps<{ entries: DemoSection[]; language: Language; featured?: boolean }>();
</script>
<template>
  <div class="demo-gallery">
    <div v-for="entry in entries" :key="entry.id" class="demo-section">
      <component :is="featured ? 'h3' : 'h2'">
        <a class="demo-section-title" :class="{ 'section-header': !featured }"
           :href="'#demos/' + entry.id" :id="'open-' + entry.id">
          <DemoArt :demo="entry.id"/>
          <span class="demo-summary">
            <span class="eyebrow">{{ entry.topic[language] }}</span>
            <span>{{ entry.title[language] }}</span>
            <ArrowUpRight :size="20"/>
          </span>
        </a>
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { profile, about, experiences, demos, publications, contact } from '../content';
import type { ChapterId, Language } from '../types';
defineProps<{ language: Language; active_chapter: ChapterId }>();
defineEmits<{ language: [language: Language] }>();
const nav_items = [
  { id: 'about', title: about.title, theme: 'about' },
  { id: 'experiences', title: experiences.title, theme: 'experiences' },
  { id: 'demos', title: demos.title, theme: 'skills' },
  { id: 'publications', title: publications.title, theme: 'publications' },
  { id: 'contact', title: contact.title, theme: 'contact' }
];
</script>
<template>
  <aside class="sidebar">
    <div class="profile-section"><img :src="profile.profilePicture" :alt="profile.name[language]" class="profile-picture"><h2 class="profile-name">{{ profile.name[language] }}</h2></div>
    <div class="language-selector">
      <button v-for="language_code in (['en', 'zh'] as const)" :key="language_code" type="button" class="lang-btn" :class="{ active: language === language_code }" :lang="language_code" :aria-pressed="language === language_code" @click="$emit('language', language_code)">{{ language_code === 'en' ? 'English' : '中文' }}</button>
    </div>
    <nav class="nav-menu" :aria-label="language === 'en' ? 'Main navigation' : '主导航'">
      <a v-for="nav_item in nav_items" :key="nav_item.id" :href="`#${nav_item.id}`" class="nav-block" :class="[`nav-${nav_item.theme}`, { 'active-nav': active_chapter === nav_item.id }]" :aria-current="active_chapter === nav_item.id ? 'page' : undefined">{{ nav_item.title[language] }}</a>
    </nav>
  </aside>
</template>

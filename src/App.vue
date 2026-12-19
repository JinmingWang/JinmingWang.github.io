<script setup lang="ts">
import { computed, ref, watch, provide, onMounted, onBeforeUnmount } from 'vue';
import SiteHeader from './components/SiteHeader.vue';
import ContentChapter from './components/ContentChapter.vue';
import PublicationsChapter from './components/PublicationsChapter.vue';
import DemosChapter from './components/DemosChapter.vue';
import { detectDefaultLanguage, parseHash, collapse_key } from './navigation';
import { about, contact, demos, experiences, profile, publications } from './content';

const collapse_version = ref(0);
provide(collapse_key, collapse_version);
const language = ref(detectDefaultLanguage());
const hash = ref(location.hash);
const active_chapter = computed(() => parseHash(hash.value));
const active_demo = computed(() => demos.sections.find(entry => '#demos/' + entry.id === hash.value));
const chapters = { about, experiences, publications, contact, demos };

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.defaultPrevented) collapse_version.value++;
}
function handleHashChange() {
  hash.value = location.hash;
  window.scrollTo(0, 0);
}
watch([language, active_chapter, active_demo], ([lang, chapter, demo]) => {
  document.documentElement.lang = lang;
  document.title = profile.name[lang] + ' | ' + (demo ?? chapters[chapter]).title[lang];
}, { immediate: true });
onMounted(() => {
  window.addEventListener('hashchange', handleHashChange);
  window.addEventListener('keydown', handleKeyDown);
});
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', handleHashChange);
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <SiteHeader :language="language" :active_chapter="active_chapter" @language="language = $event" />
  <main class="wrap">
    <section :id="active_chapter" class="chapter" :key="active_chapter">
      <PublicationsChapter v-if="active_chapter === 'publications'" :language="language" />
      <DemosChapter v-else-if="active_chapter === 'demos'" :language="language" :active="active_demo" />
      <ContentChapter v-else :chapter="active_chapter" :language="language" />
    </section>
  </main>
</template>

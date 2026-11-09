<script setup lang="ts">
import { ref, watch, provide, onMounted, onBeforeUnmount } from 'vue';
import Sidebar from './components/Sidebar.vue';
import ContentChapter from './components/ContentChapter.vue';
import PublicationsChapter from './components/PublicationsChapter.vue';
import DemosChapter from './components/DemosChapter.vue';
import { detectDefaultLanguage, parseHash, collapse_key } from './navigation';
const collapse_version = ref(0);
provide(collapse_key, collapse_version);
function handleKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') collapse_version.value++; }
const language = ref(detectDefaultLanguage());
const active_chapter = ref(parseHash(window.location.hash));
function handleHashChange() { active_chapter.value = parseHash(window.location.hash); window.scrollTo(0, 0); }
watch(language, (language_code) => { document.documentElement.lang = language_code; }, { immediate: true });
onMounted(() => { window.addEventListener('hashchange', handleHashChange); window.addEventListener('keydown', handleKeyDown); });
onBeforeUnmount(() => { window.removeEventListener('hashchange', handleHashChange); window.removeEventListener('keydown', handleKeyDown); });
</script>
<template>
  <Sidebar :language="language" :active_chapter="active_chapter" @language="language = $event" />
  <main class="main-content">
    <section :id="active_chapter" class="chapter active" :key="active_chapter">
      <PublicationsChapter v-if="active_chapter === 'publications'" :language="language" />
      <DemosChapter v-else-if="active_chapter === 'demos'" :language="language" />
      <ContentChapter v-else :chapter="active_chapter" :language="language" />
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { Check, ChevronDown, CodeXml, Gamepad2, Heart, Maximize2, Notebook, Palette, Terminal, X } from '@lucide/vue';
import { profile, about, experiences, demos, publications, contact } from '../content';
import type { ChapterId, Language } from '../types';

const props = defineProps<{ language: Language; active_chapter: ChapterId }>();
defineEmits<{ language: [language: Language] }>();
const portrait = ref<HTMLDialogElement>();
const enlarge_label = computed(() => props.language === 'en' ? 'Enlarge profile photo' : '放大头像');
const nav_items = [
  { id: 'about', title: about.title, short: 'About' },
  { id: 'experiences', title: experiences.title, short: 'Work' },
  { id: 'demos', title: demos.title, short: 'Demos' },
  { id: 'publications', title: publications.title, short: 'Papers' },
  { id: 'contact', title: contact.title, short: 'Contact' }
];
const themes = [
  { id: 'code', icon: CodeXml, en: 'Code', zh: '代码' },
  { id: 'retro', icon: Terminal, en: 'Retro terminal', zh: '复古极客' },
  { id: 'neon', icon: Heart, en: 'Neon pop', zh: '激萌霓虹' },
  { id: 'paper', icon: Notebook, en: 'Paper', zh: '纸张' },
  { id: 'pixel', icon: Gamepad2, en: 'Pixel arcade', zh: '像素游戏' }
];
const picker = ref<HTMLElement>();
const toggle = ref<HTMLButtonElement>();
const is_open = ref(false);
const selected = ref('code');
try { selected.value = localStorage.getItem('jw-theme') ?? 'code'; } catch { /* Storage is optional. */ }
const theme = computed(() => themes.find(item => item.id === selected.value) ?? themes[0]);
document.documentElement.dataset.theme = theme.value.id;

function closePicker() {
  is_open.value = false;
  toggle.value?.focus({ preventScroll: true });
}
function chooseTheme(id: string) {
  document.documentElement.dataset.theme = selected.value = id;
  try { localStorage.setItem('jw-theme', id); } catch { /* Keep the current theme in memory. */ }
  closePicker();
}
function dismissOutside(event: Event) {
  if (!picker.value?.contains(event.target as Node)) is_open.value = false;
}
function dismissPicker(event: KeyboardEvent) {
  if (!is_open.value) return;
  event.stopPropagation();
  closePicker();
}
onMounted(() => {
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', dismissOutside);
  document.removeEventListener('focusin', dismissOutside);
});
</script>

<template>
  <header class="site-header">
    <div class="wrap header-contents">
      <div class="profile">
        <button class="profile-photo" type="button" aria-haspopup="dialog" :aria-label="enlarge_label"
                :title="enlarge_label" @click="portrait?.showModal()">
          <img :src="profile.profilePicture" width="56" height="56" alt="">
          <Maximize2 :size="19" aria-hidden="true"/>
        </button>
        <a href="#about">{{ profile.name[language] }}</a>
      </div>
      <nav :aria-label="language === 'en' ? 'Main navigation' : '主导航'">
        <a v-for="item in nav_items" :key="item.id" :href="'#' + item.id"
           :aria-label="item.title[language]" :aria-current="active_chapter === item.id ? 'page' : undefined">
          <span>{{ item.title[language] }}</span>
          <span v-if="language === 'en'" class="short-name">{{ item.short }}</span>
        </a>
      </nav>
      <div class="utilities">
        <div ref="picker" class="picker" @keydown.esc="dismissPicker">
          <button ref="toggle" class="theme-toggle" type="button" :aria-expanded="is_open" aria-controls="themes"
                  :title="language === 'en' ? 'Change theme' : '切换主题'"
                  :aria-label="(language === 'en' ? 'Theme · ' : '主题 · ') + theme[language]" @click="is_open = !is_open">
            <Palette :size="18"/><span>{{ theme[language] }}</span><ChevronDown :size="15"/>
          </button>
          <div v-show="is_open" id="themes" role="group" :aria-label="language === 'en' ? 'Theme' : '主题'">
            <p>{{ language === 'en' ? 'Theme' : '主题' }}</p>
            <button v-for="option in themes" :key="option.id" :aria-pressed="option.id === theme.id"
                    @click="chooseTheme(option.id)" type="button">
              <span :data-theme="option.id"><component :is="option.icon" :size="18"/></span>
              {{ option[language] }}<Check v-if="option.id === theme.id" :size="17"/>
            </button>
          </div>
        </div>
        <div class="language-selector">
          <button v-for="code in (['en', 'zh'] as const)" :key="code" type="button" :lang="code"
            :aria-label="code === 'en' ? 'English' : '中文'" :aria-pressed="language === code" @click="$emit('language', code)">
            {{ code === 'en' ? 'EN' : '中文' }}
          </button>
        </div>
      </div>
    </div>
  </header>
  <dialog ref="portrait" class="figure-viewer portrait-viewer" :aria-label="profile.name[language]"
          @keydown.esc.stop @click.self="portrait?.close()">
    <button type="button" autofocus :aria-label="language === 'en' ? 'Close' : '关闭'" @click="portrait?.close()"><X/></button>
    <img :src="profile.profilePicture" :alt="profile.name[language]">
  </dialog>
</template>

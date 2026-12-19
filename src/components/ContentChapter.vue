<script setup lang="ts">
import { ArrowUpRight, BriefcaseBusiness, FolderGit2, GraduationCap, Mail, MessageCircle, Share2 } from '@lucide/vue';
import { experiences, contact } from '../content';
import type { Language } from '../types';
import AboutMe from './AboutMe.vue';
import CollapsibleSection from './CollapsibleSection.vue';
import SocialLinks from './SocialLinks.vue';
import './content.css';

defineProps<{ chapter: 'about' | 'experiences' | 'contact'; language: Language }>();
const emails = [contact['email 1'], contact['email 2'], contact['email 3']];
const icons = [GraduationCap, BriefcaseBusiness, FolderGit2];
const fields = [
  { key: 'description', en: 'Project', zh: '项目介绍' },
  { key: 'contributions', en: 'My contributions', zh: '我的贡献' },
  { key: 'outcomes', en: 'Outcomes', zh: '项目成果' }
] as const;
</script>
<template>
  <AboutMe v-if="chapter === 'about'" :language="language" />
  <template v-else-if="chapter === 'experiences'">
    <h1 class="chapter-title">{{ experiences.title[language] }}</h1>
    <div class="experience-grid">
      <CollapsibleSection v-for="(section, idx) in experiences.sections" :key="section.title.en" :title="section.title[language]" :class="{ projects: section.projects }">
        <template #icon><component :is="icons[idx]"/></template>
        <div v-for="item in section.items" :key="item.title.en" class="experience-item">
          <span class="eyebrow">{{ item.meta[language].split('|')[1] }}</span>
          <h3>{{ item.title[language] }}</h3>
          <p class="experience-meta">{{ item.meta[language].split('|')[0] }}</p>
          <p>{{ item.description[language] }}</p>
        </div>
        <CollapsibleSection v-for="project in section.projects" :key="project.title.en" :title="project.title[language]" nested :initially_open="false">
          <template #meta><span class="project-meta">{{ project.meta[language] }}</span></template>
          <a v-if="project.repository" :href="project.repository" target="_blank" rel="noopener noreferrer">{{ language === 'en' ? 'View on GitHub' : '查看 GitHub 仓库' }}<ArrowUpRight :size="17"/></a>
          <div v-for="field in fields" :key="field.key" class="project-field">
            <h4>{{ field[language] }}</h4><p>{{ project[field.key][language] }}</p>
          </div>
        </CollapsibleSection>
      </CollapsibleSection>
    </div>
  </template>
  <template v-else>
    <h1 class="chapter-title">{{ contact.title[language] }}</h1>
    <div class="contact-info">
      <section>
        <h2><Mail/>{{ language === 'en' ? 'Email' : '电子邮箱' }}</h2>
        <a v-for="email in emails" :key="email" :href="'mailto:' + email">{{ email }}<ArrowUpRight :size="18"/></a>
      </section>
      <section>
        <h2><Share2/>{{ language === 'en' ? 'Professional profiles' : '专业资料' }}</h2>
        <SocialLinks labeled/>
      </section>
      <section>
        <h2><MessageCircle/>{{ language === 'en' ? 'WeChat' : '微信' }}</h2>
        <p>{{ contact.wechat }}</p>
      </section>
    </div>
  </template>
</template>

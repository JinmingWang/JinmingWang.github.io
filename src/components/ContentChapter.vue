<script setup lang="ts">
import { about, experiences, contact } from '../content';
import type { Language } from '../types';
import CollapsibleSection from './CollapsibleSection.vue';
defineProps<{ chapter: 'about' | 'experiences' | 'contact'; language: Language }>();
const emails = [contact['email 1'], contact['email 2'], contact['email 3']];
</script>
<template>
  <template v-if="chapter === 'about'">
    <h1 class="chapter-title">{{ about.title[language] }}</h1>
    <CollapsibleSection v-for="section in about.sections" :key="section.title.en" :title="section.title[language]">
      <p v-for="(paragraph, paragraph_index) in section.content[language].split(/<br\s*\/?>(?:<br\s*\/?>)?/i)" :key="paragraph_index" class="about-paragraph">{{ paragraph }}</p>
    </CollapsibleSection>
  </template>
  <template v-else-if="chapter === 'experiences'">
    <h1 class="chapter-title">{{ experiences.title[language] }}</h1>
    <CollapsibleSection v-for="section in experiences.sections" :key="section.title.en" :title="section.title[language]">
      <div v-for="item in section.items" :key="item.title.en" class="experience-item"><h3>{{ item.title[language] }}</h3><p class="experience-meta">{{ item.meta[language] }}</p><p>{{ item.description[language] }}</p></div>
      <CollapsibleSection v-for="project in section.projects" :key="project.title.en" :title="project.title[language]" nested :initially_open="false">
        <p class="project-meta">{{ project.meta[language] }}<template v-if="project.repository"> · <a :href="project.repository" target="_blank" rel="noopener noreferrer">{{ language === 'en' ? 'View on GitHub' : '查看 GitHub 仓库' }}</a></template></p>
        <p><strong>{{ language === 'en' ? 'Description:' : '描述：' }}</strong> {{ project.description[language] }}</p>
        <p><strong>{{ language === 'en' ? 'My Contributions:' : '我的贡献：' }}</strong> {{ project.contributions[language] }}</p>
        <p><strong>{{ language === 'en' ? 'Outcomes:' : '成果：' }}</strong> {{ project.outcomes[language] }}</p>
      </CollapsibleSection>
    </CollapsibleSection>
  </template>
  <template v-else>
    <h1 class="chapter-title">{{ contact.title[language] }}</h1>
    <div class="contact-info">
      <div class="contact-item"><h3>{{ language === 'en' ? 'Email' : '电子邮箱' }}</h3><p v-for="email in emails" :key="email"><a :href="`mailto:${email}`">{{ email }}</a></p></div>
      <div class="contact-item"><h3>{{ language === 'en' ? 'WeChat' : '微信' }}</h3><p>{{ contact.wechat }}</p></div>
      <div class="contact-item"><h3>{{ language === 'en' ? 'Professional Profiles' : '专业资料' }}</h3><ul class="profile-links"><li v-for="profile in contact.profiles" :key="profile.url"><a :href="profile.url" target="_blank" rel="noopener noreferrer">{{ profile.name }}</a></li></ul></div>
    </div>
  </template>
</template>

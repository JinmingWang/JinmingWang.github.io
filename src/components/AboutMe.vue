<script setup lang="ts">
import { ArrowRight, Blocks, BrainCircuit, Building2, GraduationCap, Mail, Orbit, UserRound } from '@lucide/vue';
import { about, demos, profile } from '../content';
import type { Language } from '../types';
import CollapsibleSection from './CollapsibleSection.vue';
import SocialLinks from './SocialLinks.vue';
import CityScene from './CityScene.vue';
import DemoGallery from './DemoGallery.vue';
import './about.css';

defineProps<{ language: Language }>();
const topic_icons = [Orbit, Building2, BrainCircuit];
const featured = demos.sections.filter(entry => ['urban', 'mnist', 'flight'].includes(entry.id));
</script>
<template>
  <div class="hero">
    <div class="intro">
      <div class="greeting"><span aria-hidden="true">&gt;</span> {{ about.greeting[language] }}</div>
      <h1>{{ profile.name[language] }}<span aria-hidden="true" class="cursor">_</span></h1>
      <p class="role">{{ about.role[language] }}</p>
      <p class="affiliation"><GraduationCap :size="21"/>{{ about.affiliation[language] }}</p>
      <div class="connect">
        <a class="button-link" href="#contact"><Mail :size="18"/>{{ language === 'en' ? 'Get in touch' : '联系我' }}</a>
        <SocialLinks/>
      </div>
    </div>
    <CityScene :language="language"/>
  </div>
  <div class="bio-grid">
    <CollapsibleSection :title="about.overview[language]">
      <template #icon><UserRound/></template>
      <p v-for="paragraph in about.bio" :key="paragraph.en">{{ paragraph[language] }}</p>
    </CollapsibleSection>
    <CollapsibleSection :title="about.interests[language]">
      <template #icon><Blocks/></template>
      <div v-for="(topic, i) in about.topics" :key="topic.title.en" class="topic">
        <span><component :is="topic_icons[i]" :size="23"/></span>
        <div>
          <h3>{{ topic.title[language] }}</h3>
          <p>{{ topic.description[language] }}</p>
        </div>
      </div>
    </CollapsibleSection>
  </div>
  <section class="featured">
    <div class="section-line">
      <h2>{{ language === 'en' ? 'Interactive demos' : '交互演示' }}</h2>
      <a href="#demos">{{ language === 'en' ? 'View all demos' : '全部演示' }}<ArrowRight :size="17"/></a>
    </div>
    <DemoGallery :language="language" :entries="featured" featured/>
  </section>
</template>

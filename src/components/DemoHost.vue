<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import type { DemoInstance, DemoModule, Language } from '../types';
const props = defineProps<{ script_path: string; language: Language; title: string }>();
const demo_container = ref<HTMLElement>();
const has_error = ref(false);
let demo_instance: DemoInstance | undefined;
let is_disposed = false;
const demo_loaders: Record<string, () => Promise<DemoModule>> = {
  'demos/high-performance-simulation.js': () => import('../demos/high-performance-simulation'),
  'demos/data-science-classification.js': () => import('../demos/data-science-classification'),
  'demos/generative-ai-diffusion.js': () => import('../demos/generative-ai-diffusion'),
  'demos/urban-computing.js': () => import('../demos/urban-computing'),
  'demos/computer-vision-mnist.js': () => import('../demos/computer-vision-mnist'),
  'demos/reinforcement-learning-gridworld.js': () => import('../demos/reinforcement-learning-gridworld')
};
onMounted(async () => {
  try {
    const loadDemo = demo_loaders[props.script_path];
    if (!loadDemo) throw new Error('Unknown demo');
    const demo_module = await loadDemo();
    if (is_disposed || !demo_container.value) return;
    demo_instance = demo_module.createDemo({ container: demo_container.value, language: props.language, onError: () => { if (!is_disposed) has_error.value = true; } });
  } catch { if (!is_disposed) has_error.value = true; }
});
watch(() => props.language, (language) => demo_instance?.updateLanguage(language));
onBeforeUnmount(() => { is_disposed = true; demo_instance?.dispose(); });
</script>
<template>
  <div class="demo-canvas-container">
    <div ref="demo_container" class="demo-mount"><canvas class="demo-canvas" :aria-label="title" role="img" width="350" height="350" /></div>
    <p v-if="has_error" role="alert" class="demo-error">{{ language === 'en' ? 'This demo could not load. Please close and reopen it to retry.' : '演示加载失败，请关闭后重新打开以重试。' }}</p>
  </div>
</template>

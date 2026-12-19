<script setup lang="ts">
import { ref, useId, inject, watch } from 'vue';
import { ChevronDown } from '@lucide/vue';
import { collapse_key } from '../navigation';
const collapse_version = inject(collapse_key, ref(0));
const props = withDefaults(defineProps<{ title: string; nested?: boolean; initially_open?: boolean }>(), { initially_open: true });
const is_open = ref(props.initially_open);
watch(collapse_version, () => { is_open.value = false; });
const panel_id = useId();
</script>
<template>
  <div :class="[nested ? 'collapsible-subsection' : 'collapsible-section', { collapsed: !is_open }]">
    <component :is="nested ? 'h3' : 'h2'">
      <button type="button" :class="nested ? 'subsection-header' : 'section-header'" :aria-expanded="is_open" :aria-controls="panel_id" @click="is_open = !is_open">
        <slot name="icon"/><span class="section-label"><slot name="meta"/>{{ title }}</span>
        <ChevronDown class="toggle-icon" :size="19" />
      </button>
    </component>
    <div :id="panel_id" v-show="is_open" :class="nested ? 'subsection-content' : 'section-content'"><slot /></div>
  </div>
</template>

<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue';
import { contact } from '../content';
defineProps<{ labeled?: boolean }>();
</script>
<template>
  <div class="social-links" :class="{ labeled }">
    <a v-for="item in contact.profiles" :key="item.url" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="item.name" :title="item.name">
      <svg v-if="item.name === 'GitHub'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.16c-3.23.7-3.91-1.37-3.91-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.03 1.77 2.72 1.26 3.38.96.1-.75.4-1.26.74-1.55-2.58-.3-5.29-1.29-5.29-5.74 0-1.27.45-2.31 1.19-3.12-.12-.3-.51-1.48.11-3.08 0 0 .98-.31 3.2 1.19a11 11 0 0 1 5.8 0c2.22-1.5 3.2-1.19 3.2-1.19.62 1.6.23 2.78.11 3.08a4.5 4.5 0 0 1 1.19 3.12c0 4.47-2.72 5.44-5.31 5.73.42.36.79 1.06.79 2.15v3.19c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/>
      </svg>
      <svg v-else-if="item.name === 'LinkedIn'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M3 1h18q2 0 2 2v18q0 2-2 2H3q-2 0-2-2V3q0-2 2-2Zm1.6 8.3v10.1h3.1V9.3Zm1.55-5.1a1.8 1.8 0 1 0 .01 3.6 1.8 1.8 0 0 0-.01-3.6Zm3.7 5.1v10.1h3.1v-5.1q0-2.45 1.95-2.45 1.75 0 1.75 2.35v5.2h3.15v-5.95q0-4.4-3.8-4.4-2.1 0-3.15 1.7V9.3Z"/>
      </svg>
      <svg v-else-if="item.name === 'ORCID'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M12 .6a11.4 11.4 0 1 0 0 22.8A11.4 11.4 0 0 0 12 .6ZM7 5.3a1.1 1.1 0 1 0 .01 2.2A1.1 1.1 0 0 0 7 5.3ZM6.2 9v9h1.6V9Zm4 0v9h3.9a4.5 4.5 0 0 0 0-9Zm1.6 1.45H14a3.05 3.05 0 0 1 0 6.1h-2.2Z"/>
      </svg>
      <span v-if="labeled || !['GitHub','LinkedIn','ORCID'].includes(item.name)">{{ item.name }}</span>
      <ArrowUpRight v-if="labeled" :size="18"/>
    </a>
  </div>
</template>

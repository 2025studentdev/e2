import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

export default defineConfig({
  markdown: {
      // Sätteri 是 Astro 7 默认渲染器；此处仅指定 Shiki 主题
      shikiConfig: {
          theme: 'github-light',
      },
  },

  vite: {
      plugins: [tailwindcss()],
  },

  integrations: [react()],
});
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

export default defineConfig({
    site: 'https://101229.xyz',
    base: '/',
    trailingSlash: 'ignore',

    markdown: {
        shikiConfig: {
            theme: 'github-light',
        },
    },

    vite: {
        plugins: [tailwindcss()],
    },

    integrations: [react()],
});
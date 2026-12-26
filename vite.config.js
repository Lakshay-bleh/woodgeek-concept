import {defineConfig} from 'vite'
// source lives in src/, the built page lands in the repo root, which GitHub Pages serves
export default defineConfig({base:'./',build:{outDir:'../',emptyOutDir:false,assetsDir:'assets',assetsInlineLimit:0,modulePreload:{polyfill:false}}})

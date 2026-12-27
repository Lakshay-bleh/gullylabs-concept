import {defineConfig} from 'vite'
// version 2 lives in src-v2/ and is built into v2/, so the first version at the root stays exactly as it was
export default defineConfig({base:'./',server:{port:5291,strictPort:true},build:{outDir:'../v2',emptyOutDir:true,assetsDir:'assets',modulePreload:{polyfill:false}}})

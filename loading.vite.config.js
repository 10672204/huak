import {defineConfig} from 'vite';
export default defineConfig({define:{"process.env.NODE_ENV":JSON.stringify("production")},build:{outDir:'vendor/loading',emptyOutDir:true,lib:{entry:'src/LoadingScreen.tsx',name:'HUAKLoading',formats:['iife'],fileName:()=> 'loading.js'},minify:true}});

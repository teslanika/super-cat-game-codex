import { defineConfig } from '@playwright/test';

const port=Number(process.env.PLAYWRIGHT_PORT||5173);

export default defineConfig({
  testDir:'./tests',
  fullyParallel:false,
  workers:1,
  timeout:20000,
  use:{baseURL:`http://127.0.0.1:${port}`,viewport:{width:1280,height:1000},headless:true},
  webServer:{command:`npm run dev -- --port ${port} --strictPort`,url:`http://127.0.0.1:${port}`,reuseExistingServer:!process.env.CI},
});

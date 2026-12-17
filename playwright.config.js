import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',workers:1,use:{baseURL:'http://127.0.0.1:5173',headless:true},webServer:{command:'SOFIA_TEST_MODE=1 npm run dev -- --port 5173',url:'http://127.0.0.1:5173',reuseExistingServer:true}});

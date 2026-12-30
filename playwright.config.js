import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv'; 
const { randomUUID } = require("node:crypto");


// loading the environment variables 
dotenv.config(); 

// generate a uuid for each playwright run 

process.env.WIZ_TEST_RUN_ID ||= randomUUID();

export default defineConfig({

  //global setup which is used to setup test environment. 
  globalSetup : require.resolve("./setup/global-setup.js"),

  // global teardown environment 
  globalTeardown: require.resolve("./setup/global-teardown.js"),


  testDir: './src',

  fullyParallel: false , 
  workers : 1 , 

  retries : 0, 
  timeout : 60000 , 

  expect: {
    timeout: 10000,
  },

  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', {
      outputFolder: 'playwright-report',
      open: 'never',
    }],
  ],
 
  use: {

    baseURL: process.env.API_BASE_URL ,
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

  ], 
  
});


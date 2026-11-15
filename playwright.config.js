const { defineConfig, devices } = require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests',fullyParallel:false,workers:1,reporter:'list',timeout:30000,
 use:{baseURL:'http://127.0.0.1:8000',headless:true,launchOptions:{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'},screenshot:'only-on-failure'},
 projects:[{name:'desktop',use:{viewport:{width:1440,height:1000}}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}}]
});

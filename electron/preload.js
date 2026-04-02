// Preload script for Crash Boom Bang Guide
// Minimal preload - no Node APIs exposed to renderer for security
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});

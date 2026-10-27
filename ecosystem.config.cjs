/**
 * PM2 Process Management Ecosystem Configuration
 * For Eastport International Training College (EITC) Management Portal & ERP on VPS
 * Optimized for Ubuntu 24.04 LTS (Noble Numbat)
 *
 * Usage:
 *   pm2 start ecosystem.config.cjs --env production
 *   pm2 reload ecosystem.config.cjs
 *   pm2 logs eastport-erp
 *   pm2 status
 */

module.exports = {
  apps: [
    {
      name: "eastport-erp",
      script: "./dist/server.cjs",
      instances: process.env.PM2_INSTANCES || 1, // Default 1 worker (optimal for WebSockets); scale with PM2_INSTANCES=max
      exec_mode: process.env.PM2_INSTANCES && process.env.PM2_INSTANCES !== "1" ? "cluster" : "fork",
      watch: false,
      max_memory_restart: "1G", // Auto-restart if memory exceeds 1GB
      kill_timeout: 5000,
      wait_ready: true, // Wait for process.send('ready') from server.ts before considering worker online
      listen_timeout: 10000, // Allow up to 10s for initialization before timeout
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "0.0.0.0"
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "0.0.0.0"
      },
      env_development: {
        NODE_ENV: "development",
        PORT: 3000,
        HOST: "0.0.0.0"
      },
      error_file: "./logs/pm2-error.log",
      out_file: "./logs/pm2-out.log",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      autorestart: true,
      exp_backoff_restart_delay: 100
    }
  ]
};

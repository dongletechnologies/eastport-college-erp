/**
 * Eastport International College - PM2 Production Process Manager Configuration
 * Auto-restart on crash, log rotation, memory limits, and graceful reloading
 */

module.exports = {
  apps: [
    {
      name: "eastport-erp",
      script: "dist/server.cjs",
      instances: "max", // Utilize all CPU cores in cluster mode
      exec_mode: "cluster",
      watch: false,
      max_memory_restart: "1G",
      env_production: {
        NODE_ENV: "production",
        PORT: 3000
      },
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      error_file: "logs/pm2_error.log",
      out_file: "logs/pm2_out.log",
      merge_logs: true,
      autorestart: true,
      restart_delay: 3000,
      exp_backoff_restart_delay: 100
    }
  ]
};

// PM2 process configuration
// Usage: pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "syncboard-web",
      script: "npm",
      args: "run start",
      cwd: "/home/deploy/syncboard",
      env_file: ".env.production",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      max_memory_restart: "512M",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      error_file: "/home/deploy/syncboard/logs/web-error.log",
      out_file: "/home/deploy/syncboard/logs/web-out.log",
      merge_logs: true,
    },
    {
      name: "syncboard-api",
      script: "server/index.js",
      cwd: "/home/deploy/syncboard",
      env_file: ".env.production",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      max_memory_restart: "512M",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      error_file: "/home/deploy/syncboard/logs/api-error.log",
      out_file: "/home/deploy/syncboard/logs/api-out.log",
      merge_logs: true,
    },
  ],
};

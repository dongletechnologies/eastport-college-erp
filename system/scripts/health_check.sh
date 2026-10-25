#!/usr/bin/env bash
# =============================================================================
# Eastport International College - VPS Health & Diagnostics Monitor
# Inspects server load, RAM, disk space, PostgreSQL health, and PM2 processes
# =============================================================================

echo "======================================================"
echo "🩺 EASTPORT COLLEGE VPS SYSTEM HEALTH DIAGNOSTICS"
echo "Timestamp: $(date)"
echo "======================================================"

# 1. System Resources
echo -e "\n💻 1. CPU & Memory Usage:"
free -h

echo -e "\n💾 2. Disk Storage Utilization:"
df -h /

# 2. PostgreSQL Service Status
echo -e "\n🐘 3. PostgreSQL Database Status:"
if systemctl is-active --quiet postgresql; then
    echo " PostgreSQL service is RUNNING (active)"
else
    echo "❌ PostgreSQL service is DOWN (inactive)"
fi

# 3. Node / PM2 Processes
echo -e "\n⚡ 4. PM2 Application Status:"
if command -v pm2 &> /dev/null; then
    pm2 status
else
    echo "⚠️ PM2 not found"
fi

# 4. HTTP / API Health Endpoint
echo -e "\n🌐 5. HTTP Ping to ERP Health API (Port 3000):"
curl -s http://127.0.0.1:3000/api/health || echo "❌ Health endpoint not reachable on port 3000"

echo -e "\n======================================================\n"

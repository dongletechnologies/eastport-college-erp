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

# 5. Nginx Reverse Proxy Status
echo -e "\n🛡️ 6. Nginx Web Server Status:"
if command -v nginx &> /dev/null; then
    nginx -t 2>&1 | head -n 2
    if systemctl is-active --quiet nginx 2>/dev/null; then
        echo " Nginx service is RUNNING"
    else
        echo "⚠️ Nginx service is NOT active"
    fi
else
    echo "⚠️ Nginx not installed or not in PATH"
fi

# 6. Local Reverse Proxy Test (Detects 502 Bad Gateway)
echo -e "\n🔍 7. Local Nginx Proxy Test (Checking for 502):"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1/api/health 2>/dev/null || echo "000")
if [ "$HTTP_CODE" = "200" ]; then
    echo " Nginx proxy returned HTTP 200 OK (Clean connection to Node backend)"
elif [ "$HTTP_CODE" = "502" ]; then
    echo "❌ 502 BAD GATEWAY DETECTED! Run 'pm2 logs eastport-erp' and 'tail -n 20 /var/log/nginx/error.log'"
else
    echo "ℹ️ Local Nginx proxy returned HTTP code: $HTTP_CODE"
fi

echo -e "\n======================================================\n"

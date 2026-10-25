#!/bin/bash
# ==============================================================================
# CERTBOT SSL PROVISIONING SCRIPT FOR EASTPORT INTERNATIONAL COLLEGE
# Domains: eastportinternationalcollege.ac.ke, portal.eastportinternationalcollege.ac.ke
# ==============================================================================

set -e

echo "[SSL Setup] Installing Certbot and issuing Let's Encrypt SSL certificates..."

# Install certbot
apt-get update
apt-get install -y certbot python3-certbot-nginx

# Request certificate
certbot --nginx -d eastportinternationalcollege.ac.ke -d www.eastportinternationalcollege.ac.ke -d portal.eastportinternationalcollege.ac.ke -d admissions.eastportinternationalcollege.ac.ke --non-interactive --agree-tos -m admin@eastportinternationalcollege.ac.ke --redirect

# Setup auto-renewal cron
systemctl enable certbot.timer
systemctl start certbot.timer

echo "[SSL Setup] Let's Encrypt SSL certificates successfully active with automatic renewal!"

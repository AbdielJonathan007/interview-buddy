# Cloudflare Setup Guide

This guide details how to configure Cloudflare as the DNS, CDN, and Security provider for your Interview Buddy application.

## Prerequisites
- A domain name (e.g., `example.com`) purchased from a registrar (Namecheap, GoDaddy, etc.).
- A Cloudflare account (Free plan is sufficient).

## Step 1: Add Site to Cloudflare
1.  Log in to your Cloudflare dashboard.
2.  Click **Add a site**.
3.  Enter your domain name (e.g., `example.com`).
4.  Select the **Free** plan and click **Continue**.
5.  Cloudflare will scan your existing DNS records. Review them and click **Continue**.
6.  **Update Nameservers**: Cloudflare will provide two nameservers (e.g., `bob.ns.cloudflare.com`, `alice.ns.cloudflare.com`).
    - Go to your domain registrar's dashboard.
    - Replace your current nameservers with the Cloudflare ones.
    - Save changes.
7.  Back in Cloudflare, click **Done, check nameservers**.

## Step 2: Configure DNS
Once your site is active on Cloudflare:
1.  Go to **DNS** > **Records**.
2.  Add a **CNAME** record:
    - **Name**: `@` (root) or `www`
    - **Target**: Your S3 Bucket Website Endpoint (e.g., `interview-buddy-frontend-xyz.s3-website-us-east-1.amazonaws.com`)
    - **Proxy status**: **Proxied** (Orange Cloud) - This is critical for CDN and Security.
3.  Save the record.

## Step 3: Configure SSL/TLS
1.  Go to **SSL/TLS** > **Overview**.
2.  Set encryption mode to **Full** or **Full (Strict)**.
    - **Flexible**: Use if your S3 bucket does not support HTTPS (standard S3 website endpoints are HTTP).
    - **Full**: Use if you have CloudFront in front of S3 with an SSL certificate.
    - *Recommendation*: Since we are using S3 static hosting directly behind Cloudflare, set to **Flexible** initially. If you set up CloudFront as well, use **Full**.

3.  Go to **SSL/TLS** > **Edge Certificates**.
4.  Ensure **Always Use HTTPS** is enabled.
5.  Enable **Automatic HTTPS Rewrites**.

## Step 4: Security & WAF
1.  Go to **Security** > **WAF**.
2.  **Bot Fight Mode**: Enable it (under **Bots** or **Settings**).
3.  **DDoS Protection**: Cloudflare enables unmetered DDoS protection by default for proxied records.
4.  (Optional) Create a custom Firewall Rule:
    - Rule: `(http.request.uri.path contains "/admin")`
    - Action: `Challenge` (Managed Challenge)

## Step 5: Page Rules (Caching)
1.  Go to **Rules** > **Page Rules**.
2.  Create a Page Rule:
    - **URL**: `*example.com/*`
    - **Setting**: **Cache Level** > **Cache Everything**
    - **Setting**: **Edge Cache TTL** > **2 hours**
3.  *Note*: Be careful caching `index.html` if you update your app frequently. You might want to exclude it or set a shorter TTL.

## Step 6: Verify
1.  Visit `https://yourdomain.com`.
2.  You should see the lock icon (SSL).
3.  Check the headers in Developer Tools (Network tab) to see `cf-cache-status` and `server: cloudflare`.

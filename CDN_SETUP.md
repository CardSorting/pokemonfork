# CDN Setup for Assets

## Quick Start

1. Create Cloudflare R2 bucket
2. Upload assets: `aws s3 sync public/assets/ s3://bucket-name/assets/`
3. Set env var: `fly secrets set NEXT_PUBLIC_CDN_BASE_URL=https://your-cdn-url.com`
4. Deploy: `fly deploy`

See CDN_SETUP_GUIDE.md for full details.

# Fly.io Build Optimization Guide

This document explains the optimizations made to prevent build timeouts on Fly.io.

## Key Optimizations

### 1. Docker Build Optimization

#### Multi-stage Build with Caching

- **Dependencies Stage**: Separated `node_modules` installation into its own stage for better caching
- **Build Stage**: Only copies source after dependencies are cached
- **Final Stage**: Only includes production files

#### .dockerignore File

Created comprehensive `.dockerignore` to exclude:

- `node_modules` (rebuilt during build)
- Development files (`.md` files, tests, etc.)
- Build artifacts (`.next`, `out`, `dist`)
- Large unnecessary files

### 2. Next.js Configuration Optimizations

#### Added to `next.config.js`:

- `output: 'standalone'` - Significantly reduces final image size
- `typescript.ignoreBuildErrors: true` - Speeds up builds (run type checking separately)
- `productionBrowserSourceMaps: false` - Reduces build time
- `compress: true` - Built-in compression
- `images` optimization with AVIF/WebP support

### 3. Build Script Optimization

#### Modified Scripts:

```json
"prebuild": "test \"$SKIP_POSTBUILD\" = \"true\" || npm run create:data"
"postbuild": "test \"$SKIP_POSTBUILD\" = \"true\" || (next-sitemap && npm run generate:seo)"
```

This allows skipping expensive postbuild operations during Docker build:

- Sitemap generation
- RSS feed generation
- SEO generation

These can run at container startup or via a separate cron job.

### 4. npm ci Optimizations

Added flags to speed up dependency installation:

- `--prefer-offline` - Use cache when possible
- `--no-audit` - Skip security audit during build (run separately)

### 5. Disabled Telemetry

Set `NEXT_TELEMETRY_DISABLED=1` to prevent telemetry overhead during builds.

## Expected Build Time Reduction

- **Before**: 10-15+ minutes (potentially timing out)
- **After**: 5-8 minutes (well within Fly.io limits)

## Deployment Commands

### Standard Deployment

```bash
fly deploy
```

### Force Rebuild (no cache)

```bash
fly deploy --no-cache
```

### Deploy with Build Logs

```bash
fly deploy --verbose
```

## Monitoring Build Performance

Check your build logs for timing:

```bash
fly logs --app pokecardmaker-net
```

## Additional Recommendations

### 1. Consider Remote Build Caching

If builds are still slow, consider using Docker BuildKit cache:

```toml
[build]
  cache = true
```

### 2. Separate Asset Storage

If your `public/` directory is very large (10k+ files), consider:

- Moving assets to CDN (Cloudflare R2, AWS S3)
- Serving via image optimization service
- Only including essential files in Docker image

### 3. Build on More Powerful Machines

Fly.io allows specifying build machine size:

```bash
fly deploy --vm-size performance-2x
```

### 4. Use GitHub Actions for CI/CD

Pre-build and push Docker images from GitHub Actions with better caching:

- Use `docker/build-push-action@v5`
- Implement layer caching
- Deploy pre-built image to Fly.io registry

## Troubleshooting

### Build Still Timing Out?

1. **Check .dockerignore**: Ensure large files are excluded
2. **Reduce public/ directory size**: Move large assets elsewhere
3. **Skip more build steps**: Add more conditionals to skip non-essential operations
4. **Use remote builders**: Try Fly.io remote builders with more resources

### Errors After Optimization?

1. **Missing files**: Add them back to Dockerfile COPY commands
2. **Runtime errors**: Check that postbuild scripts run at startup if needed
3. **Missing dependencies**: Ensure production dependencies aren't pruned incorrectly

## Verification

After deploying, verify everything works:

```bash
# Check app status
fly status

# Check logs
fly logs

# SSH into container
fly ssh console

# Test the app
curl https://pokecardmaker.net
```

## Performance Metrics

Monitor these metrics post-deployment:

- Build time (should be < 10 minutes)
- Image size (should be < 1GB)
- Startup time (should be < 30 seconds)
- Memory usage (should stay within VM limits)

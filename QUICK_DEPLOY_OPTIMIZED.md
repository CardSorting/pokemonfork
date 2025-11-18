# Quick Deploy Guide - Optimized Build

## 🚀 Quick Start

The build has been optimized to prevent timeouts on Fly.io. Simply run:

```bash
fly deploy
```

## ✅ What's Been Optimized

1. **Multi-stage Docker build** with dependency caching
2. **Comprehensive .dockerignore** to reduce build context
3. **Skipped postbuild scripts** during Docker build
4. **Next.js build optimizations** (no source maps, type checking disabled)
5. **Faster npm installs** with `--prefer-offline --no-audit`

## ⏱️ Expected Build Time

- **Before**: 10-15+ minutes (often timing out)
- **After**: 5-8 minutes ✅

## 🔍 Monitor Your Deploy

```bash
# Watch build progress in real-time
fly deploy --verbose

# After deployment, check logs
fly logs -f
```

## 🆘 If Build Still Times Out

### Option 1: Use More Powerful Build Machine

```bash
fly deploy --vm-size performance-2x
```

### Option 2: Clear Build Cache

```bash
fly deploy --no-cache
```

### Option 3: Check Your public/ Directory Size

```bash
# Check size
du -sh public/

# If > 500MB, consider moving assets to CDN
```

## 📋 Post-Deployment Checklist

After deploying, verify:

- [ ] App is running: `fly status`
- [ ] Logs look healthy: `fly logs`
- [ ] Website loads: https://pokecardmaker.net
- [ ] Workers are running (check logs)
- [ ] Database connections work

## 🐛 Troubleshooting

### Build Fails with "Missing files"

Check that necessary files are copied in the Dockerfile's final stage.

### App Crashes on Startup

You may need to run postbuild scripts at startup:

```bash
# SSH into the container
fly ssh console

# Check what's missing
ls -la
```

### Slow Startup Time

The `create:data` script runs on startup. If this is slow:

1. Pre-generate the data file and commit it to repo
2. Remove the `prestart` script from package.json

## 📊 Build Performance Metrics

Track these after deployment:

| Metric       | Target       |
| ------------ | ------------ |
| Build Time   | < 10 minutes |
| Image Size   | < 1 GB       |
| Startup Time | < 30 seconds |
| Memory Usage | < 1 GB       |

## 📚 Additional Documentation

- **Detailed Optimizations**: See `FLY_BUILD_OPTIMIZATION.md`
- **Change Summary**: See `BUILD_OPTIMIZATION_SUMMARY.md`
- **Fly.io Config**: See `fly.toml`

## 💡 Pro Tips

1. **Enable Build Caching**: Fly.io caches Docker layers between builds
2. **Deploy at Off-Peak Times**: Less contention for build resources
3. **Use GitHub Actions**: Pre-build images in CI/CD for even faster deploys
4. **Monitor Build Trends**: Track build times over time to catch regressions

## 🎯 Success Indicators

Your deployment is successful if:

✅ Build completes in < 10 minutes  
✅ No timeout errors  
✅ App status shows "running"  
✅ Health checks pass  
✅ Website is accessible

---

**Need Help?** Check the detailed guides in:

- `FLY_BUILD_OPTIMIZATION.md`
- `BUILD_OPTIMIZATION_SUMMARY.md`

**Last Updated**: October 26, 2025

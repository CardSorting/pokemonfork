const nextConfig = {
  pageExtensions: ['page.tsx', 'ts', 'tsx', 'js', 'jsx'],
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  serverExternalPackages: ['@neondatabase/serverless'],
  experimental: {
    serverHostname: '0.0.0.0',
  },
  webpack: (config) => {
    config.ignoreWarnings = [
      { module: /node_modules\/replicate\/lib\/util\.js/ },
    ];
    return config;
  },
};

// Only use bundle analyzer if available and enabled
let config = nextConfig;
if (process.env.ANALYZE === 'true') {
  try {
    const withBundleAnalyzer = require('@next/bundle-analyzer')({
      enabled: true,
    });
    config = withBundleAnalyzer(nextConfig);
  } catch (err) {
    console.warn('Bundle analyzer not available:', err.message);
    // Continue with default config if bundle analyzer is not available
  }
}

module.exports = config;

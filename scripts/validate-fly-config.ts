#!/usr/bin/env tsx

import * as fs from 'fs';
import * as path from 'path';

function validateFlyConfig() {
  console.log('🔍 Validating Fly.io configuration for Redis workers...\n');

  try {
    // Check if fly.toml exists
    const flyTomlPath = path.join(process.cwd(), 'fly.toml');
    if (!fs.existsSync(flyTomlPath)) {
      console.error('❌ fly.toml not found');
      return false;
    }
    console.log('✅ fly.toml exists');

    // Read and parse fly.toml
    const flyTomlContent = fs.readFileSync(flyTomlPath, 'utf8');

    // Check for required configurations
    const checks = [
      {
        name: 'Processes defined',
        test: () => flyTomlContent.includes('[[processes]]'),
        required: true,
      },
      {
        name: 'App process defined',
        test: () => flyTomlContent.includes('app = "npm start"'),
        required: true,
      },
      {
        name: 'Workers process defined',
        test: () =>
          flyTomlContent.includes('workers = "npm run workers:image"'),
        required: true,
      },
      {
        name: 'App VM configuration',
        test: () => flyTomlContent.includes("processes = ['app']"),
        required: true,
      },
      {
        name: 'Workers VM configuration',
        test: () => flyTomlContent.includes("processes = ['workers']"),
        required: true,
      },
      {
        name: 'Workers service configuration',
        test: () => flyTomlContent.includes('internal_port = 3001'),
        required: true,
      },
      {
        name: 'Health check port',
        test: () => flyTomlContent.includes('port = 3001'),
        required: true,
      },
    ];

    let allPassed = true;
    for (const check of checks) {
      if (check.test()) {
        console.log(`✅ ${check.name}`);
      } else {
        console.log(`❌ ${check.name}`);
        if (check.required) {
          allPassed = false;
        }
      }
    }

    // Check package.json for workers script
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      if (packageJson.scripts && packageJson.scripts['workers:image']) {
        console.log('✅ workers:image script defined in package.json');
      } else {
        console.log('❌ workers:image script not found in package.json');
        allPassed = false;
      }
    }

    // Check if worker files exist
    const workerFiles = [
      'src/workers/startWorkers.ts',
      'src/workers/imageGenerationWorker.ts',
      'src/workers/imageEditWorker.ts',
      'src/lib/redis.ts',
      'src/lib/queues.ts',
    ];

    for (const file of workerFiles) {
      const filePath = path.join(process.cwd(), file);
      if (fs.existsSync(filePath)) {
        console.log(`✅ ${file} exists`);
      } else {
        console.log(`❌ ${file} not found`);
        allPassed = false;
      }
    }

    console.log('\n📊 Validation Summary:');
    if (allPassed) {
      console.log(
        '🎉 All checks passed! Fly.io configuration is ready for deployment.',
      );
      console.log('\n🚀 Ready to deploy:');
      console.log('   npm run deploy:workers');
    } else {
      console.log(
        '❌ Some checks failed. Please fix the issues before deploying.',
      );
    }

    return allPassed;
  } catch (error) {
    console.error('❌ Error validating configuration:', error);
    return false;
  }
}

console.log('🔧 Fly.io Configuration Validator');
console.log(
  '   This script validates the Fly.io configuration for Redis workers\n',
);

const isValid = validateFlyConfig();

if (isValid) {
  console.log('\n✅ Configuration is valid and ready for deployment!');
  process.exit(0);
} else {
  console.log('\n❌ Configuration has issues that need to be fixed.');
  process.exit(1);
}

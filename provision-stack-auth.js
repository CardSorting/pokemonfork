#!/usr/bin/env node

/**
 * Stack Auth Provisioning Script for Neon Project
 * Project: ep-shiny-resonance-aekjlcx5
 * 
 * This script helps you:
 * 1. Get your Neon project branch ID
 * 2. Provision Stack Auth integration
 * 3. Update your .env.local file with credentials
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Stack Auth Provisioning for Pokemon Card Maker');
console.log('Neon Project: ep-shiny-resonance-aekjlcx5\n');

// Configuration
// Use the actual Neon project ID (not the endpoint id from connection string)
const PROJECT_ID = 'restless-lab-19561088';
const DATABASE_NAME = 'neondb';
const ROLE_NAME = 'neondb_owner';

function makeAPIRequest(url, options, data = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const parsedBody = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsedBody });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function getProjectBranches(apiKey) {
  console.log('🔍 Fetching project branches...');
  
  const options = {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeAPIRequest(
      `https://console.neon.tech/api/v2/projects/${PROJECT_ID}/branches`,
      options
    );

    if (response.status === 200 && response.data.branches) {
      console.log('✅ Successfully fetched branches');
      
      // Find the main/default branch
      const defaultBranch = response.data.branches.find(branch => 
        branch.default || branch.name === 'main' || branch.name === 'master'
      );
      
      if (defaultBranch) {
        console.log(`📋 Default branch found: ${defaultBranch.name} (${defaultBranch.id})`);
        return defaultBranch.id;
      } else {
        console.log('⚠️  No default branch found, using first branch');
        return response.data.branches[0]?.id;
      }
    } else {
      console.error('❌ Failed to fetch branches:', response.data);
      return null;
    }
  } catch (error) {
    console.error('❌ Error fetching branches:', error.message);
    return null;
  }
}

async function provisionStackAuth(apiKey, branchId) {
  console.log('🔧 Provisioning Stack Auth integration...');
  
  const data = {
    auth_provider: 'stack',
    project_id: PROJECT_ID,
    branch_id: branchId,
    database_name: DATABASE_NAME,
    role_name: ROLE_NAME
  };

  const options = {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  };

  try {
    const response = await makeAPIRequest(
      'https://console.neon.tech/api/v2/projects/auth/create',
      options,
      data
    );

    if (response.status === 200 || response.status === 201) {
      console.log('✅ Stack Auth provisioned successfully!');
      return response.data;
    } else {
      console.error('❌ Failed to provision Stack Auth:', response.data);
      return null;
    }
  } catch (error) {
    console.error('❌ Error provisioning Stack Auth:', error.message);
    return null;
  }
}

function updateEnvFile(credentials) {
  const envPath = path.join(__dirname, '.env.local');
  
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env.local file not found');
    return false;
  }

  try {
    let envContent = fs.readFileSync(envPath, 'utf8');
    
    // Update Stack Auth credentials
    envContent = envContent.replace(
      /NEXT_PUBLIC_STACK_PROJECT_ID=.*/,
      `NEXT_PUBLIC_STACK_PROJECT_ID=${credentials.auth_provider_project_id || ''}`
    );
    
    envContent = envContent.replace(
      /NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY=.*/,
      `NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY=${credentials.pub_client_key || ''}`
    );
    
    envContent = envContent.replace(
      /STACK_SECRET_SERVER_KEY=.*/,
      `STACK_SECRET_SERVER_KEY=${credentials.secret_server_key || ''}`
    );

    fs.writeFileSync(envPath, envContent);
    console.log('✅ Updated .env.local with Stack Auth credentials');
    return true;
  } catch (error) {
    console.error('❌ Error updating .env.local:', error.message);
    return false;
  }
}

async function main() {
  // Check if API key is provided via environment variable
  const apiKey = process.env.NEON_API_KEY || process.argv[2];
  
  if (!apiKey) {
    console.log('❌ Neon API key required!');
    console.log('');
    console.log('📋 How to get your API key:');
    console.log('1. Go to: https://console.neon.tech/app/settings/api-keys');
    console.log('2. Click "Create API Key"');
    console.log('3. Copy the generated key');
    console.log('');
    console.log('💡 Usage:');
    console.log('   node provision-stack-auth.js YOUR_API_KEY');
    console.log('   # or');
    console.log('   NEON_API_KEY=your_key node provision-stack-auth.js');
    console.log('');
    return;
  }

  try {
    // Step 1: Get branch ID
    const branchId = await getProjectBranches(apiKey);
    if (!branchId) {
      console.log('❌ Could not determine branch ID. Exiting.');
      return;
    }

    // Step 2: Provision Stack Auth
    const credentials = await provisionStackAuth(apiKey, branchId);
    if (!credentials) {
      console.log('❌ Failed to provision Stack Auth. Exiting.');
      return;
    }

    console.log('');
    console.log('🎉 Stack Auth Credentials:');
    console.log(`Project ID: ${credentials.auth_provider_project_id}`);
    console.log(`Publishable Key: ${credentials.pub_client_key}`);
    console.log(`Secret Key: ${credentials.secret_server_key}`);
    console.log(`JWKS URL: ${credentials.jwks_url}`);
    console.log(`Schema: ${credentials.schema_name}`);
    console.log(`Table: ${credentials.table_name}`);

    // Step 3: Update .env.local
    updateEnvFile(credentials);

    console.log('');
    console.log('🚀 Next Steps:');
    console.log('1. Start your development server:');
    console.log('   npm run dev');
    console.log('');
    console.log('2. Test the setup:');
    console.log('   curl http://localhost:3000/api/test-env');
    console.log('');
    console.log('3. Visit your app and try authentication!');
    console.log('');
    console.log('🔗 Helpful Resources:');
    console.log('- Stack Auth Dashboard: https://app.stack-auth.com/');
    console.log('- Neon Console: https://console.neon.tech/app/projects/ep-shiny-resonance-aekjlcx5');
    console.log('- Stack Auth Docs: https://docs.stack-auth.com/');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

// Run the script
main();

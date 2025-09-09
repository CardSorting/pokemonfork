#!/usr/bin/env node

const { spawn } = require('child_process');

// Run drizzle-kit push with automatic responses
const child = spawn('npx', ['drizzle-kit', 'push'], {
  stdio: ['pipe', 'inherit', 'inherit']
});

// Send default responses for any prompts
const responses = [
  'create column\n',
  'create column\n', 
  'create column\n',
  'create column\n',
  'create column\n',
  'create column\n',
  'create table\n',
  'create table\n',
  'create table\n',
];

let responseIndex = 0;
const sendResponse = () => {
  if (responseIndex < responses.length) {
    setTimeout(() => {
      child.stdin.write(responses[responseIndex]);
      responseIndex++;
      sendResponse();
    }, 1000);
  }
};

// Start sending responses after a short delay
setTimeout(sendResponse, 2000);

child.on('close', (code) => {
  console.log(`Database push completed with exit code ${code}`);
  process.exit(code);
});
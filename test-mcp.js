#!/usr/bin/env node

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Test the MCP server
const serverPath = join(__dirname, 'src', 'mcp-server.js');

console.log('Testing MCP server...');
console.log('Server path:', serverPath);

const server = spawn('node', [serverPath], {
  env: {
    ...process.env,
    BLOCKS_PATH: './acrobat/blocks'
  },
  stdio: ['pipe', 'pipe', 'inherit']
});

// Send initialization request
const initRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: {}
    },
    clientInfo: {
      name: 'test-client',
      version: '1.0.0'
    }
  }
};

server.stdout.on('data', (data) => {
  console.log('Server response:', data.toString());
});

server.on('error', (error) => {
  console.error('Server error:', error);
});

server.on('close', (code) => {
  console.log(`Server exited with code ${code}`);
});

// Send the initialization request
server.stdin.write(JSON.stringify(initRequest) + '\n');

// Clean up after 5 seconds
setTimeout(() => {
  server.kill();
  process.exit(0);
}, 5000); 

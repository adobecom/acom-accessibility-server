#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function detectProjectType(projectPath) {
  const possibleConfigs = [
    { path: 'libs/blocks', type: 'Milo/Franklin', indicator: ['fstab.yaml', 'helix-query.yaml'] },
    { path: 'acrobat/blocks', type: 'Acrobat AEM', indicator: ['acrobat'] },
    { path: 'blocks', type: 'Standard AEM', indicator: ['package.json'] },
    { path: 'src/blocks', type: 'Custom AEM', indicator: ['src'] }
  ];

  for (const config of possibleConfigs) {
    const blocksPath = path.join(projectPath, config.path);
    try {
      await fs.access(blocksPath);
      
      // Check for indicator files
      let hasIndicators = false;
      for (const indicator of config.indicator) {
        try {
          await fs.access(path.join(projectPath, indicator));
          hasIndicators = true;
          break;
        } catch {
          // Continue checking
        }
      }
      
      return {
        type: config.type,
        blocksPath: config.path,
        confidence: hasIndicators ? 'high' : 'medium'
      };
    } catch {
      // Continue to next config
    }
  }
  
  return { type: 'Unknown', blocksPath: './blocks', confidence: 'low' };
}

async function createMCPConfig(projectPath, mcpServerPath) {
  const detection = await detectProjectType(projectPath);
  const cursorDir = path.join(projectPath, '.cursor');
  const mcpConfigPath = path.join(cursorDir, 'mcp.json');
  
  // Ensure .cursor directory exists
  try {
    await fs.mkdir(cursorDir, { recursive: true });
  } catch {
    // Directory might already exist
  }
  
  const config = {
    mcpServers: {
      "dc-accessibility-server": {
        command: "node",
        args: [path.resolve(mcpServerPath)],
        env: {
          BLOCKS_PATH: detection.blocksPath
        }
      }
    }
  };
  
  await fs.writeFile(mcpConfigPath, JSON.stringify(config, null, 2));
  
  return { config, detection };
}

async function main() {
  const args = process.argv.slice(2);
  const projectPath = args[0] || process.cwd();
  const mcpServerPath = args[1] || path.join(__dirname, 'src', 'mcp-server.js');
  
  console.log('🔍 Setting up DC Accessibility MCP Server...');
  console.log(`📁 Project path: ${projectPath}`);
  console.log(`🤖 MCP server path: ${mcpServerPath}`);
  
  try {
    const { config, detection } = await createMCPConfig(projectPath, mcpServerPath);
    
    console.log('\n✅ MCP configuration created successfully!');
    console.log(`📊 Detected project type: ${detection.type} (${detection.confidence} confidence)`);
    console.log(`📂 Blocks path: ${detection.blocksPath}`);
    console.log(`📄 Config file: ${path.join(projectPath, '.cursor', 'mcp.json')}`);
    
    console.log('\n📋 Next steps:');
    console.log('1. Restart Cursor IDE');
    console.log('2. Open your project in Cursor');
    console.log('3. Use the MCP tools in Cursor Composer:');
    console.log('   - "Detect the project type and available block structures"');
    console.log('   - "List all available blocks in the project"');
    console.log('   - "Analyze the accessibility of the [block-name] block"');
    
    if (detection.confidence === 'low') {
      console.log('\n⚠️  Warning: Project type detection had low confidence.');
      console.log('   You may need to manually adjust the BLOCKS_PATH in .cursor/mcp.json');
    }
    
  } catch (error) {
    console.error('❌ Error setting up MCP configuration:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
} 
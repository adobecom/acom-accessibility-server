#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import path from 'path';
import fs from 'fs';
import AccessibilityAnalyzer from './accessibility.js';

// Auto-detect blocks path based on project structure
function detectBlocksPath() {
  const possiblePaths = [
    process.env.BLOCKS_PATH,
    '../acrobat/blocks',
    './acrobat/blocks',
    './libs/blocks',  // Milo structure
    '../libs/blocks', // Milo structure
    './blocks',
    '../blocks',
    './src/blocks',
    '../src/blocks'
  ];

  for (const blockPath of possiblePaths) {
    if (blockPath && fs.existsSync(path.resolve(blockPath))) {
      return path.resolve(blockPath);
    }
  }
  
  // Default fallback
  return path.resolve(process.env.BLOCKS_PATH || '../acrobat/blocks');
}

// Initialize accessibility analyzer
const blocksPath = detectBlocksPath();
const accessibilityAnalyzer = new AccessibilityAnalyzer(blocksPath);

// Create MCP server
const server = new Server(
  {
    name: 'acom-accessibility-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'analyze_block_accessibility',
        description: 'Analyze a block for accessibility issues',
        inputSchema: {
          type: 'object',
          properties: {
            blockName: {
              type: 'string',
              description: 'Name of the block to analyze',
            },
          },
          required: ['blockName'],
        },
      },
      {
        name: 'fix_accessibility_issues',
        description: 'Fix accessibility issues in a block',
        inputSchema: {
          type: 'object',
          properties: {
            blockName: {
              type: 'string',
              description: 'Name of the block to fix',
            },
          },
          required: ['blockName'],
        },
      },
      {
        name: 'list_blocks',
        description: 'List all available blocks in the current project',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'detect_project_type',
        description: 'Detect the type of project and available block structures',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'analyze_block_accessibility': {
        const { blockName } = args;
        const blockPath = path.join(blocksPath, blockName);
        const issues = await accessibilityAnalyzer.analyzeBlock(blockPath);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                blockName,
                issuesFound: issues.length,
                issues: issues,
              }, null, 2),
            },
          ],
        };
      }

      case 'fix_accessibility_issues': {
        const { blockName } = args;
        const blockPath = path.join(blocksPath, blockName);
        const issues = await accessibilityAnalyzer.analyzeBlock(blockPath);
        await accessibilityAnalyzer.fixIssues(issues);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                blockName,
                message: 'Accessibility issues fixed',
                fixedIssues: issues.length,
              }, null, 2),
            },
          ],
        };
      }

      case 'list_blocks': {
        const fs = await import('fs/promises');
        try {
          const entries = await fs.readdir(blocksPath, { withFileTypes: true });
          const blocks = entries
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  blocksPath,
                  blocks,
                  totalBlocks: blocks.length,
                  projectType: blocksPath.includes('libs/blocks') ? 'Milo' : 'Standard AEM',
                }, null, 2),
              },
            ],
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: `Failed to list blocks: ${error.message}`,
                  blocksPath,
                }, null, 2),
              },
            ],
          };
        }
      }

      case 'detect_project_type': {
        const fs = await import('fs/promises');
        try {
          const projectInfo = {
            detectedBlocksPath: blocksPath,
            projectType: 'Unknown',
            availablePaths: [],
            recommendations: []
          };

          // Check for different project indicators
          const possiblePaths = [
            { path: './libs/blocks', type: 'Milo/Franklin' },
            { path: './acrobat/blocks', type: 'Acrobat AEM' },
            { path: './blocks', type: 'Standard AEM' },
            { path: './src/blocks', type: 'Custom AEM' }
          ];

          for (const { path: checkPath, type } of possiblePaths) {
            try {
              await fs.access(checkPath);
              projectInfo.availablePaths.push({ path: checkPath, type });
              if (checkPath === blocksPath.replace(process.cwd(), '.')) {
                projectInfo.projectType = type;
              }
            } catch {
              // Path doesn't exist, continue
            }
          }

          // Check for Milo-specific files
          try {
            await fs.access('./fstab.yaml');
            await fs.access('./helix-query.yaml');
            projectInfo.projectType = 'Milo/Franklin';
            projectInfo.recommendations.push('Detected Milo/Franklin project structure');
          } catch {
            // Not a Milo project
          }

          // Check for package.json to understand project better
          try {
            const packageJson = await fs.readFile('./package.json', 'utf8');
            const pkg = JSON.parse(packageJson);
            if (pkg.dependencies?.['@adobe/aem-cli'] || pkg.devDependencies?.['@adobe/aem-cli']) {
              projectInfo.recommendations.push('AEM CLI detected - likely Franklin/Helix project');
            }
          } catch {
            // No package.json or can't read it
          }

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(projectInfo, null, 2),
              },
            ],
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: `Failed to detect project type: ${error.message}`,
                }, null, 2),
              },
            ],
            isError: true,
          };
        }
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: error.message,
            tool: name,
            arguments: args,
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
}); 

# Adobe.com Accessibility MCP Server - Usage Guide

This guide provides step-by-step instructions for using the Adobe.com Accessibility MCP Server with different types of projects.

## Table of Contents
1. [Quick Start](#quick-start)
2. [Project Setup Examples](#project-setup-examples)
3. [Using the Tools](#using-the-tools)
4. [Common Workflows](#common-workflows)
5. [Troubleshooting](#troubleshooting)

## Quick Start

### Prerequisites
- Node.js v16 or higher
- Cursor IDE with MCP support
- An AEM/Franklin project with blocks

### 1. Install and Setup
```bash
# Navigate to the MCP server directory
cd /Users/blainegunn/Sites/MCPs/mcp-server

# Install dependencies
npm install

# Navigate to your project
cd /path/to/your/project

# Auto-setup MCP
/Users/blainegunn/Sites/MCPs/mcp-server/npm run setup $(pwd)

# Open in Cursor
cursor .
```

### 2. Verify Setup
In Cursor Composer, test the connection:
```
"Detect the project type and available block structures"
```

## Project Setup Examples

### Example 1: Milo Project
```bash
# Clone Milo
git clone https://github.com/adobecom/milo.git
cd milo

# Setup MCP (auto-detects libs/blocks)
/Users/blainegunn/Sites/MCPs/mcp-server/npm run setup $(pwd)

# Open in Cursor
cursor .

# Test in Cursor Composer
"List all available blocks in the project"
```

**Expected Output:**
```json
{
  "blocksPath": "/path/to/milo/libs/blocks",
  "blocks": ["hero", "cards", "columns", "text", ...],
  "totalBlocks": 25,
  "projectType": "Milo"
}
```

### Example 2: Standard AEM Project
```bash
# Navigate to your AEM project
cd /path/to/your/aem-project

# Setup MCP (will detect ./blocks)
/Users/blainegunn/Sites/MCPs/mcp-server/npm run setup $(pwd)

# Open in Cursor
cursor .
```

### Example 3: Custom Project Structure
```bash
# For projects with blocks in ./src/blocks
cd /path/to/custom-project

# Manual setup with custom path
cat > .cursor/mcp.json << EOF
{
  "mcpServers": {
    "acom-accessibility-server": {
      "command": "node",
      "args": ["/Users/blainegunn/Sites/MCPs/mcp-server/src/mcp-server.js"],
      "env": {
        "BLOCKS_PATH": "./src/blocks"
      }
    }
  }
}
EOF

# Restart Cursor
cursor .
```

## Using the Tools

### Basic Analysis Commands

#### 1. List Available Blocks
```
"List all available blocks in the project"
```

**Use Case:** Get an overview of all blocks available for analysis.

#### 2. Analyze a Specific Block
```
"Analyze the accessibility of the hero block"
```

**Use Case:** Get detailed accessibility issues for a specific block.

**Sample Output:**
```json
{
  "blockName": "hero",
  "issuesFound": 3,
  "issues": [
    {
      "type": "screen-reader",
      "severity": "error",
      "category": "Image Accessibility",
      "message": "Image missing alt text for screen readers",
      "file": "/path/to/hero/hero.js",
      "line": 15,
      "wcagLevel": "A",
      "wcagCriterion": "1.1.1",
      "suggestion": "Add descriptive alt text or alt=\"\" for decorative images",
      "screenReaderImpact": "high"
    }
  ]
}
```

#### 3. Fix Issues Automatically
```
"Fix accessibility issues in the hero block"
```

**Use Case:** Automatically apply fixes for common accessibility issues.

### Advanced Analysis Commands

#### 1. Comprehensive Screen Reader Analysis
```
"Perform comprehensive screen reader analysis of the navigation block"
```

**Use Case:** Deep analysis focusing on screen reader compatibility.

#### 2. ARIA Implementation Check
```
"Check ARIA implementation in the modal block"
```

**Use Case:** Validate ARIA labels, roles, and properties.

#### 3. Keyboard Navigation Analysis
```
"Validate keyboard navigation in the dropdown block"
```

**Use Case:** Ensure keyboard accessibility and proper tab order.

#### 4. Generate Reports
```
"Generate accessibility report for the carousel block"
```

**Use Case:** Create detailed reports for documentation or compliance.

### Report Generation

#### JSON Report (Default)
```
"Generate accessibility report for the hero block"
```

#### Markdown Report
```
"Generate accessibility report for the hero block in markdown format"
```

#### HTML Report
```
"Generate accessibility report for the hero block in HTML format"
```

## Common Workflows

### Workflow 1: New Block Development
1. **Create your block**
2. **Initial analysis:**
   ```
   "Analyze the accessibility of the new-block"
   ```
3. **Fix critical issues:**
   ```
   "Fix accessibility issues in the new-block"
   ```
4. **Validate screen reader compatibility:**
   ```
   "Perform comprehensive screen reader analysis of the new-block"
   ```
5. **Generate compliance report:**
   ```
   "Generate accessibility report for the new-block in HTML format"
   ```

### Workflow 2: Existing Block Audit
1. **List all blocks:**
   ```
   "List all available blocks in the project"
   ```
2. **Analyze each block systematically:**
   ```
   "Analyze the accessibility of the hero block"
   "Analyze the accessibility of the navigation block"
   "Analyze the accessibility of the footer block"
   ```
3. **Focus on high-impact issues:**
   ```
   "Perform comprehensive screen reader analysis of the navigation block"
   ```
4. **Generate summary report:**
   ```
   "Generate accessibility report for the navigation block in markdown format"
   ```

### Workflow 3: WCAG Compliance Check
1. **Detect project structure:**
   ```
   "Detect the project type and available block structures"
   ```
2. **Analyze for specific WCAG level:**
   ```
   "Analyze the hero block for WCAG AA compliance"
   ```
3. **Check ARIA implementation:**
   ```
   "Check ARIA implementation in the modal block"
   ```
4. **Validate keyboard navigation:**
   ```
   "Validate keyboard navigation in all interactive blocks"
   ```

## Troubleshooting

### Issue: MCP Server Not Appearing in Cursor

**Symptoms:**
- MCP tools not available in Cursor Composer
- No accessibility commands recognized

**Solutions:**
1. **Check configuration file:**
   ```bash
   cat .cursor/mcp.json
   ```
   
2. **Verify file paths are absolute:**
   ```json
   {
     "mcpServers": {
       "acom-accessibility-server": {
         "command": "node",
         "args": ["/Users/blainegunn/Sites/MCPs/mcp-server/src/mcp-server.js"],
         "env": {
           "BLOCKS_PATH": "./libs/blocks"
         }
       }
     }
   }
   ```

3. **Restart Cursor completely:**
   ```bash
   # Close Cursor completely, then reopen
   cursor .
   ```

4. **Test MCP server manually:**
   ```bash
   cd /Users/blainegunn/Sites/MCPs/mcp-server
   node test-mcp.js
   ```

### Issue: Tool Calls Failing

**Symptoms:**
- Commands recognized but return errors
- "Failed to analyze block" messages

**Solutions:**
1. **Check blocks directory exists:**
   ```bash
   ls -la ./libs/blocks  # or your BLOCKS_PATH
   ```

2. **Verify permissions:**
   ```bash
   ls -la ./libs/blocks/hero  # Should show readable files
   ```

3. **Test with detect command:**
   ```
   "Detect the project type and available block structures"
   ```

4. **Check specific block exists:**
   ```
   "List all available blocks in the project"
   ```

### Issue: Auto-Detection Not Working

**Symptoms:**
- Wrong project type detected
- Incorrect blocks path

**Solutions:**
1. **Manual configuration:**
   ```json
   {
     "mcpServers": {
       "acom-accessibility-server": {
         "command": "node",
         "args": ["/Users/blainegunn/Sites/MCPs/mcp-server/src/mcp-server.js"],
         "env": {
           "BLOCKS_PATH": "./your/actual/blocks/path"
         }
       }
     }
   }
   ```

2. **Use detect tool for debugging:**
   ```
   "Detect the project type and available block structures"
   ```

### Issue: No Accessibility Issues Found

**Symptoms:**
- Analysis returns empty results
- All blocks show as "perfect"

**Solutions:**
1. **Check file types are supported:**
   - Ensure blocks contain `.js`, `.jsx`, `.ts`, `.tsx`, `.html`, or `.css` files

2. **Verify block structure:**
   ```bash
   find ./libs/blocks/hero -name "*.js" -o -name "*.html" -o -name "*.css"
   ```

3. **Test with a known problematic block:**
   - Create a test block with obvious issues (missing alt text, etc.)

## Advanced Usage

### Custom Block Paths
```bash
# For non-standard structures
export BLOCKS_PATH="/custom/path/to/blocks"
/Users/blainegunn/Sites/MCPs/mcp-server/npm run setup $(pwd)
```

### Multiple Projects
```bash
# Setup MCP for multiple projects
for project in project1 project2 project3; do
  cd /path/to/$project
  /Users/blainegunn/Sites/MCPs/mcp-server/npm run setup $(pwd)
done
```

### Batch Analysis
```bash
# Use Cursor Composer with multiple commands:
"List all available blocks in the project"
# Then analyze each block returned in the list
"Analyze the accessibility of the hero block"
"Analyze the accessibility of the navigation block"
"Analyze the accessibility of the footer block"
```

## Best Practices

1. **Start with project detection:**
   ```
   "Detect the project type and available block structures"
   ```

2. **List blocks before analysis:**
   ```
   "List all available blocks in the project"
   ```

3. **Focus on critical issues first:**
   ```
   "Analyze the accessibility of the [block-name] block"
   ```

4. **Use comprehensive analysis for important blocks:**
   ```
   "Perform comprehensive screen reader analysis of the [block-name] block"
   ```

5. **Generate reports for documentation:**
   ```
   "Generate accessibility report for the [block-name] block in HTML format"
   ```

6. **Test fixes after implementation:**
   ```
   "Analyze the accessibility of the [block-name] block"
   ```

This guide should help you get started with the Adobe.com Accessibility MCP Server and use it effectively for your accessibility testing needs. 
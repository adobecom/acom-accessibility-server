# Adobe.com Accessibility MCP Server

A Model Context Protocol (MCP) server that provides comprehensive accessibility analysis tools for Adobe Experience Manager (AEM) blocks, with specialized focus on screen reader compatibility and WCAG compliance.

## Features

This MCP server provides the following tools:

### Core Accessibility Tools
- **analyze_block_accessibility**: Analyze a block for accessibility issues
- **fix_accessibility_issues**: Automatically fix common accessibility issues
- **list_blocks**: List all available blocks in the current project
- **detect_project_type**: Auto-detect project structure and recommend configuration

## Screen Reader Accessibility Features

### Comprehensive WCAG Compliance Checking
- **WCAG 2.1 Level A, AA, AAA** compliance validation
- **Screen reader impact assessment** for each issue
- **ARIA implementation validation** with role and property checking
- **Keyboard navigation analysis** for screen reader users

### Advanced Screen Reader Checks
- **ARIA Labels & Roles**: Validates proper ARIA implementation
- **Heading Structure**: Ensures logical heading hierarchy for navigation
- **Focus Management**: Checks keyboard accessibility and tab order
- **Semantic Structure**: Validates landmark roles and semantic HTML
- **Image Accessibility**: Enhanced alt text and complex image description checks
- **Form Accessibility**: Label association and fieldset grouping validation
- **Table Accessibility**: Header identification and caption requirements
- **Link Accessibility**: Meaningful link text and external link indicators
- **Dynamic Content**: ARIA live regions for content updates
- **Color Contrast**: Basic contrast ratio validation prompts

### Report Generation
- **JSON Reports**: Detailed technical data for developers
- **Markdown Reports**: Human-readable documentation format
- **HTML Reports**: Visual reports with styling and metrics
- **WCAG Compliance Scoring**: Percentage-based compliance metrics
- **Screen Reader Compatibility Scoring**: 0-100 scale assessment

## Prerequisites

- Node.js (v16 or higher)
- Cursor IDE with MCP support

## Quick Start

### 1. Install Dependencies
```bash
cd mcp-server
npm install
```

### 2. Automated Setup (Recommended)

Use the automated setup script to configure the MCP for any project:

```bash
# Setup for current directory
npm run setup

# Setup for a specific project
npm run setup /path/to/your/project

# Example: Setup for Milo
git clone https://github.com/adobecom/milo.git
cd milo
/path/to/mcp-server/npm run setup $(pwd)
```

The setup script will:
1. Auto-detect your project type (Milo, Standard AEM, etc.)
2. Create the appropriate `.cursor/mcp.json` configuration
3. Set the correct blocks path for your project structure

### 3. Open in Cursor
```bash
# Open your project in Cursor
cursor .
```

### 4. Start Using
In Cursor Composer, try:
```
"List all available blocks in the project"
"Analyze the accessibility of the hero block"
```

## Project-Specific Setup

### Milo Projects (https://github.com/adobecom/milo)

For Milo-based projects, the MCP server automatically detects the `libs/blocks` structure:

```bash
git clone https://github.com/adobecom/milo.git
cd milo
/path/to/your/mcp-server/npm run setup $(pwd)
cursor .
```

### Other AEM/Franklin Projects

The MCP server supports various project structures:

- **Milo/Franklin**: `./libs/blocks`
- **Standard AEM**: `./blocks`
- **Acrobat AEM**: `./acrobat/blocks`
- **Custom AEM**: `./src/blocks`

## Manual Configuration

If you prefer manual setup, create `.cursor/mcp.json` in your project root:

### For Milo Projects:
```json
{
  "mcpServers": {
    "acom-accessibility-server": {
      "command": "node",
      "args": ["/absolute/path/to/your/mcp-server/src/mcp-server.js"],
      "env": {
        "BLOCKS_PATH": "./libs/blocks"
      }
    }
  }
}
```

### For Standard AEM Projects:
```json
{
  "mcpServers": {
    "acom-accessibility-server": {
      "command": "node",
      "args": ["/absolute/path/to/your/mcp-server/src/mcp-server.js"],
      "env": {
        "BLOCKS_PATH": "./blocks"
      }
    }
  }
}
```

### Using Cursor Settings UI (Alternative)

1. Open Cursor IDE
2. Go to **Settings** → **Features** → **MCP**
3. Click **"+ Add New MCP Server"**
4. Configure the server:
   - **Name**: `acom-accessibility-server`
   - **Transport**: `stdio`
   - **Command**: `node`
   - **Args**: `["/absolute/path/to/your/mcp-server/src/mcp-server.js"]`
   - **Environment Variables**:
     - `BLOCKS_PATH`: `./libs/blocks` (or appropriate path)

## Usage in Cursor

Once configured, you can use the MCP tools in Cursor's Composer:

### Basic Commands
```
"List all available blocks in the project"
"Analyze the accessibility of the hero block"
"Fix accessibility issues in the navigation block"
"Detect the project type and available block structures"
```

### Screen Reader Analysis Commands
```
"Perform comprehensive screen reader analysis of the carousel block"
"Check ARIA implementation in the modal block"
"Validate keyboard navigation in the dropdown block"
"Generate accessibility report for the form block"
```

### Advanced Analysis
```
"Analyze the hero block for WCAG AA compliance"
"Generate HTML accessibility report for navigation block"
"Check all accessibility issues in the footer block"
```

## Environment Variables

- `BLOCKS_PATH`: Path to the directory containing AEM blocks
  - Default: `../acrobat/blocks`
  - Milo: `./libs/blocks`
  - Standard AEM: `./blocks`
  - Custom: `./src/blocks`

## Supported File Types

The accessibility analyzer checks:
- **JavaScript**: `.js`, `.jsx` - Dynamic content and event handlers
- **TypeScript**: `.ts`, `.tsx` - Type-safe accessibility implementations
- **HTML**: `.html` - Semantic structure and ARIA attributes
- **CSS**: `.css` - Focus indicators and visual accessibility

## Accessibility Checks

### Screen Reader Specific Checks
1. **ARIA Labels & Roles**: Validates proper ARIA implementation for all interactive elements
2. **Heading Structure**: Ensures logical h1-h6 hierarchy for screen reader navigation
3. **Focus Management**: Checks keyboard accessibility, tab order, and skip links
4. **Semantic Structure**: Validates HTML5 landmarks and semantic elements
5. **Form Accessibility**: Label association, fieldset grouping, and input descriptions
6. **Table Accessibility**: Header identification, scope attributes, and captions
7. **Link Accessibility**: Meaningful link text and external link indicators
8. **Image Accessibility**: Alt text, complex image descriptions, and decorative image handling
9. **Dynamic Content**: ARIA live regions for content updates and SPA navigation
10. **Keyboard Navigation**: Mouse event alternatives and keyboard event handlers

### WCAG 2.1 Compliance Levels
- **Level A**: Basic accessibility requirements
- **Level AA**: Standard compliance (recommended)
- **Level AAA**: Enhanced accessibility (highest level)

### Screen Reader Impact Assessment
- **High Impact**: Critical issues that prevent screen reader functionality
- **Medium Impact**: Issues that hinder but don't prevent screen reader use
- **Low Impact**: Minor issues that may cause confusion
- **Variable Impact**: Context-dependent accessibility concerns

## Testing & Troubleshooting

### Test the MCP Server
```bash
cd mcp-server
node test-mcp.js
```

### Common Issues

#### Server Not Appearing in Cursor
1. Check `.cursor/mcp.json` exists in project root
2. Verify file paths are absolute and correct
3. Restart Cursor IDE
4. Check Cursor's MCP settings

#### Tool Calls Failing
1. Verify `BLOCKS_PATH` points to correct directory
2. Ensure blocks directory exists and contains subdirectories
3. Check file permissions (read/write access)

#### Auto-Detection Issues
Use the detect tool to troubleshoot:
```
"Detect the project type and available block structures"
```

### Debug Mode
For detailed logging, check the terminal where Cursor is running or use:
```bash
cd mcp-server
node src/mcp-server.js
```

## Development

### Adding New Features
1. Edit `src/accessibility.js` for analysis logic
2. Edit `src/mcp-server.js` to add new MCP tools
3. Update this README with new functionality
4. Test with `node test-mcp.js`

### Project Structure
```
mcp-server/
├── src/
│   ├── mcp-server.js      # Main MCP server
│   ├── accessibility.js   # Accessibility analysis engine
│   └── index.js          # Express server (optional)
├── setup-mcp.js          # Automated setup script
├── test-mcp.js           # Testing script
├── package.json          # Dependencies
└── README.md             # This file
```

## Examples

### Real-World Usage
```bash
# 1. Setup for Milo project
git clone https://github.com/adobecom/milo.git
cd milo
/path/to/mcp-server/npm run setup $(pwd)

# 2. Open in Cursor
cursor .

# 3. Use in Cursor Composer:
# "List all available blocks in the project"
# "Analyze the accessibility of the hero block"
# "Generate accessibility report for navigation block"
```

### Sample Output
The MCP provides detailed accessibility reports including:
- Issue severity (error, warning, info)
- WCAG criterion references
- Screen reader impact assessment
- Specific fix suggestions
- Compliance scoring

## License

This project is part of the Adobe Experience Manager Developer Collection. 

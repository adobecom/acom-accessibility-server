import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';
import AccessibilityAnalyzer from './accessibility.js';

// Load environment variables
dotenv.config();

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

const app = express();
const port = process.env.PORT || 3000;

// Get the directory name
const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(dirname, '../public')));

// Context store
const contextStore = new Map();

// Initialize accessibility analyzer
const blocksPath = path.resolve(process.env.BLOCKS_PATH || '../acrobat/blocks');
const accessibilityAnalyzer = new AccessibilityAnalyzer(blocksPath);

// MCP Routes
app.post('/context', (req, res) => {
  const { sessionId, context } = req.body;
  if (!sessionId || !context) {
    return res.status(400).json({ error: 'sessionId and context are required' });
  }
  
  contextStore.set(sessionId, context);
  logger.info(`Context stored for session: ${sessionId}`);
  return res.json({ success: true });
});

app.get('/context/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const context = contextStore.get(sessionId);
  
  if (!context) {
    return res.status(404).json({ error: 'Context not found' });
  }
  
  return res.json({ context });
});

app.delete('/context/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const deleted = contextStore.delete(sessionId);
  
  if (!deleted) {
    return res.status(404).json({ error: 'Context not found' });
  }
  
  logger.info(`Context deleted for session: ${sessionId}`);
  return res.json({ success: true });
});

// Accessibility Analysis Routes
app.get('/accessibility/analyze/:blockName', async (req, res) => {
  try {
    const { blockName } = req.params;
    const blockPath = path.join(blocksPath, blockName);
    
    const issues = await accessibilityAnalyzer.analyzeBlock(blockPath);
    return res.json({ issues });
  } catch (error) {
    logger.error('Error analyzing block:', error);
    return res.status(500).json({ error: 'Failed to analyze block' });
  }
});

app.post('/accessibility/fix/:blockName', async (req, res) => {
  try {
    const { blockName } = req.params;
    const blockPath = path.join(blocksPath, blockName);
    
    const issues = await accessibilityAnalyzer.analyzeBlock(blockPath);
    await accessibilityAnalyzer.fixIssues(issues);
    
    return res.json({
      message: 'Accessibility issues fixed',
      fixedIssues: issues.length,
    });
  } catch (error) {
    logger.error('Error fixing accessibility issues:', error);
    return res.status(500).json({ error: 'Failed to fix accessibility issues' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => res.json({ status: 'healthy' }));

// Start server
app.listen(port, () => {
  logger.info(`MCP Server running on port ${port}`);
}); 

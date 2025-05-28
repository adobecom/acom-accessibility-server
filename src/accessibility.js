import fs from 'fs/promises';
import path from 'path';

class AccessibilityAnalyzer {
  constructor(blocksPath) {
    this.blocksPath = blocksPath;
    this.screenReaderRules = this.initializeScreenReaderRules();
  }

  initializeScreenReaderRules() {
    return {
      // ARIA rules for screen readers
      aria: {
        requiredLabels: ['button', 'input', 'select', 'textarea', 'img'],
        landmarkRoles: ['banner', 'navigation', 'main', 'complementary', 'contentinfo'],
        interactiveRoles: ['button', 'link', 'menuitem', 'tab', 'checkbox', 'radio'],
        forbiddenCombinations: [
          { element: 'button', forbiddenRole: 'link' },
          { element: 'a', forbiddenRole: 'button' }
        ]
      },
      // Heading structure for screen reader navigation
      headings: {
        maxLevel: 6,
        shouldBeSequential: true
      },
      // Focus management
      focus: {
        requiredForInteractive: true,
        skipLinksRequired: true
      },
      // Content structure
      content: {
        listStructure: true,
        tableHeaders: true,
        formLabels: true
      }
    };
  }

  async analyzeBlock(blockPath) {
    try {
      const files = await this.getBlockFiles(blockPath);
      const issues = [];

      for (const file of files) {
        const content = await fs.readFile(file, 'utf-8');
        const fileIssues = await this.analyzeFile(content, file);
        issues.push(...fileIssues);
      }

      // Perform cross-file analysis for screen reader navigation
      const crossFileIssues = await this.analyzeCrossFileAccessibility(files);
      issues.push(...crossFileIssues);

      return this.prioritizeIssues(issues);
    } catch (error) {
      console.error(`Error analyzing block ${blockPath}:`, error);
      throw error;
    }
  }

  async getBlockFiles(blockPath) {
    const files = [];
    const entries = await fs.readdir(blockPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(blockPath, entry.name);
      if (entry.isDirectory()) {
        files.push(...await this.getBlockFiles(fullPath));
      } else if (entry.isFile() && this.isRelevantFile(entry.name)) {
        files.push(fullPath);
      }
    }

    return files;
  }

  isRelevantFile(filename) {
    const relevantExtensions = ['.js', '.jsx', '.ts', '.tsx', '.html', '.css'];
    return relevantExtensions.some(ext => filename.endsWith(ext));
  }

  async analyzeFile(content, filePath) {
    const issues = [];
    const fileType = this.getFileType(filePath);
    
    // Screen reader specific checks
    issues.push(...this.checkAriaLabelsAndRoles(content, filePath));
    issues.push(...this.checkHeadingStructure(content, filePath));
    issues.push(...this.checkFocusManagement(content, filePath));
    issues.push(...this.checkSemanticStructure(content, filePath));
    issues.push(...this.checkImageAccessibility(content, filePath));
    issues.push(...this.checkFormAccessibility(content, filePath));
    issues.push(...this.checkTableAccessibility(content, filePath));
    issues.push(...this.checkListStructure(content, filePath));
    issues.push(...this.checkLinkAccessibility(content, filePath));
    issues.push(...this.checkColorContrast(content, filePath));
    issues.push(...this.checkKeyboardNavigation(content, filePath));

    // File-type specific checks
    if (fileType === 'javascript') {
      issues.push(...this.checkJavaScriptAccessibility(content, filePath));
    } else if (fileType === 'css') {
      issues.push(...this.checkCSSAccessibility(content, filePath));
    }

    return issues;
  }

  getFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) return 'javascript';
    if (ext === '.css') return 'css';
    if (ext === '.html') return 'html';
    return 'unknown';
  }

  checkAriaLabelsAndRoles(content, filePath) {
    const issues = [];
    
    // Check for missing ARIA labels on interactive elements
    const interactiveElements = [
      { pattern: /<button[^>]*>/gi, element: 'button', requiredAttrs: ['aria-label', 'aria-labelledby'] },
      { pattern: /<input[^>]*type=["']?button["']?[^>]*>/gi, element: 'input[type="button"]', requiredAttrs: ['aria-label', 'aria-labelledby'] },
      { pattern: /<input[^>]*type=["']?submit["']?[^>]*>/gi, element: 'input[type="submit"]', requiredAttrs: ['aria-label', 'value'] },
      { pattern: /<a[^>]*href[^>]*>/gi, element: 'link', requiredAttrs: ['aria-label', 'title'] },
      { pattern: /<div[^>]*onclick[^>]*>/gi, element: 'clickable div', requiredAttrs: ['role', 'aria-label'] },
      { pattern: /<span[^>]*onclick[^>]*>/gi, element: 'clickable span', requiredAttrs: ['role', 'aria-label'] }
    ];

    interactiveElements.forEach(({ pattern, element, requiredAttrs }) => {
      const matches = content.match(pattern) || [];
      matches.forEach(match => {
        const hasRequiredAttr = requiredAttrs.some(attr => 
          match.includes(attr + '=') || 
          (attr === 'value' && match.includes('value=')) ||
          (element === 'link' && match.includes('>') && !match.includes('><'))
        );

        if (!hasRequiredAttr) {
          issues.push({
            type: 'screen-reader',
            severity: 'error',
            category: 'ARIA Labels',
            message: `${element} missing screen reader accessible label`,
            file: filePath,
            line: this.findLineNumber(content, match),
            wcagLevel: 'AA',
            wcagCriterion: '4.1.2',
            suggestion: `Add one of: ${requiredAttrs.join(', ')} to make this ${element} accessible to screen readers`,
            screenReaderImpact: 'high',
            fix: this.generateAriaLabelFix(match, element)
          });
        }
      });
    });

    // Check for invalid ARIA roles
    const ariaRolePattern = /aria-role=["']([^"']+)["']/gi;
    const validRoles = ['alert', 'alertdialog', 'application', 'article', 'banner', 'button', 'cell', 'checkbox', 'columnheader', 'combobox', 'complementary', 'contentinfo', 'definition', 'dialog', 'directory', 'document', 'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading', 'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main', 'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation', 'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup', 'rowheader', 'scrollbar', 'search', 'searchbox', 'separator', 'slider', 'spinbutton', 'status', 'switch', 'tab', 'table', 'tablist', 'tabpanel', 'term', 'textbox', 'timer', 'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem'];
    
    let match;
    while ((match = ariaRolePattern.exec(content)) !== null) {
      const role = match[1];
      if (!validRoles.includes(role)) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'ARIA Roles',
          message: `Invalid ARIA role: "${role}"`,
          file: filePath,
          line: this.findLineNumber(content, match[0]),
          wcagLevel: 'AA',
          wcagCriterion: '4.1.2',
          suggestion: `Use a valid ARIA role. Valid roles include: ${validRoles.slice(0, 10).join(', ')}...`,
          screenReaderImpact: 'high'
        });
      }
    }

    return issues;
  }

  checkHeadingStructure(content, filePath) {
    const issues = [];
    const headingPattern = /<h([1-6])[^>]*>/gi;
    const headings = [];
    
    let match;
    while ((match = headingPattern.exec(content)) !== null) {
      headings.push({
        level: parseInt(match[1]),
        line: this.findLineNumber(content, match[0]),
        content: match[0]
      });
    }

    // Check for proper heading hierarchy
    for (let i = 0; i < headings.length; i++) {
      const current = headings[i];
      const previous = headings[i - 1];

      if (i === 0 && current.level !== 1) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Heading Structure',
          message: 'Page should start with h1 for proper screen reader navigation',
          file: filePath,
          line: current.line,
          wcagLevel: 'AA',
          wcagCriterion: '1.3.1',
          suggestion: 'Start page with h1 heading',
          screenReaderImpact: 'medium'
        });
      }

      if (previous && current.level > previous.level + 1) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'Heading Structure',
          message: `Heading level skipped: h${previous.level} to h${current.level}`,
          file: filePath,
          line: current.line,
          wcagLevel: 'AA',
          wcagCriterion: '1.3.1',
          suggestion: `Use h${previous.level + 1} instead of h${current.level} for proper screen reader navigation`,
          screenReaderImpact: 'high'
        });
      }
    }

    return issues;
  }

  checkFocusManagement(content, filePath) {
    const issues = [];

    // Check for custom interactive elements without tabindex
    const customInteractivePattern = /<(div|span)[^>]*onclick[^>]*>/gi;
    let match;
    while ((match = customInteractivePattern.exec(content)) !== null) {
      if (!match[0].includes('tabindex=')) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'Focus Management',
          message: 'Custom interactive element not keyboard accessible',
          file: filePath,
          line: this.findLineNumber(content, match[0]),
          wcagLevel: 'AA',
          wcagCriterion: '2.1.1',
          suggestion: 'Add tabindex="0" and keyboard event handlers',
          screenReaderImpact: 'high',
          fix: this.generateFocusFix(match[0])
        });
      }
    }

    // Check for skip links
    const skipLinkPattern = /<a[^>]*href=["']#[^"']*["'][^>]*>skip/gi;
    if (!skipLinkPattern.test(content) && content.includes('<nav')) {
      issues.push({
        type: 'screen-reader',
        severity: 'warning',
        category: 'Focus Management',
        message: 'Missing skip navigation link for screen readers',
        file: filePath,
        line: 1,
        wcagLevel: 'AA',
        wcagCriterion: '2.4.1',
        suggestion: 'Add skip link: <a href="#main-content">Skip to main content</a>',
        screenReaderImpact: 'medium'
      });
    }

    return issues;
  }

  checkSemanticStructure(content, filePath) {
    const issues = [];

    // Check for landmark roles
    const landmarks = ['main', 'nav', 'aside', 'header', 'footer'];
    const hasLandmarks = landmarks.some(landmark => 
      content.includes(`<${landmark}`) || content.includes(`role="${landmark}"`)
    );

    if (!hasLandmarks && content.length > 1000) {
      issues.push({
        type: 'screen-reader',
        severity: 'warning',
        category: 'Semantic Structure',
        message: 'Missing landmark roles for screen reader navigation',
        file: filePath,
        line: 1,
        wcagLevel: 'AA',
        wcagCriterion: '1.3.1',
        suggestion: 'Add semantic HTML5 elements or ARIA landmark roles (main, nav, aside, header, footer)',
        screenReaderImpact: 'medium'
      });
    }

    return issues;
  }

  checkImageAccessibility(content, filePath) {
    const issues = [];

    // Enhanced image accessibility checks
    const imgPattern = /<img[^>]*>/gi;
    let match;
    while ((match = imgPattern.exec(content)) !== null) {
      const imgTag = match[0];
      
      // Check for alt text
      if (!imgTag.includes('alt=')) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'Image Accessibility',
          message: 'Image missing alt text for screen readers',
          file: filePath,
          line: this.findLineNumber(content, imgTag),
          wcagLevel: 'A',
          wcagCriterion: '1.1.1',
          suggestion: 'Add descriptive alt text or alt="" for decorative images',
          screenReaderImpact: 'high',
          fix: this.generateAltTextFix(imgTag)
        });
      }

      // Check for empty alt on non-decorative images
      if (imgTag.includes('alt=""') && !imgTag.includes('role="presentation"')) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Image Accessibility',
          message: 'Image with empty alt text may need description',
          file: filePath,
          line: this.findLineNumber(content, imgTag),
          wcagLevel: 'A',
          wcagCriterion: '1.1.1',
          suggestion: 'Verify if image is decorative. If not, add descriptive alt text',
          screenReaderImpact: 'medium'
        });
      }

      // Check for complex images without longdesc or aria-describedby
      if (imgTag.includes('chart') || imgTag.includes('graph') || imgTag.includes('diagram')) {
        if (!imgTag.includes('aria-describedby=') && !imgTag.includes('longdesc=')) {
          issues.push({
            type: 'screen-reader',
            severity: 'warning',
            category: 'Image Accessibility',
            message: 'Complex image may need extended description',
            file: filePath,
            line: this.findLineNumber(content, imgTag),
            wcagLevel: 'AA',
            wcagCriterion: '1.1.1',
            suggestion: 'Add aria-describedby pointing to detailed description for complex images',
            screenReaderImpact: 'medium'
          });
        }
      }
    }

    return issues;
  }

  checkFormAccessibility(content, filePath) {
    const issues = [];

    // Check form labels
    const inputPattern = /<input[^>]*>/gi;
    let match;
    while ((match = inputPattern.exec(content)) !== null) {
      const inputTag = match[0];
      const hasId = /id=["']([^"']+)["']/.exec(inputTag);
      
      if (hasId && !inputTag.includes('type="hidden"')) {
        const inputId = hasId[1];
        const labelPattern = new RegExp(`<label[^>]*for=["']${inputId}["'][^>]*>`, 'i');
        
        if (!labelPattern.test(content) && !inputTag.includes('aria-label=') && !inputTag.includes('aria-labelledby=')) {
          issues.push({
            type: 'screen-reader',
            severity: 'error',
            category: 'Form Accessibility',
            message: 'Form input missing label for screen readers',
            file: filePath,
            line: this.findLineNumber(content, inputTag),
            wcagLevel: 'A',
            wcagCriterion: '1.3.1',
            suggestion: 'Add <label for="' + inputId + '"> or aria-label attribute',
            screenReaderImpact: 'high'
          });
        }
      }
    }

    // Check for fieldsets in complex forms
    const formPattern = /<form[^>]*>/gi;
    const fieldsetPattern = /<fieldset[^>]*>/gi;
    const formCount = (content.match(formPattern) || []).length;
    const fieldsetCount = (content.match(fieldsetPattern) || []).length;
    
    if (formCount > 0 && fieldsetCount === 0) {
      const radioPattern = /<input[^>]*type=["']?radio["']?[^>]*>/gi;
      const checkboxPattern = /<input[^>]*type=["']?checkbox["']?[^>]*>/gi;
      
      if (radioPattern.test(content) || checkboxPattern.test(content)) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Form Accessibility',
          message: 'Related form controls should be grouped with fieldset/legend',
          file: filePath,
          line: this.findLineNumber(content, content.match(formPattern)[0]),
          wcagLevel: 'AA',
          wcagCriterion: '1.3.1',
          suggestion: 'Group related radio buttons or checkboxes with <fieldset><legend>',
          screenReaderImpact: 'medium'
        });
      }
    }

    return issues;
  }

  checkTableAccessibility(content, filePath) {
    const issues = [];

    const tablePattern = /<table[^>]*>/gi;
    let match;
    while ((match = tablePattern.exec(content)) !== null) {
      const tableStart = match.index;
      const tableEnd = content.indexOf('</table>', tableStart);
      const tableContent = content.substring(tableStart, tableEnd + 8);

      // Check for table headers
      if (!tableContent.includes('<th') && !tableContent.includes('scope=')) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'Table Accessibility',
          message: 'Data table missing headers for screen readers',
          file: filePath,
          line: this.findLineNumber(content, match[0]),
          wcagLevel: 'A',
          wcagCriterion: '1.3.1',
          suggestion: 'Add <th> elements or scope attributes to identify headers',
          screenReaderImpact: 'high'
        });
      }

      // Check for table caption
      if (!tableContent.includes('<caption>')) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Table Accessibility',
          message: 'Table missing caption for screen reader context',
          file: filePath,
          line: this.findLineNumber(content, match[0]),
          wcagLevel: 'AA',
          wcagCriterion: '1.3.1',
          suggestion: 'Add <caption> to describe table purpose',
          screenReaderImpact: 'medium'
        });
      }
    }

    return issues;
  }

  checkListStructure(content, filePath) {
    const issues = [];

    // Check for proper list markup
    const listItemPattern = /<li[^>]*>/gi;
    const listPattern = /<(ul|ol)[^>]*>/gi;
    
    const listItems = (content.match(listItemPattern) || []).length;
    const lists = (content.match(listPattern) || []).length;

    if (listItems > 0 && lists === 0) {
      const firstListItem = content.match(listItemPattern);
      issues.push({
        type: 'screen-reader',
        severity: 'error',
        category: 'List Structure',
        message: 'List items found without proper list container',
        file: filePath,
        line: firstListItem ? this.findLineNumber(content, firstListItem[0]) : 1,
        wcagLevel: 'A',
        wcagCriterion: '1.3.1',
        suggestion: 'Wrap <li> elements in <ul> or <ol> for proper screen reader navigation',
        screenReaderImpact: 'high'
      });
    }

    return issues;
  }

  checkLinkAccessibility(content, filePath) {
    const issues = [];

    const linkPattern = /<a[^>]*href[^>]*>([^<]*)<\/a>/gi;
    let match;
    while ((match = linkPattern.exec(content)) !== null) {
      const linkText = match[1].trim();
      const linkTag = match[0];

      // Check for meaningful link text
      const vagueLinkText = ['click here', 'read more', 'more', 'here', 'link', 'this'];
      if (vagueLinkText.includes(linkText.toLowerCase())) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Link Accessibility',
          message: 'Link text not descriptive for screen readers',
          file: filePath,
          line: this.findLineNumber(content, linkTag),
          wcagLevel: 'AA',
          wcagCriterion: '2.4.4',
          suggestion: 'Use descriptive link text that makes sense out of context',
          screenReaderImpact: 'medium'
        });
      }

      // Check for empty links
      if (!linkText && !linkTag.includes('aria-label=') && !linkTag.includes('title=')) {
        issues.push({
          type: 'screen-reader',
          severity: 'error',
          category: 'Link Accessibility',
          message: 'Empty link not accessible to screen readers',
          file: filePath,
          line: this.findLineNumber(content, linkTag),
          wcagLevel: 'A',
          wcagCriterion: '2.4.4',
          suggestion: 'Add descriptive text, aria-label, or title attribute',
          screenReaderImpact: 'high'
        });
      }

      // Check for external links
      if (linkTag.includes('target="_blank"') && !linkTag.includes('aria-label=')) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Link Accessibility',
          message: 'External link should indicate it opens in new window',
          file: filePath,
          line: this.findLineNumber(content, linkTag),
          wcagLevel: 'AAA',
          wcagCriterion: '3.2.5',
          suggestion: 'Add aria-label indicating link opens in new window/tab',
          screenReaderImpact: 'low'
        });
      }
    }

    return issues;
  }

  checkColorContrast(content, filePath) {
    const issues = [];

    // Basic color contrast warnings (would need more sophisticated analysis for actual ratios)
    const colorPattern = /color:\s*#([0-9a-f]{3,6})/gi;
    const backgroundPattern = /background(-color)?:\s*#([0-9a-f]{3,6})/gi;

    if (colorPattern.test(content) || backgroundPattern.test(content)) {
      issues.push({
        type: 'screen-reader',
        severity: 'info',
        category: 'Color Contrast',
        message: 'Manual color contrast verification needed',
        file: filePath,
        line: 1,
        wcagLevel: 'AA',
        wcagCriterion: '1.4.3',
        suggestion: 'Verify color contrast ratio meets WCAG AA standards (4.5:1 for normal text, 3:1 for large text)',
        screenReaderImpact: 'low'
      });
    }

    return issues;
  }

  checkKeyboardNavigation(content, filePath) {
    const issues = [];

    // Check for keyboard event handlers
    const mouseOnlyEvents = ['onmouseover', 'onmouseout', 'onmouseenter', 'onmouseleave'];
    const keyboardEvents = ['onkeydown', 'onkeyup', 'onkeypress', 'onfocus', 'onblur'];

    mouseOnlyEvents.forEach(event => {
      const eventPattern = new RegExp(event + '=', 'gi');
      if (eventPattern.test(content)) {
        const hasKeyboardEquivalent = keyboardEvents.some(kbEvent => 
          content.includes(kbEvent + '=')
        );

        if (!hasKeyboardEquivalent) {
          const eventMatch = content.match(eventPattern);
          issues.push({
            type: 'screen-reader',
            severity: 'warning',
            category: 'Keyboard Navigation',
            message: `Mouse-only event (${event}) without keyboard equivalent`,
            file: filePath,
            line: eventMatch ? this.findLineNumber(content, eventMatch[0]) : 1,
            wcagLevel: 'A',
            wcagCriterion: '2.1.1',
            suggestion: 'Add keyboard event handlers (onkeydown, onfocus, etc.) for keyboard accessibility',
            screenReaderImpact: 'medium'
          });
        }
      }
    });

    return issues;
  }

  checkJavaScriptAccessibility(content, filePath) {
    const issues = [];

    // Check for dynamic content updates
    if (content.includes('innerHTML') || content.includes('appendChild')) {
      if (!content.includes('aria-live') && !content.includes('setAttribute')) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Dynamic Content',
          message: 'Dynamic content changes may not be announced to screen readers',
          file: filePath,
          line: this.findLineNumber(content, 'innerHTML'),
          wcagLevel: 'AA',
          wcagCriterion: '4.1.3',
          suggestion: 'Use aria-live regions or programmatically manage focus for dynamic content',
          screenReaderImpact: 'medium'
        });
      }
    }

    // Check for focus management in SPAs
    if (content.includes('pushState') || content.includes('replaceState')) {
      if (!content.includes('focus()')) {
        issues.push({
          type: 'screen-reader',
          severity: 'warning',
          category: 'Focus Management',
          message: 'Route changes should manage focus for screen readers',
          file: filePath,
          line: this.findLineNumber(content, 'pushState'),
          wcagLevel: 'AA',
          wcagCriterion: '2.4.3',
          suggestion: 'Move focus to main content or page heading after route changes',
          screenReaderImpact: 'medium'
        });
      }
    }

    return issues;
  }

  checkCSSAccessibility(content, filePath) {
    const issues = [];

    // Check for hidden content that should be screen reader accessible
    if (content.includes('display: none') || content.includes('visibility: hidden')) {
      issues.push({
        type: 'screen-reader',
        severity: 'info',
        category: 'Hidden Content',
        message: 'Hidden content not accessible to screen readers',
        file: filePath,
        line: this.findLineNumber(content, 'display: none'),
        wcagLevel: 'A',
        wcagCriterion: '1.3.2',
        suggestion: 'Use .sr-only class or clip method to hide visually but keep accessible to screen readers if needed',
        screenReaderImpact: 'variable'
      });
    }

    // Check for proper focus indicators
    if (!content.includes(':focus') && content.includes('outline: none')) {
      issues.push({
        type: 'screen-reader',
        severity: 'error',
        category: 'Focus Indicators',
        message: 'Focus indicators removed without replacement',
        file: filePath,
        line: this.findLineNumber(content, 'outline: none'),
        wcagLevel: 'AA',
        wcagCriterion: '2.4.7',
        suggestion: 'Provide custom focus indicators when removing default outline',
        screenReaderImpact: 'high'
      });
    }

    return issues;
  }

  async analyzeCrossFileAccessibility(files) {
    const issues = [];
    
    // Check for consistent heading structure across files
    // Check for skip links implementation
    // Check for ARIA landmark consistency
    
    return issues;
  }

  prioritizeIssues(issues) {
    const priorityOrder = { 'error': 3, 'warning': 2, 'info': 1 };
    const impactOrder = { 'high': 3, 'medium': 2, 'low': 1, 'variable': 1 };
    
    return issues.sort((a, b) => {
      const aPriority = priorityOrder[a.severity] || 0;
      const bPriority = priorityOrder[b.severity] || 0;
      const aImpact = impactOrder[a.screenReaderImpact] || 0;
      const bImpact = impactOrder[b.screenReaderImpact] || 0;
      
      return (bPriority + bImpact) - (aPriority + aImpact);
    });
  }

  generateAriaLabelFix(element, elementType) {
    if (elementType.includes('button')) {
      return element.replace('>', ' aria-label="Button description">');
    }
    if (elementType.includes('link')) {
      return element.replace('>', ' aria-label="Link description">');
    }
    return element.replace('>', ' aria-label="Element description">');
  }

  generateFocusFix(element) {
    return element.replace('>', ' tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \')this.click()">');
  }

  generateAltTextFix(imgTag) {
    return imgTag.replace('>', ' alt="Description of image">');
  }

  findLineNumber(content, searchString) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(searchString)) {
        return i + 1;
      }
    }
    return -1;
  }

  async fixIssues(issues) {
    const fixableIssues = issues.filter(issue => issue.fix);
    
    for (const issue of fixableIssues) {
      try {
        const content = await fs.readFile(issue.file, 'utf-8');
        const fixedContent = this.applyFix(content, issue);
        await fs.writeFile(issue.file, fixedContent);
      } catch (error) {
        console.error(`Error fixing issue in ${issue.file}:`, error);
      }
    }
    
    return fixableIssues.length;
  }

  applyFix(content, issue) {
    if (issue.fix) {
      // Apply the specific fix provided
      return content.replace(issue.fix.original || '', issue.fix);
    }
    
    // Fallback to legacy fix methods
    let fixedContent = content;

    switch (issue.type) {
      case 'screen-reader':
        if (issue.message.includes('missing alt text')) {
          fixedContent = this.addAltText(fixedContent, issue);
        } else if (issue.message.includes('missing aria-label')) {
          fixedContent = this.addAriaLabel(fixedContent, issue);
        } else if (issue.message.includes('missing ARIA role')) {
          fixedContent = this.addAriaRole(fixedContent, issue);
        }
        break;
    }

    return fixedContent;
  }

  addAltText(content, issue) {
    return content.replace(/<img([^>]*)>/g, (match, attributes) => {
      if (!attributes.includes('alt=')) {
        return `<img${attributes} alt="Description of image">`;
      }
      return match;
    });
  }

  addAriaLabel(content, issue) {
    return content.replace(/<button([^>]*)>/g, (match, attributes) => {
      if (!attributes.includes('aria-label=')) {
        return `<button${attributes} aria-label="Button description">`;
      }
      return match;
    });
  }

  addAriaRole(content, issue) {
    return content.replace(/onclick=([^>]*)/g, (match) => {
      return `${match} role="button"`;
    });
  }

  // New comprehensive screen reader audit method
  async screenReaderAudit(blockPath, wcagLevel = 'AA') {
    try {
      const issues = await this.analyzeBlock(blockPath);
      const screenReaderIssues = issues.filter(issue => 
        issue.type === 'screen-reader' && 
        this.meetsWCAGLevel(issue.wcagLevel, wcagLevel)
      );

      const auditResult = {
        blockPath,
        wcagLevel,
        timestamp: new Date().toISOString(),
        summary: {
          totalIssues: screenReaderIssues.length,
          criticalIssues: screenReaderIssues.filter(i => i.severity === 'error').length,
          warningIssues: screenReaderIssues.filter(i => i.severity === 'warning').length,
          infoIssues: screenReaderIssues.filter(i => i.severity === 'info').length,
          highImpactIssues: screenReaderIssues.filter(i => i.screenReaderImpact === 'high').length,
        },
        categorizedIssues: this.categorizeIssues(screenReaderIssues),
        screenReaderCompatibility: this.assessScreenReaderCompatibility(screenReaderIssues),
        recommendations: this.generateScreenReaderRecommendations(screenReaderIssues),
        wcagCompliance: this.assessWCAGCompliance(screenReaderIssues, wcagLevel)
      };

      return auditResult;
    } catch (error) {
      throw new Error(`Screen reader audit failed: ${error.message}`);
    }
  }

  async generateAccessibilityReport(blockName, format = 'json') {
    try {
      const blockPath = path.join(this.blocksPath, blockName);
      const auditResult = await this.screenReaderAudit(blockPath);

      switch (format) {
        case 'markdown':
          return this.generateMarkdownReport(auditResult);
        case 'html':
          return this.generateHTMLReport(auditResult);
        default:
          return JSON.stringify(auditResult, null, 2);
      }
    } catch (error) {
      throw new Error(`Report generation failed: ${error.message}`);
    }
  }

  async validateARIAImplementation(blockName) {
    try {
      const blockPath = path.join(this.blocksPath, blockName);
      const files = await this.getBlockFiles(blockPath);
      const ariaValidation = {
        blockName,
        timestamp: new Date().toISOString(),
        ariaLabels: [],
        ariaRoles: [],
        ariaProperties: [],
        ariaStates: [],
        issues: [],
        recommendations: []
      };

      for (const file of files) {
        const content = await fs.readFile(file, 'utf-8');
        const fileValidation = this.validateARIAInFile(content, file);
        
        ariaValidation.ariaLabels.push(...fileValidation.labels);
        ariaValidation.ariaRoles.push(...fileValidation.roles);
        ariaValidation.ariaProperties.push(...fileValidation.properties);
        ariaValidation.ariaStates.push(...fileValidation.states);
        ariaValidation.issues.push(...fileValidation.issues);
      }

      ariaValidation.summary = {
        totalLabels: ariaValidation.ariaLabels.length,
        totalRoles: ariaValidation.ariaRoles.length,
        totalProperties: ariaValidation.ariaProperties.length,
        totalStates: ariaValidation.ariaStates.length,
        totalIssues: ariaValidation.issues.length,
        complianceScore: this.calculateARIAComplianceScore(ariaValidation)
      };

      ariaValidation.recommendations = this.generateARIARecommendations(ariaValidation);

      return ariaValidation;
    } catch (error) {
      throw new Error(`ARIA validation failed: ${error.message}`);
    }
  }

  async checkKeyboardNavigation(blockName) {
    try {
      const blockPath = path.join(this.blocksPath, blockName);
      const files = await this.getBlockFiles(blockPath);
      const keyboardCheck = {
        blockName,
        timestamp: new Date().toISOString(),
        focusableElements: [],
        tabOrder: [],
        keyboardHandlers: [],
        issues: [],
        recommendations: []
      };

      for (const file of files) {
        const content = await fs.readFile(file, 'utf-8');
        const fileKeyboardCheck = this.analyzeKeyboardNavigationInFile(content, file);
        
        keyboardCheck.focusableElements.push(...fileKeyboardCheck.focusableElements);
        keyboardCheck.tabOrder.push(...fileKeyboardCheck.tabOrder);
        keyboardCheck.keyboardHandlers.push(...fileKeyboardCheck.keyboardHandlers);
        keyboardCheck.issues.push(...fileKeyboardCheck.issues);
      }

      keyboardCheck.summary = {
        totalFocusableElements: keyboardCheck.focusableElements.length,
        elementsWithTabIndex: keyboardCheck.focusableElements.filter(el => el.hasTabIndex).length,
        keyboardHandlers: keyboardCheck.keyboardHandlers.length,
        totalIssues: keyboardCheck.issues.length,
        keyboardAccessibilityScore: this.calculateKeyboardAccessibilityScore(keyboardCheck)
      };

      keyboardCheck.recommendations = this.generateKeyboardRecommendations(keyboardCheck);

      return keyboardCheck;
    } catch (error) {
      throw new Error(`Keyboard navigation check failed: ${error.message}`);
    }
  }

  // Helper methods for the new functionality
  meetsWCAGLevel(issueLevel, targetLevel) {
    const levels = { 'A': 1, 'AA': 2, 'AAA': 3 };
    return levels[issueLevel] <= levels[targetLevel];
  }

  categorizeIssues(issues) {
    const categories = {};
    issues.forEach(issue => {
      if (!categories[issue.category]) {
        categories[issue.category] = [];
      }
      categories[issue.category].push(issue);
    });
    return categories;
  }

  assessScreenReaderCompatibility(issues) {
    const highImpactIssues = issues.filter(i => i.screenReaderImpact === 'high').length;
    const totalIssues = issues.length;
    
    if (totalIssues === 0) return { score: 100, level: 'Excellent' };
    if (highImpactIssues === 0) return { score: 85, level: 'Good' };
    if (highImpactIssues <= 2) return { score: 70, level: 'Fair' };
    return { score: 40, level: 'Poor' };
  }

  generateScreenReaderRecommendations(issues) {
    const recommendations = [];
    const categories = this.categorizeIssues(issues);

    Object.keys(categories).forEach(category => {
      const categoryIssues = categories[category];
      const highPriorityIssues = categoryIssues.filter(i => i.severity === 'error');
      
      if (highPriorityIssues.length > 0) {
        recommendations.push({
          priority: 'high',
          category,
          action: `Fix ${highPriorityIssues.length} critical ${category.toLowerCase()} issues`,
          impact: 'High impact on screen reader users',
          examples: highPriorityIssues.slice(0, 3).map(i => i.suggestion)
        });
      }
    });

    return recommendations;
  }

  assessWCAGCompliance(issues, wcagLevel) {
    const wcagCriteria = {};
    issues.forEach(issue => {
      if (!wcagCriteria[issue.wcagCriterion]) {
        wcagCriteria[issue.wcagCriterion] = [];
      }
      wcagCriteria[issue.wcagCriterion].push(issue);
    });

    const failedCriteria = Object.keys(wcagCriteria).filter(criterion => 
      wcagCriteria[criterion].some(issue => issue.severity === 'error')
    );

    return {
      level: wcagLevel,
      compliant: failedCriteria.length === 0,
      failedCriteria,
      totalCriteria: Object.keys(wcagCriteria).length,
      compliancePercentage: Math.round(((Object.keys(wcagCriteria).length - failedCriteria.length) / Math.max(Object.keys(wcagCriteria).length, 1)) * 100)
    };
  }

  validateARIAInFile(content, filePath) {
    const validation = {
      labels: [],
      roles: [],
      properties: [],
      states: [],
      issues: []
    };

    // Extract ARIA labels
    const labelPattern = /aria-label=["']([^"']+)["']/gi;
    let match;
    while ((match = labelPattern.exec(content)) !== null) {
      validation.labels.push({
        value: match[1],
        line: this.findLineNumber(content, match[0]),
        file: filePath
      });
    }

    // Extract ARIA roles
    const rolePattern = /role=["']([^"']+)["']/gi;
    while ((match = rolePattern.exec(content)) !== null) {
      validation.roles.push({
        value: match[1],
        line: this.findLineNumber(content, match[0]),
        file: filePath,
        valid: this.isValidARIARole(match[1])
      });
    }

    // Extract ARIA properties and states
    const ariaPattern = /aria-([a-z]+(?:-[a-z]+)*)=["']([^"']+)["']/gi;
    while ((match = ariaPattern.exec(content)) !== null) {
      const ariaAttribute = match[1];
      const ariaValue = match[2];
      
      if (this.isARIAState(ariaAttribute)) {
        validation.states.push({
          attribute: ariaAttribute,
          value: ariaValue,
          line: this.findLineNumber(content, match[0]),
          file: filePath
        });
      } else {
        validation.properties.push({
          attribute: ariaAttribute,
          value: ariaValue,
          line: this.findLineNumber(content, match[0]),
          file: filePath
        });
      }
    }

    return validation;
  }

  analyzeKeyboardNavigationInFile(content, filePath) {
    const analysis = {
      focusableElements: [],
      tabOrder: [],
      keyboardHandlers: [],
      issues: []
    };

    // Find focusable elements
    const focusablePattern = /<(button|input|select|textarea|a|area|iframe|object|embed|[^>]*tabindex=["']?[0-9-]+["']?)[^>]*>/gi;
    let match;
    while ((match = focusablePattern.exec(content)) !== null) {
      const element = match[0];
      const tabIndexMatch = /tabindex=["']?([0-9-]+)["']?/i.exec(element);
      
      analysis.focusableElements.push({
        element: match[1],
        line: this.findLineNumber(content, element),
        file: filePath,
        hasTabIndex: !!tabIndexMatch,
        tabIndex: tabIndexMatch ? parseInt(tabIndexMatch[1]) : null
      });
    }

    // Find keyboard event handlers
    const keyboardEventPattern = /on(keydown|keyup|keypress|focus|blur)=["']([^"']+)["']/gi;
    while ((match = keyboardEventPattern.exec(content)) !== null) {
      analysis.keyboardHandlers.push({
        event: match[1],
        handler: match[2],
        line: this.findLineNumber(content, match[0]),
        file: filePath
      });
    }

    return analysis;
  }

  isValidARIARole(role) {
    const validRoles = ['alert', 'alertdialog', 'application', 'article', 'banner', 'button', 'cell', 'checkbox', 'columnheader', 'combobox', 'complementary', 'contentinfo', 'definition', 'dialog', 'directory', 'document', 'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading', 'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main', 'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation', 'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup', 'rowheader', 'scrollbar', 'search', 'searchbox', 'separator', 'slider', 'spinbutton', 'status', 'switch', 'tab', 'table', 'tablist', 'tabpanel', 'term', 'textbox', 'timer', 'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem'];
    return validRoles.includes(role);
  }

  isARIAState(attribute) {
    const ariaStates = ['busy', 'checked', 'disabled', 'expanded', 'grabbed', 'hidden', 'invalid', 'pressed', 'selected'];
    return ariaStates.includes(attribute);
  }

  calculateARIAComplianceScore(validation) {
    const totalElements = validation.ariaLabels.length + validation.ariaRoles.length;
    const issues = validation.issues.length;
    
    if (totalElements === 0) return 0;
    return Math.max(0, Math.round(((totalElements - issues) / totalElements) * 100));
  }

  calculateKeyboardAccessibilityScore(keyboardCheck) {
    const focusableElements = keyboardCheck.focusableElements.length;
    const elementsWithHandlers = keyboardCheck.keyboardHandlers.length;
    const issues = keyboardCheck.issues.length;
    
    if (focusableElements === 0) return 100;
    
    const handlerCoverage = Math.min(elementsWithHandlers / focusableElements, 1);
    const issueDeduction = Math.min(issues * 10, 50);
    
    return Math.max(0, Math.round((handlerCoverage * 100) - issueDeduction));
  }

  generateARIARecommendations(validation) {
    const recommendations = [];
    
    if (validation.issues.length > 0) {
      recommendations.push({
        priority: 'high',
        action: 'Fix ARIA implementation issues',
        description: 'Resolve invalid ARIA attributes and missing labels',
        impact: 'Critical for screen reader functionality'
      });
    }
    
    if (validation.ariaLabels.length === 0) {
      recommendations.push({
        priority: 'medium',
        action: 'Add ARIA labels to interactive elements',
        description: 'Provide descriptive labels for buttons, links, and form controls',
        impact: 'Improves screen reader navigation'
      });
    }
    
    return recommendations;
  }

  generateKeyboardRecommendations(keyboardCheck) {
    const recommendations = [];
    
    if (keyboardCheck.summary.keyboardAccessibilityScore < 70) {
      recommendations.push({
        priority: 'high',
        action: 'Improve keyboard navigation',
        description: 'Add keyboard event handlers and proper tab order',
        impact: 'Essential for keyboard-only users'
      });
    }
    
    if (keyboardCheck.summary.elementsWithTabIndex === 0) {
      recommendations.push({
        priority: 'medium',
        action: 'Implement proper tab order',
        description: 'Add tabindex attributes to control focus order',
        impact: 'Improves navigation efficiency'
      });
    }
    
    return recommendations;
  }

  generateMarkdownReport(auditResult) {
    return `# Screen Reader Accessibility Audit Report

## Block: ${path.basename(auditResult.blockPath)}
**Date:** ${new Date(auditResult.timestamp).toLocaleDateString()}
**WCAG Level:** ${auditResult.wcagLevel}

## Summary
- **Total Issues:** ${auditResult.summary.totalIssues}
- **Critical Issues:** ${auditResult.summary.criticalIssues}
- **Warning Issues:** ${auditResult.summary.warningIssues}
- **High Impact Issues:** ${auditResult.summary.highImpactIssues}

## Screen Reader Compatibility
**Score:** ${auditResult.screenReaderCompatibility.score}/100 (${auditResult.screenReaderCompatibility.level})

## WCAG Compliance
**Compliant:** ${auditResult.wcagCompliance.compliant ? 'Yes' : 'No'}
**Compliance Percentage:** ${auditResult.wcagCompliance.compliancePercentage}%

## Recommendations
${auditResult.recommendations.map(rec => `
### ${rec.category} (${rec.priority} priority)
- **Action:** ${rec.action}
- **Impact:** ${rec.impact}
`).join('')}

## Issues by Category
${Object.keys(auditResult.categorizedIssues).map(category => `
### ${category}
${auditResult.categorizedIssues[category].map(issue => `
- **${issue.severity.toUpperCase()}:** ${issue.message}
  - File: ${issue.file}:${issue.line}
  - WCAG: ${issue.wcagCriterion}
  - Suggestion: ${issue.suggestion}
`).join('')}
`).join('')}
`;
  }

  generateHTMLReport(auditResult) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Screen Reader Accessibility Audit Report</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px; }
        .metric { background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .error { color: #d32f2f; }
        .warning { color: #f57c00; }
        .info { color: #1976d2; }
        .issue { margin-bottom: 15px; padding: 10px; border-left: 4px solid #ccc; }
        .issue.error { border-left-color: #d32f2f; }
        .issue.warning { border-left-color: #f57c00; }
        .issue.info { border-left-color: #1976d2; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Screen Reader Accessibility Audit Report</h1>
        <p><strong>Block:</strong> ${path.basename(auditResult.blockPath)}</p>
        <p><strong>Date:</strong> ${new Date(auditResult.timestamp).toLocaleDateString()}</p>
        <p><strong>WCAG Level:</strong> ${auditResult.wcagLevel}</p>
    </div>

    <div class="summary">
        <div class="metric">
            <h3>Total Issues</h3>
            <div style="font-size: 2em; font-weight: bold;">${auditResult.summary.totalIssues}</div>
        </div>
        <div class="metric">
            <h3>Critical Issues</h3>
            <div style="font-size: 2em; font-weight: bold; color: #d32f2f;">${auditResult.summary.criticalIssues}</div>
        </div>
        <div class="metric">
            <h3>Screen Reader Score</h3>
            <div style="font-size: 2em; font-weight: bold;">${auditResult.screenReaderCompatibility.score}/100</div>
            <div>${auditResult.screenReaderCompatibility.level}</div>
        </div>
        <div class="metric">
            <h3>WCAG Compliance</h3>
            <div style="font-size: 2em; font-weight: bold;">${auditResult.wcagCompliance.compliancePercentage}%</div>
            <div>${auditResult.wcagCompliance.compliant ? 'Compliant' : 'Non-compliant'}</div>
        </div>
    </div>

    <h2>Issues by Category</h2>
    ${Object.keys(auditResult.categorizedIssues).map(category => `
        <h3>${category}</h3>
        ${auditResult.categorizedIssues[category].map(issue => `
            <div class="issue ${issue.severity}">
                <strong>${issue.severity.toUpperCase()}:</strong> ${issue.message}<br>
                <small>File: ${issue.file}:${issue.line} | WCAG: ${issue.wcagCriterion}</small><br>
                <em>Suggestion: ${issue.suggestion}</em>
            </div>
        `).join('')}
    `).join('')}
</body>
</html>`;
  }
}

export default AccessibilityAnalyzer; 

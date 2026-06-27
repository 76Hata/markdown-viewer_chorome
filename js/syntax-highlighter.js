/**
 * Markdown Viewer Chrome Extension - Syntax Highlighter
 *
 * Post-render syntax highlighting for code blocks
 * Lightweight regex-based highlighter without external dependencies
 * Supports: JS, Python, HTML, CSS, Bash, JSON, SQL, TypeScript, YAML, XML, Java, Go, Rust, PHP, Ruby, C, C++
 *
 * @fileoverview Syntax highlighting and code copy button functionality
 */

/**
 * Syntax Highlighter Object
 * Provides post-render syntax highlighting and copy button functionality
 */
const SyntaxHighlighter = (() => {
  /**
   * Language-specific patterns for syntax highlighting
   */
  const languagePatterns = {
    // JavaScript/TypeScript
    'javascript|typescript|js|ts|jsx|tsx': {
      keywords: /\b(async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|false|finally|for|from|function|if|import|in|instanceof|let|new|null|return|super|switch|this|throw|true|try|typeof|var|void|while|with|yield|of|as)\b/g,
      strings: /(["'`])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g,
      functions: /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/g
    },
    // Python
    'python|py': {
      keywords: /\b(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /"""[\s\S]*?"""/g, className: 'comment-block' },
        { pattern: /'''[\s\S]*?'''/g, className: 'comment-block' },
        { pattern: /#.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g,
      functions: /\b(def)\s+([a-zA-Z_][a-zA-Z0-9_]*)/g
    },
    // HTML
    'html|htm|xml': {
      keywords: /<\/?([a-zA-Z][a-zA-Z0-9]*)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /<!--[\s\S]*?-->/g, className: 'comment-block' }
      ],
      numbers: /\b\d+(?:\.\d+)?\b/g
    },
    // CSS
    'css': {
      keywords: /\b(absolute|auto|baseline|block|bold|border|bottom|center|circle|contain|content|cover|currentColor|dashed|display|dotted|end|flex|fixed|float|inherit|initial|inline|left|middle|monospace|none|normal|opacity|pointer|position|relative|repeat|right|sans-serif|serif|solid|space|start|static|sticky|stretch|text|thick|thin|top|transparent|unset|visible|white-space)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' }
      ],
      numbers: /\b\d+(?:\.\d+)?(?:px|em|rem|vh|vw|%|ch|ex|mm|cm|in|pt|pc)?\b/g,
      functions: /[\w-]+(?=\s*\()/g
    },
    // Bash/Shell
    'bash|shell|sh|zsh': {
      keywords: /\b(alias|bg|bind|builtin|caller|cd|command|declare|disown|echo|enable|export|fg|hash|help|history|jobs|kill|let|local|logout|mapfile|printf|pushd|popd|read|readonly|set|shift|shopt|source|test|times|trap|type|typeset|ulimit|umask|unalias|unset|wait)\b/g,
      strings: /(["'`])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /#.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b\d+(?:\.\d+)?\b/g
    },
    // JSON
    'json': {
      keywords: /\b(true|false|null)\b/g,
      strings: /"((?:\\.|(?!").)*?)"/g,
      comments: [],
      numbers: /\b-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g
    },
    // SQL
    'sql': {
      keywords: /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|CROSS|ON|GROUP|BY|ORDER|HAVING|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DROP|ALTER|ADD|PRIMARY|KEY|FOREIGN|REFERENCES|INDEX|VIEW|DATABASE|SCHEMA|CONSTRAINT|CHECK|DEFAULT|UNIQUE|NOT|NULL|AND|OR|IN|EXISTS|BETWEEN|LIKE|DISTINCT|AS|WITH|CASE|WHEN|THEN|ELSE|END|UNION|INTERSECT|EXCEPT|LIMIT|OFFSET)\b/gi,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /--.*$/gm, className: 'comment-line' },
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' }
      ],
      numbers: /\b\d+(?:\.\d+)?\b/g
    },
    // YAML
    'yaml|yml': {
      keywords: /\b(true|false|yes|no|on|off|null)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /#.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b-?\d+(?:\.\d+)?\b/g
    },
    // Java
    'java': {
      keywords: /\b(abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|false|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|null|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|true|try|void|volatile|while)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|\d+[lL]?|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[fF]?)\b/g
    },
    // Go
    'go|golang': {
      keywords: /\b(append|bool|byte|cap|case|chan|close|complex|complex64|complex128|const|continue|copy|default|defer|delete|else|error|false|float32|float64|for|func|go|goto|if|import|int|int8|int16|int32|int64|interface|iota|len|make|map|new|nil|package|panic|print|println|range|recover|return|rune|select|string|struct|switch|true|type|uint|uint8|uint16|uint32|uint64|uintptr|var|fallthrough)\b/g,
      strings: /(["'`])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[iI]?)\b/g
    },
    // Rust
    'rust|rs': {
      keywords: /\b(as|async|await|break|const|continue|crate|dyn|else|enum|extern|false|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|true|try|type|unsafe|use|where|while|abstract|become|box|do|final|macro|override|priv|typeof|unsized|virtual|yield)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[if]?)\b/g
    },
    // PHP
    'php': {
      keywords: /\b(abstract|and|array|as|break|callable|case|catch|class|clone|const|continue|declare|default|die|do|echo|else|elseif|empty|enddeclare|endfor|endforeach|endif|endswitch|endwhile|eval|exit|extends|final|finally|fn|for|foreach|function|global|goto|if|implements|include|include_once|instanceof|insteadof|interface|isset|list|match|namespace|new|or|print|private|protected|public|readonly|require|require_once|return|static|switch|throw|trait|try|unset|use|var|while|xor|yield|yield from)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' },
        { pattern: /#.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g
    },
    // Ruby
    'ruby|rb': {
      keywords: /\b(BEGIN|END|__ENCODING__|__FILE__|__LINE__|alias|and|begin|break|case|class|def|defined|do|else|elsif|end|ensure|false|for|if|in|module|next|nil|not|or|redo|rescue|retry|return|self|super|then|true|undef|unless|until|when|while|yield)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /=begin[\s\S]*?=end/gm, className: 'comment-block' },
        { pattern: /#.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[iI]?)\b/g
    },
    // C
    'c': {
      keywords: /\b(auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|restrict|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|volatile|while|_Bool|_Complex|_Imaginary)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+[uUlL]*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[fF]?)\b/g
    },
    // C++
    'cpp|c++': {
      keywords: /\b(alignas|alignof|and|and_eq|asm|auto|bitand|bitor|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|compl|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|not_eq|nullptr|operator|or|or_eq|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor|xor_eq)\b/g,
      strings: /(["'])((?:\\.|(?!\1).)*?)\1/g,
      comments: [
        { pattern: /\/\*[\s\S]*?\*\//g, className: 'comment-block' },
        { pattern: /\/\/.*$/gm, className: 'comment-line' }
      ],
      numbers: /\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+[uUlL]*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[fF]?)\b/g
    }
  };

  /**
   * Map language aliases to primary language pattern key
   */
  const languageMap = {
    'js': 'javascript|typescript|js|ts|jsx|tsx',
    'javascript': 'javascript|typescript|js|ts|jsx|tsx',
    'ts': 'javascript|typescript|js|ts|jsx|tsx',
    'typescript': 'javascript|typescript|js|ts|jsx|tsx',
    'jsx': 'javascript|typescript|js|ts|jsx|tsx',
    'tsx': 'javascript|typescript|js|ts|jsx|tsx',
    'py': 'python|py',
    'python': 'python|py',
    'html': 'html|htm|xml',
    'htm': 'html|htm|xml',
    'xml': 'html|htm|xml',
    'css': 'css',
    'bash': 'bash|shell|sh|zsh',
    'shell': 'bash|shell|sh|zsh',
    'sh': 'bash|shell|sh|zsh',
    'zsh': 'bash|shell|sh|zsh',
    'json': 'json',
    'sql': 'sql',
    'yaml': 'yaml|yml',
    'yml': 'yaml|yml',
    'java': 'java',
    'go': 'go|golang',
    'golang': 'go|golang',
    'rust': 'rust|rs',
    'rs': 'rust|rs',
    'php': 'php',
    'ruby': 'ruby|rb',
    'rb': 'ruby|rb',
    'c': 'c',
    'cpp': 'cpp|c++',
    'c++': 'cpp|c++'
  };

  /**
   * Get patterns for a specific language
   * @param {string} language - The language class name
   * @returns {object|null} The patterns object or null if language not supported
   */
  function getPatternsForLanguage(language) {
    if (!language) return null;

    const normalizedLanguage = language.toLowerCase();
    const patternKey = languageMap[normalizedLanguage];

    return patternKey && languagePatterns[patternKey] ? languagePatterns[patternKey] : null;
  }

  /**
   * Escape HTML special characters to preserve them
   * @param {string} text - The text to escape
   * @returns {string} Escaped text
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Parse and preserve text segments that should not be highlighted
   * Removes strings and comments temporarily, highlights the rest, then restores them
   * @param {string} text - The code text
   * @param {object} patterns - Language patterns
   * @returns {string} HTML with syntax highlighting applied
   */
  function highlightCode(text, patterns) {
    if (!patterns) return escapeHtml(text);

    let html = escapeHtml(text);
    const placeholders = {};
    let placeholderIndex = 0;

    // First, extract comments and strings to preserve them
    if (patterns.comments && Array.isArray(patterns.comments)) {
      patterns.comments.forEach(commentPattern => {
        html = html.replace(commentPattern.pattern, match => {
          const placeholder = `__COMMENT_${placeholderIndex}__`;
          placeholders[placeholder] = escapeHtml(match);
          placeholderIndex++;
          return placeholder;
        });
      });
    }

    if (patterns.strings) {
      // For strings, we need to be careful with escaped quotes
      const stringMatches = text.match(patterns.strings);
      if (stringMatches) {
        stringMatches.forEach(match => {
          const placeholder = `__STRING_${placeholderIndex}__`;
          placeholders[placeholder] = escapeHtml(match);
          placeholderIndex++;
          html = html.replace(escapeHtml(match), placeholder);
        });
      }
    }

    // Now apply syntax highlighting to the remaining text
    if (patterns.keywords) {
      html = html.replace(patterns.keywords, match => {
        // Don't highlight if it's part of a placeholder
        if (match.startsWith('__')) return match;
        return `<span class="keyword">${match}</span>`;
      });
    }

    if (patterns.numbers) {
      html = html.replace(patterns.numbers, match => {
        if (match.startsWith('__')) return match;
        return `<span class="number">${match}</span>`;
      });
    }

    if (patterns.functions) {
      html = html.replace(patterns.functions, match => {
        if (match.startsWith('__')) return match;
        return `<span class="function">${match}</span>`;
      });
    }

    // Restore strings and comments with proper highlighting
    Object.keys(placeholders).forEach(placeholder => {
      const content = placeholders[placeholder];
      let highlighted = content;

      if (placeholder.startsWith('__COMMENT_')) {
        highlighted = `<span class="comment">${content}</span>`;
      } else if (placeholder.startsWith('__STRING_')) {
        highlighted = `<span class="string">${content}</span>`;
      }

      html = html.split(placeholder).join(highlighted);
    });

    return html;
  }

  /**
   * Highlight all code blocks with language-specific patterns
   * @returns {void}
   */
  function highlightAll() {
    const codeBlocks = document.querySelectorAll('pre > code[class^="language-"]');

    codeBlocks.forEach(codeBlock => {
      const languageClass = Array.from(codeBlock.classList).find(cls => cls.startsWith('language-'));
      if (!languageClass) return;

      const language = languageClass.replace('language-', '');
      const patterns = getPatternsForLanguage(language);

      if (patterns) {
        const originalCode = codeBlock.textContent;
        codeBlock.innerHTML = highlightCode(originalCode, patterns);
      }
    });
  }

  /**
   * Add copy buttons to all code blocks
   * @returns {void}
   */
  function addCopyButtons() {
    const preElements = document.querySelectorAll('pre');

    preElements.forEach(preElement => {
      // Don't add button if already exists
      if (preElement.querySelector('.copy-button-container')) return;

      const codeElement = preElement.querySelector('code');
      if (!codeElement) return;

      // Create button container
      const buttonContainer = document.createElement('div');
      buttonContainer.className = 'copy-button-container';

      const button = document.createElement('button');
      button.className = 'copy-button';
      button.setAttribute('type', 'button');
      button.setAttribute('aria-label', 'Copy code to clipboard');
      button.textContent = '📋 Copy';

      buttonContainer.appendChild(button);
      preElement.insertBefore(buttonContainer, codeElement);

      // Add click handler
      button.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        // Get the original text content (without HTML tags)
        const textToCopy = codeElement.textContent;

        // Use modern clipboard API if available
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textToCopy)
            .then(() => {
              showCopyFeedback(button);
            })
            .catch(err => {
              console.error('Clipboard API failed:', err);
              fallbackCopy(textToCopy, button);
            });
        } else {
          // Fallback for older browsers
          fallbackCopy(textToCopy, button);
        }
      });
    });
  }

  /**
   * Show visual feedback for successful copy
   * @param {HTMLElement} button - The copy button element
   * @returns {void}
   */
  function showCopyFeedback(button) {
    const originalText = button.textContent;
    button.textContent = '✅ Copied!';
    button.classList.add('copied');

    setTimeout(() => {
      button.textContent = originalText;
      button.classList.remove('copied');
    }, 2000);
  }

  /**
   * Fallback copy method for older browsers
   * @param {string} text - Text to copy
   * @param {HTMLElement} button - The copy button element
   * @returns {void}
   */
  function fallbackCopy(text, button) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);

    try {
      textArea.select();
      document.execCommand('copy');
      showCopyFeedback(button);
    } catch (err) {
      console.error('Fallback copy failed:', err);
    } finally {
      document.body.removeChild(textArea);
    }
  }

  /**
   * Public API
   */
  return {
    highlightAll,
    addCopyButtons
  };
})();

// Assign to window for global access
window.SyntaxHighlighter = SyntaxHighlighter;

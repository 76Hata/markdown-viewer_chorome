/**
 * @fileoverview Heading Anchor Links Feature for Markdown Viewer
 *
 * Adds clickable anchor link icons to headings that allow users to:
 * - Copy the anchor URL to clipboard
 * - Navigate directly to specific sections
 *
 * @author 76Hata
 * @version 1.0.0
 */

class HeadingAnchors {
  constructor() {
    this.headings = [];
    this.init();
  }

  /**
   * Initialize heading anchors
   */
  init() {
    try {
      const contentContainer = document.getElementById('markdown-content');
      if (!contentContainer) {
        console.warn('HeadingAnchors: markdown-content container not found');
        return;
      }

      // Get all headings (h1-h6)
      this.headings = Array.from(
        contentContainer.querySelectorAll('h1, h2, h3, h4, h5, h6')
      );

      if (this.headings.length === 0) {
        console.log('HeadingAnchors: No headings found in markdown content');
        return;
      }

      console.log(
        `HeadingAnchors: Initialized with ${this.headings.length} headings`
      );

      // Process each heading
      this.headings.forEach((heading, index) => {
        this.enhanceHeading(heading, index);
      });
    } catch (error) {
      console.error('HeadingAnchors initialization error:', error);
    }
  }

  /**
   * Enhance a single heading with anchor link functionality
   * @param {HTMLElement} heading - The heading element
   * @param {number} index - Index of the heading
   */
  enhanceHeading(heading, index) {
    // Generate or use existing ID
    if (!heading.id) {
      // Create ID from heading text
      const text = heading.textContent
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/-+/g, '-') // Replace multiple hyphens with single
        .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens

      heading.id = text || `heading-${index}`;
    }

    // Create anchor link wrapper
    const anchorWrapper = document.createElement('span');
    anchorWrapper.className = 'heading-anchor-wrapper';

    // Create anchor link button
    const anchorLink = document.createElement('a');
    anchorLink.href = `#${heading.id}`;
    anchorLink.className = 'heading-anchor-link';
    anchorLink.innerHTML = '#';
    anchorLink.setAttribute('aria-label', 'Copy anchor link');
    anchorLink.title = 'Copy anchor link';

    // Add click event to copy to clipboard
    anchorLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.copyAnchorToClipboard(heading.id);
    });

    // Add to wrapper
    anchorWrapper.appendChild(anchorLink);

    // Insert wrapper after heading
    heading.appendChild(anchorWrapper);
  }

  /**
   * Copy anchor link to clipboard and show tooltip
   * @param {string} id - The ID of the heading
   */
  copyAnchorToClipboard(id) {
    const url = `${window.location.href.split('#')[0]}#${id}`;

    // Use modern Clipboard API if available
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        this.showCopyTooltip();
      });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        this.showCopyTooltip();
      } catch (err) {
        console.error('Failed to copy anchor link:', err);
      }
      document.body.removeChild(textArea);
    }
  }

  /**
   * Show a "Copied!" tooltip
   */
  showCopyTooltip() {
    const tooltip = document.createElement('div');
    tooltip.className = 'heading-anchor-tooltip';
    tooltip.textContent = 'Copied!';
    document.body.appendChild(tooltip);

    // Remove tooltip after 2 seconds
    setTimeout(() => {
      tooltip.remove();
    }, 2000);
  }
}

// Expose class to window
window.HeadingAnchors = HeadingAnchors;

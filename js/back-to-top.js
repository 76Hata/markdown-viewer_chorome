/**
 * @fileoverview Back to Top Button Feature for Markdown Viewer
 *
 * Provides a floating button that appears when the user scrolls down,
 * allowing quick navigation back to the top of the document.
 *
 * @author 76Hata
 * @version 1.0.0
 */

class BackToTop {
  constructor() {
    this.button = null;
    this.scrollThreshold = 300; // Show button after scrolling 300px
    this.isAnimating = false;
    this.init();
  }

  /**
   * Initialize the back-to-top button
   */
  init() {
    try {
      // Create the button element
      this.button = document.createElement('button');
      this.button.className = 'back-to-top-btn';
      this.button.innerHTML = '&#8593;'; // Up arrow symbol
      this.button.setAttribute('aria-label', 'Back to top');
      this.button.setAttribute('title', 'Back to top');

      // Add to body
      document.body.appendChild(this.button);

      // Add click event listener
      this.button.addEventListener('click', () => this.scrollToTop());

      // Add scroll event listener
      window.addEventListener('scroll', () => this.handleScroll());

      console.log('BackToTop: Initialized successfully');
    } catch (error) {
      console.error('BackToTop initialization error:', error);
    }
  }

  /**
   * Handle scroll events to show/hide button
   */
  handleScroll() {
    if (!this.button) return;

    const scrollTop =
      window.pageYOffset || document.documentElement.scrollTop;

    if (scrollTop > this.scrollThreshold) {
      this.button.classList.add('visible');
    } else {
      this.button.classList.remove('visible');
    }
  }

  /**
   * Smooth scroll to the top of the page
   */
  scrollToTop() {
    if (this.isAnimating) return;

    this.isAnimating = true;

    // Use smooth scrolling if available
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });

    // Reset animation flag after scroll completes
    setTimeout(() => {
      this.isAnimating = false;
    }, 1000);
  }
}

// Expose class to window
window.BackToTop = BackToTop;

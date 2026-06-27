/**
 * @fileoverview Image Lightbox Feature for Markdown Viewer
 *
 * Provides a fullscreen lightbox overlay for viewing images with navigation controls.
 * Triggered when users click on images in the markdown content.
 *
 * @author 76Hata
 * @version 1.0.0
 */

class ImageLightbox {
  constructor() {
    this.currentImageIndex = 0;
    this.images = [];
    this.init();
  }

  /**
   * Initialize the lightbox by attaching click listeners to images
   */
  init() {
    try {
      const contentContainer = document.getElementById('markdown-content');
      if (!contentContainer) {
        console.warn('ImageLightbox: markdown-content container not found');
        return;
      }

      // Get all images that are not inside mermaid diagrams
      this.images = Array.from(
        contentContainer.querySelectorAll('img:not(.mermaid img)')
      );

      if (this.images.length === 0) {
        console.log('ImageLightbox: No images found in markdown content');
        return;
      }

      console.log(`ImageLightbox: Initialized with ${this.images.length} images`);

      // Attach click listeners to each image
      this.images.forEach((img, index) => {
        img.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.showLightbox(index);
        });
      });
    } catch (error) {
      console.error('ImageLightbox initialization error:', error);
    }
  }

  /**
   * Show the lightbox overlay with the specified image
   * @param {number} index - Index of the image to display
   */
  showLightbox(index) {
    this.currentImageIndex = index;

    // Remove existing lightbox if present
    const existing = document.querySelector('.lightbox-overlay');
    if (existing) {
      existing.remove();
    }

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';

    // Create lightbox container
    const lightbox = document.createElement('div');
    lightbox.className = 'lightbox-container';

    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'lightbox-close-btn';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Close lightbox');
    closeBtn.addEventListener('click', () => this.closeLightbox());

    // Create image container
    const imgContainer = document.createElement('div');
    imgContainer.className = 'lightbox-image-wrapper';

    const img = document.createElement('img');
    img.src = this.images[this.currentImageIndex].src;
    img.alt = this.images[this.currentImageIndex].alt || 'Image';
    img.className = 'lightbox-image';

    imgContainer.appendChild(img);

    // Create navigation controls if multiple images
    let navHtml = '';
    if (this.images.length > 1) {
      navHtml = `
        <button class="lightbox-nav-btn lightbox-prev-btn" aria-label="Previous image">
          &#10094;
        </button>
        <button class="lightbox-nav-btn lightbox-next-btn" aria-label="Next image">
          &#10095;
        </button>
        <div class="lightbox-counter">${this.currentImageIndex + 1} / ${this.images.length}</div>
      `;
    }

    lightbox.appendChild(closeBtn);
    lightbox.appendChild(imgContainer);
    lightbox.innerHTML += navHtml;

    overlay.appendChild(lightbox);
    document.body.appendChild(overlay);

    // Add event listeners
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.closeLightbox();
      }
    });

    // Add keyboard shortcuts
    document.addEventListener('keydown', this.handleKeyPress.bind(this));

    // Add navigation event listeners if multiple images
    if (this.images.length > 1) {
      const prevBtn = lightbox.querySelector('.lightbox-prev-btn');
      const nextBtn = lightbox.querySelector('.lightbox-next-btn');

      if (prevBtn) {
        prevBtn.addEventListener('click', () => this.showPrevious());
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', () => this.showNext());
      }
    }
  }

  /**
   * Show the previous image
   */
  showPrevious() {
    this.currentImageIndex =
      (this.currentImageIndex - 1 + this.images.length) % this.images.length;
    this.updateLightboxImage();
  }

  /**
   * Show the next image
   */
  showNext() {
    this.currentImageIndex = (this.currentImageIndex + 1) % this.images.length;
    this.updateLightboxImage();
  }

  /**
   * Update the image displayed in the lightbox
   */
  updateLightboxImage() {
    const imgElement = document.querySelector('.lightbox-image');
    const counter = document.querySelector('.lightbox-counter');

    if (imgElement) {
      imgElement.src = this.images[this.currentImageIndex].src;
      imgElement.alt = this.images[this.currentImageIndex].alt || 'Image';
    }

    if (counter) {
      counter.textContent = `${this.currentImageIndex + 1} / ${this.images.length}`;
    }
  }

  /**
   * Handle keyboard navigation
   * @param {KeyboardEvent} e - The keyboard event
   */
  handleKeyPress(e) {
    const lightbox = document.querySelector('.lightbox-overlay');
    if (!lightbox) return;

    if (e.key === 'Escape') {
      this.closeLightbox();
    } else if (e.key === 'ArrowLeft' && this.images.length > 1) {
      this.showPrevious();
    } else if (e.key === 'ArrowRight' && this.images.length > 1) {
      this.showNext();
    }
  }

  /**
   * Close the lightbox
   */
  closeLightbox() {
    const overlay = document.querySelector('.lightbox-overlay');
    if (overlay) {
      overlay.remove();
    }
    document.removeEventListener('keydown', this.handleKeyPress.bind(this));
  }
}

// Expose class to window
window.ImageLightbox = ImageLightbox;

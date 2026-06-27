/**
 * @fileoverview Mermaid Lightbox Feature for Markdown Viewer
 *
 * Provides a fullscreen zoomable overlay for viewing Mermaid diagrams.
 * Triggered when users click on .mermaid elements in the markdown content.
 * Supports mouse wheel zoom, click-and-drag pan, and button controls.
 *
 * @author 76Hata
 * @version 1.0.0
 */

class MermaidLightbox {
  constructor() {
    this.scale = 1;
    this.minScale = 0.25;
    this.maxScale = 5;
    this.translateX = 0;
    this.translateY = 0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;
    this.init();
  }

  /**
   * Attach click listeners to all .mermaid elements
   */
  init() {
    try {
      const contentContainer = document.getElementById('markdown-content');
      if (!contentContainer) {
        return;
      }

      const mermaidElements = contentContainer.querySelectorAll('.mermaid');
      if (mermaidElements.length === 0) {
        return;
      }

      mermaidElements.forEach((el) => {
        el.addEventListener('click', (e) => {
          // Do not trigger if user clicked on a link or button inside
          if (e.target.closest('a') || e.target.closest('button')) {
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          this.showLightbox(el);
        });

        // Change cursor to indicate clickability
        el.style.cursor = 'pointer';
      });
    } catch (error) {
      console.error('MermaidLightbox init error:', error);
    }
  }

  /**
   * Show the lightbox overlay with the clicked Mermaid SVG
   * @param {HTMLElement} mermaidEl - The .mermaid element containing the SVG
   */
  showLightbox(mermaidEl) {
    this.resetTransform();

    // Remove existing overlay if present
    const existing = document.querySelector('.mermaid-lightbox-overlay');
    if (existing) {
      existing.remove();
    }

    // Clone the SVG to avoid affecting the original
    const svgEl = mermaidEl.querySelector('svg');
    if (!svgEl) {
      return;
    }

    const svgClone = svgEl.cloneNode(true);
    // Get natural dimensions from viewBox (still needed for reset compatibility)
    const viewBox = svgClone.getAttribute('viewBox');
    let naturalW, naturalH;
    if (viewBox) {
      const parts = viewBox.split(/\s+/);
      naturalW = parseFloat(parts[2]);
      naturalH = parseFloat(parts[3]);
    } else {
      naturalW = svgEl.scrollWidth || 800;
      naturalH = svgEl.scrollHeight || 600;
    }
    svgClone.removeAttribute('width');
    svgClone.removeAttribute('height');
    if (!viewBox) {
      svgClone.setAttribute('viewBox', `0 0 ${naturalW} ${naturalH}`);
    }
    svgClone.style.width = `${naturalW}px`;
    svgClone.style.height = `${naturalH}px`;

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'mermaid-lightbox-overlay';

    const container = document.createElement('div');
    container.className = 'mermaid-lightbox-container';

    const svgWrapper = document.createElement('div');
    svgWrapper.className = 'mermaid-lightbox-svg-wrapper';
    svgWrapper.appendChild(svgClone);

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'mermaid-lightbox-close-btn';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Close diagram viewer');
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeLightbox();
    });

    // Zoom indicator
    const zoomIndicator = document.createElement('div');
    zoomIndicator.className = 'mermaid-lightbox-zoom-indicator';
    zoomIndicator.textContent = '100%';

    // Zoom controls
    const zoomControls = document.createElement('div');
    zoomControls.className = 'mermaid-lightbox-zoom-controls';

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.className = 'mermaid-lightbox-zoom-btn';
    zoomOutBtn.textContent = '−';
    zoomOutBtn.setAttribute('aria-label', 'Zoom out');

    const zoomLabel = document.createElement('span');
    zoomLabel.className = 'mermaid-lightbox-zoom-label';
    zoomLabel.textContent = '100%';

    const zoomInBtn = document.createElement('button');
    zoomInBtn.className = 'mermaid-lightbox-zoom-btn';
    zoomInBtn.textContent = '+';
    zoomInBtn.setAttribute('aria-label', 'Zoom in');

    const resetBtn = document.createElement('button');
    resetBtn.className = 'mermaid-lightbox-zoom-btn';
    resetBtn.textContent = '↺';
    resetBtn.title = 'Reset zoom';
    resetBtn.setAttribute('aria-label', 'Reset zoom');

    zoomControls.appendChild(zoomOutBtn);
    zoomControls.appendChild(zoomLabel);
    zoomControls.appendChild(zoomInBtn);
    zoomControls.appendChild(resetBtn);

    container.appendChild(closeBtn);
    container.appendChild(svgWrapper);
    container.appendChild(zoomControls);
    container.appendChild(zoomIndicator);
    overlay.appendChild(container);
    document.body.appendChild(overlay);

    // Fit diagram to viewport initially
    this.fitToViewport(svgClone, container, naturalW, naturalH, zoomLabel, zoomIndicator);

    // --- Event handlers ---

    // Close on overlay background click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.closeLightbox();
      }
    });

    // Keyboard: Escape to close
    this._keyHandler = (e) => {
      if (e.key === 'Escape') {
        this.closeLightbox();
      }
    };
    document.addEventListener('keydown', this._keyHandler);

    // Mouse wheel zoom
    this._wheelHandler = (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      this.zoomAtPoint(delta, e.clientX, e.clientY, svgWrapper, zoomLabel, zoomIndicator);
    };
    svgWrapper.addEventListener('wheel', this._wheelHandler, { passive: false });

    // Mouse drag to pan
    this._mouseDownHandler = (e) => {
      if (e.button !== 0) {return;}
      this.isDragging = true;
      this.startX = e.clientX - this.translateX;
      this.startY = e.clientY - this.translateY;
      overlay.classList.add('dragging');
    };

    this._mouseMoveHandler = (e) => {
      if (!this.isDragging) {return;}
      this.translateX = e.clientX - this.startX;
      this.translateY = e.clientY - this.startY;
      this.applyTransform(svgWrapper);
    };

    this._mouseUpHandler = () => {
      this.isDragging = false;
      overlay.classList.remove('dragging');
    };

    svgWrapper.addEventListener('mousedown', this._mouseDownHandler);
    document.addEventListener('mousemove', this._mouseMoveHandler);
    document.addEventListener('mouseup', this._mouseUpHandler);

    // Zoom button handlers
    zoomInBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomStep(0.25, svgWrapper, zoomLabel, zoomIndicator);
    });

    zoomOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomStep(-0.25, svgWrapper, zoomLabel, zoomIndicator);
    });

    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetTransform();
      this.fitToViewport(svgClone, container, naturalW, naturalH, zoomLabel, zoomIndicator);
    });

    // Store refs for cleanup
    this._svgWrapper = svgWrapper;
    this._zoomLabel = zoomLabel;
    this._zoomIndicator = zoomIndicator;
    this._container = container;
    this._svgClone = svgClone;
    this._naturalW = naturalW;
    this._naturalH = naturalH;
    this._overlay = overlay;
  }

  fitToViewport(svgEl, container, naturalW, naturalH, zoomLabel, zoomIndicator) {
    const containerRect = container.getBoundingClientRect();
    const padding = 40;
    const availW = containerRect.width - padding;
    const availH = containerRect.height - padding;
    const scaleX = availW / naturalW;
    const scaleY = availH / naturalH;
    this.scale = Math.min(scaleX, scaleY, this.maxScale);
    this.translateX = 0;
    this.translateY = 0;
    this.applyTransform(svgEl);
    this.updateZoomLabel(zoomLabel, zoomIndicator);
  }

  /**
   * Zoom by a step amount, centered on viewport
   */
  zoomStep(delta, svgWrapper, zoomLabel, zoomIndicator) {
    const newScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale + delta));
    if (newScale === this.scale) {return;}
    const ratio = newScale / this.scale;
    this.translateX *= ratio;
    this.translateY *= ratio;
    this.scale = newScale;
    this.applyTransform(svgWrapper);
    this.updateZoomLabel(zoomLabel, zoomIndicator);
  }

  /**
   * Zoom at a specific screen point (for mouse wheel)
   */
  zoomAtPoint(delta, clientX, clientY, svgWrapper, zoomLabel, zoomIndicator) {
    const rect = svgWrapper.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const offsetX = clientX - centerX;
    const offsetY = clientY - centerY;

    const newScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale + delta));
    if (newScale === this.scale) {return;}
    const ratio = newScale / this.scale;

    this.translateX = this.translateX * ratio + offsetX * (1 - ratio);
    this.translateY = this.translateY * ratio + offsetY * (1 - ratio);
    this.scale = newScale;
    this.applyTransform(svgWrapper);
    this.updateZoomLabel(zoomLabel, zoomIndicator);
  }

  /**
   * Apply CSS transform to the SVG wrapper
   */
  applyTransform(svgWrapper) {
    svgWrapper.style.transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale})`;
    svgWrapper.style.transformOrigin = 'center center';
  }

  /**
   * Update zoom percentage label and indicator
   */
  updateZoomLabel(zoomLabel, zoomIndicator) {
    const pct = Math.round(this.scale * 100);
    const text = `${pct}%`;
    zoomLabel.textContent = text;
    if (zoomIndicator) {
      zoomIndicator.textContent = text;
    }
  }

  /**
   * Reset transform state
   */
  resetTransform() {
    this.scale = 1;
    this.translateX = 0;
    this.translateY = 0;
    this.isDragging = false;
  }

  /**
   * Close the lightbox and cleanup
   */
  closeLightbox() {
    const overlay = document.querySelector('.mermaid-lightbox-overlay');
    if (overlay) {
      overlay.remove();
    }

    if (this._keyHandler) {
      document.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }

    if (this._wheelHandler && this._svgWrapper) {
      this._svgWrapper.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = null;
    }

    if (this._mouseDownHandler && this._svgWrapper) {
      this._svgWrapper.removeEventListener('mousedown', this._mouseDownHandler);
      this._mouseDownHandler = null;
    }

    if (this._mouseMoveHandler) {
      document.removeEventListener('mousemove', this._mouseMoveHandler);
      this._mouseMoveHandler = null;
    }

    if (this._mouseUpHandler) {
      document.removeEventListener('mouseup', this._mouseUpHandler);
      this._mouseUpHandler = null;
    }

    this._svgWrapper = null;
    this._overlay = null;
    this.resetTransform();
  }
}

// Expose class to window
window.MermaidLightbox = MermaidLightbox;

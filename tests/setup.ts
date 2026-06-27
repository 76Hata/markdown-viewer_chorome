import './globals';
import fs from 'fs';
import path from 'path';

// Jest setup for DOM testing
import 'jest-environment-jsdom';

const loadScript = (relativePath: string) => {
  const source = fs.readFileSync(
    path.join(__dirname, '..', relativePath),
    'utf8'
  );
  const script = new Function(source);
  script();
};

// Setup DOM environment
beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';

  // Reset all mocks
  jest.clearAllMocks();

  loadScript('js/mermaid-render.js');
});

// Global test utilities
(global as any).createMockElement = (
  tagName: string,
  attributes: Record<string, string> = {}
) => {
  const element = document.createElement(tagName);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
  return element;
};

(global as any).createMarkdownDocument = (content: string) => {
  document.body.innerHTML = `<pre><code>${content}</code></pre>`;
  // Skip location mocking to avoid JSDOM navigation issues
};

export {};

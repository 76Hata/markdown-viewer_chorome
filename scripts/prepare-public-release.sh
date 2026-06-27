#!/usr/bin/env bash
# Prepare a clean public-release tree for markdown-viewer_chorome.
set -euo pipefail

SRC="${1:-/home/76hata/workspaces/markdown-viewer}"
DEST="${2:-/home/76hata/workspaces/markdown-viewer_chorome}"

rm -rf "${DEST}"
mkdir -p "${DEST}"

copy_path() {
  local rel="$1"
  if [[ -e "${SRC}/${rel}" ]]; then
    mkdir -p "${DEST}/$(dirname "${rel}")"
    cp -a "${SRC}/${rel}" "${DEST}/${rel}"
  fi
}

# --- Root: extension core ---
for f in \
  README.md \
  manifest.json \
  background.js \
  content.js \
  popup.html \
  popup.js \
  viewer.html \
  PACKAGING.md \
  package.json \
  package-lock.json \
  jest.config.js \
  jsconfig.json \
  tsconfig.json \
  typedoc.json \
  eslint.config.js \
  .eslintrc.js \
  .prettierrc.js \
  .prettierrc.json \
  .prettierignore \
  .editorconfig \
  .gitattributes \
  .webextignore \
  web-ext-config.js
do
  copy_path "${f}"
done

# --- Directories (full) ---
for d in css icons js lib tests types scripts .github; do
  if [[ -d "${SRC}/${d}" ]]; then
    mkdir -p "${DEST}/${d}"
    rsync -a --exclude='.DS_Store' "${SRC}/${d}/" "${DEST}/${d}/"
  fi
done

# --- Diagram (public architecture docs) ---
if [[ -d "${SRC}/Diagram" ]]; then
  mkdir -p "${DEST}/Diagram"
  rsync -a --exclude='.DS_Store' "${SRC}/Diagram/" "${DEST}/Diagram/"
fi

# --- doc/ (selective) ---
mkdir -p "${DEST}/doc"
for f in README.md export.png file-access-message.png file-access-option.png print.png; do
  copy_path "doc/${f}"
done
for f in USER_GUIDE.md SETUP_GUIDE.md TESTING_GUIDE.md; do
  copy_path "doc/guides/${f}"
done
if [[ -d "${SRC}/doc/type-doc" ]]; then
  mkdir -p "${DEST}/doc/type-doc"
  rsync -a "${SRC}/doc/type-doc/" "${DEST}/doc/type-doc/"
fi
if [[ -d "${SRC}/doc/images" ]]; then
  mkdir -p "${DEST}/doc/images"
  rsync -a "${SRC}/doc/images/" "${DEST}/doc/images/"
fi

# --- Public .gitignore (no AI/IDE paths in repo; block future commits) ---
cat > "${DEST}/.gitignore" <<'EOF'
# Dependencies
node_modules/

# Environment / secrets
.env
.env.*
!.env.example

# AI / agent config (must not be published)
.claude/
.cursor/
.codex/
AGENTS.md
CLAUDE.md

# Build outputs
dist/
build/
out/
release/
chrome-extension.zip
chrome-extension.tar.gz
web-ext-artifacts/

# Logs
*.log
npm-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db
desktop.ini

# Test artifacts
coverage/
test-results/

# Cache
.eslintcache
.cache/

# Internal docs (never publish)
doc/guides/CLAUDE.md
doc/reports/
doc/google-store-check-report_0802.md
doc/API設計書.md
analysis-reports/
archive/
after_doc/
agents/

# Temp / debug
temp_end.js
exclude.txt
*-test.md
*-debug.md
EOF

# Remove any accidental sensitive or excluded files
find "${DEST}" -name '.DS_Store' -delete
rm -rf \
  "${DEST}/doc/guides/CLAUDE.md" \
  "${DEST}/doc/reports" \
  "${DEST}/doc/google-store-check-report_0802.md" \
  "${DEST}/doc/API設計書.md" \
  "${DEST}/agents" \
  "${DEST}/analysis-reports" \
  "${DEST}/archive" \
  "${DEST}/after_doc" \
  "${DEST}/release" \
  "${DEST}/CLAUDE.md" \
  "${DEST}/AGENTS.md" \
  "${DEST}/.claude" \
  "${DEST}/.cursor" \
  "${DEST}/.codex" \
  "${DEST}/chrome-extension.tar.gz" \
  "${DEST}/temp_end.js" \
  "${DEST}/exclude.txt" \
  2>/dev/null || true

# Secret scan (source/tests/docs only; skip vendor lib/)
SCAN_DIRS=(README.md manifest.json background.js content.js popup.html popup.js viewer.html css js tests doc scripts types .github)
for target in "${SCAN_DIRS[@]}"; do
  [[ -e "${DEST}/${target}" ]] || continue
  if rg -i -l '(ghp_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,}|AKIA[0-9A-Z]{16})' "${DEST}/${target}" 2>/dev/null; then
    echo "ERROR: Potential secret found in ${target}" >&2
    exit 1
  fi
done

if rg -l '/home/76hata|claudecode-remote|knowledge-assistant' "${DEST}" \
  --glob '*.md' --glob '*.js' --glob '*.json' --glob '*.html' --glob '*.yml' 2>/dev/null; then
  echo "ERROR: Internal path reference found in release tree" >&2
  exit 1
fi

echo "OK: ${DEST}"
find "${DEST}" -type f | wc -l | xargs echo "files:"

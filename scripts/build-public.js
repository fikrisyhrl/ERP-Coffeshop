const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'public');
const files = ['index.html', 'style.css', 'app.js'];

fs.mkdirSync(outDir, { recursive: true });

for (const file of files) {
  const src = path.join(rootDir, file);
  const dest = path.join(outDir, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing frontend asset: ${src}`);
  }
  fs.copyFileSync(src, dest);
}

console.log(`Built ${files.length} frontend assets into ${outDir}`);

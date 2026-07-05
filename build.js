import fs from 'fs';
import path from 'path';

const distDir = path.resolve('dist');

// Ensure dist directory exists and is clean
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir);

// Files to copy
const filesToCopy = [
  'index.html',
  'style.css',
  'main.js',
  'audio.js',
  'bot.js',
  'game.js',
  'particles.js'
];

filesToCopy.forEach(file => {
  const src = path.resolve(file);
  const dest = path.join(distDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${file} -> dist/${file}`);
  } else {
    console.warn(`Warning: ${file} not found!`);
  }
});

console.log('Build completed successfully!');

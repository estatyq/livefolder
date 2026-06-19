const fs = require('fs');
const path = require('path');

const wwwDir = path.join(__dirname, 'www');

console.log('Starting cross-platform build...');

// 1. Delete www directory if it exists
if (fs.existsSync(wwwDir)) {
    console.log('Cleaning existing www directory...');
    fs.rmSync(wwwDir, { recursive: true, force: true });
}

// 2. Create www directory
fs.mkdirSync(wwwDir, { recursive: true });

// 3. Copy index.html
console.log('Copying index.html...');
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(wwwDir, 'index.html'));

// Helper function to copy directories recursively
function copyDirRecursive(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (let entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            copyDirRecursive(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

// 4. Copy css and js folders
console.log('Copying css assets...');
if (fs.existsSync(path.join(__dirname, 'css'))) {
    copyDirRecursive(path.join(__dirname, 'css'), path.join(wwwDir, 'css'));
}

console.log('Copying js assets...');
if (fs.existsSync(path.join(__dirname, 'js'))) {
    copyDirRecursive(path.join(__dirname, 'js'), path.join(wwwDir, 'js'));
}

if (fs.existsSync(path.join(__dirname, 'icon.png'))) {
    console.log('Copying icon.png...');
    fs.copyFileSync(path.join(__dirname, 'icon.png'), path.join(wwwDir, 'icon.png'));
}



console.log('Build completed successfully!');

# Build Script for Form Auto-Filler Pro Chrome Extension
# Creates a production-ready .zip package

Write-Host "🔨 Building Form Auto-Filler Pro Extension..." -ForegroundColor Cyan
Write-Host ""

# Configuration
$BuildDir = "build"
$DistDir = "dist"
$ExtensionName = "form-auto-filler-pro"
$Version = "1.2.0"
$ZipName = "$ExtensionName-v$Version.zip"

# Files and folders to exclude from build
$ExcludePatterns = @(
    "node_modules",
    "__tests__",
    "archive",
    "coverage",
    "docs",
    ".git",
    ".gitignore",
    ".github",
    ".husky",
    ".vscode",
    ".playwright-mcp",
    ".eslintrc.json",
    ".prettierrc",
    ".editorconfig",
    ".eslintignore",
    ".prettierignore",
    "package.json",
    "package-lock.json",
    "jest.config.js",
    "build.ps1",
    "build",
    "dist",
    "*.md",
    "*.log",
    "*.test.js",
    "issues.json",
    "content-legacy.js",
    "content-modular.js",
    "*.backup"
)

# Clean previous build
Write-Host "🧹 Cleaning previous build..." -ForegroundColor Yellow
if (Test-Path $BuildDir) {
    Remove-Item -Recurse -Force $BuildDir
}
if (Test-Path $DistDir) {
    Remove-Item -Recurse -Force $DistDir
}

# Create build and dist directories
New-Item -ItemType Directory -Path $BuildDir -Force | Out-Null
New-Item -ItemType Directory -Path $DistDir -Force | Out-Null

Write-Host "✅ Build directories created" -ForegroundColor Green
Write-Host ""

# Copy production files
Write-Host "📦 Copying production files..." -ForegroundColor Yellow

# Get all files except excluded patterns
$AllFiles = Get-ChildItem -Path . -Recurse -File | Where-Object {
    $file = $_
    $relativePath = $file.FullName.Substring($PWD.Path.Length + 1)
    
    # Check if file matches any exclude pattern
    $shouldExclude = $false
    foreach ($pattern in $ExcludePatterns) {
        if ($relativePath -like "*$pattern*") {
            $shouldExclude = $true
            break
        }
    }
    
    -not $shouldExclude
}

# Copy files maintaining directory structure
foreach ($file in $AllFiles) {
    $relativePath = $file.FullName.Substring($PWD.Path.Length + 1)
    $targetPath = Join-Path $BuildDir $relativePath
    $targetDir = Split-Path $targetPath -Parent
    
    if (-not (Test-Path $targetDir)) {
        New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    }
    
    Copy-Item -Path $file.FullName -Destination $targetPath -Force
    Write-Host "  ✓ $relativePath" -ForegroundColor Gray
}

Write-Host ""
Write-Host "✅ Files copied successfully" -ForegroundColor Green
Write-Host ""

# Verify manifest.json exists
$ManifestPath = Join-Path $BuildDir "manifest.json"
if (-not (Test-Path $ManifestPath)) {
    Write-Host "❌ ERROR: manifest.json not found in build directory!" -ForegroundColor Red
    exit 1
}

# Read and display manifest info
$Manifest = Get-Content $ManifestPath | ConvertFrom-Json
Write-Host "📋 Extension Info:" -ForegroundColor Cyan
Write-Host "   Name: $($Manifest.name)" -ForegroundColor White
Write-Host "   Version: $($Manifest.version)" -ForegroundColor White
Write-Host "   Description: $($Manifest.description)" -ForegroundColor White
Write-Host ""

# Create ZIP archive
Write-Host "🗜️  Creating ZIP archive..." -ForegroundColor Yellow
$ZipPath = Join-Path $DistDir $ZipName

Compress-Archive -Path "$BuildDir\*" -DestinationPath $ZipPath -Force

Write-Host "✅ ZIP archive created: $ZipPath" -ForegroundColor Green
Write-Host ""

# Get file size
$ZipSize = (Get-Item $ZipPath).Length
$ZipSizeMB = [math]::Round($ZipSize / 1MB, 2)
$ZipSizeKB = [math]::Round($ZipSize / 1KB, 2)

if ($ZipSizeMB -gt 0.1) {
    Write-Host "📊 Package size: $ZipSizeMB MB" -ForegroundColor Cyan
} else {
    Write-Host "📊 Package size: $ZipSizeKB KB" -ForegroundColor Cyan
}

# Count files
$FileCount = (Get-ChildItem -Path $BuildDir -Recurse -File).Count
Write-Host "📁 Total files: $FileCount" -ForegroundColor Cyan
Write-Host ""

# Build summary
Write-Host "═══════════════════════════════════════" -ForegroundColor Green
Write-Host "✅ BUILD COMPLETE!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "📦 Package: $ZipPath" -ForegroundColor White
Write-Host "📏 Size: $ZipSizeKB KB" -ForegroundColor White
Write-Host "📂 Files: $FileCount" -ForegroundColor White
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Test the extension: Load unpacked from 'build' folder" -ForegroundColor White
Write-Host "  2. Upload to Chrome Web Store: Use the ZIP file from 'dist' folder" -ForegroundColor White
Write-Host "  3. Verify all functionality works in production mode" -ForegroundColor White
Write-Host ""
Write-Host "🎉 Ready for deployment!" -ForegroundColor Green

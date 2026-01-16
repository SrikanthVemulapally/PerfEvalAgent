# Cleanup Script - Remove Redundant Files and Packages
# Run this to clean up the application

Write-Host "🧹 Starting Application Cleanup..." -ForegroundColor Cyan

# Remove unused frontend files
Write-Host "`n📁 Removing unused frontend files..." -ForegroundColor Yellow
$filesToRemove = @(
    "src\utils\database.ts",
    "src\utils\storageNew.ts",
    "src\components\FiltersBar.tsx",
    "src\components\SummaryCards.tsx"
)

foreach ($file in $filesToRemove) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "  ✓ Removed: $file" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Not found: $file" -ForegroundColor Gray
    }
}

# Remove unused backend files  
Write-Host "`n📁 Removing unused backend files..." -ForegroundColor Yellow
$backendFiles = @(
    "server\routes\data.ts"
)

foreach ($file in $backendFiles) {
    if (Test-Path $file) {
        # Rename instead of delete (keep backup)
        $backup = "$file.old"
        Move-Item $file $backup -Force
        Write-Host "  ✓ Backed up: $file -> $backup" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Not found: $file" -ForegroundColor Gray
    }
}

# Remove unused npm packages
Write-Host "`n📦 Removing unused npm packages..." -ForegroundColor Yellow
Write-Host "  Running: npm uninstall dexie" -ForegroundColor Gray
npm uninstall dexie

Write-Host "`n✅ Cleanup Complete!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. Review the changes"
Write-Host "  2. Run: npm run dev"
Write-Host "  3. Test the application"
Write-Host ""

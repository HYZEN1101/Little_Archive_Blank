$ErrorActionPreference = 'Stop'

$PatchPath = Join-Path $PSScriptRoot 'Little_Archive_Split_Files.patch'

if (-not (Test-Path -LiteralPath $PatchPath)) {
    throw "Patch file not found: $PatchPath`nPut Little_Archive_Split_Files.patch beside this script."
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.git'))) {
    throw 'This folder does not look like the root of your Git repository. Run this script from a folder containing .git.'
}

Push-Location $PSScriptRoot
try {
    Write-Host 'Checking whether the patch can be applied...' -ForegroundColor Cyan
    git apply --check --whitespace=nowarn $PatchPath
    if ($LASTEXITCODE -ne 0) {
        throw 'Patch check failed. Your files may differ from the expected starting version, or this patch may already be applied. No files were changed.'
    }

    Write-Host 'Applying Little Archive update...' -ForegroundColor Cyan
    git apply --whitespace=nowarn $PatchPath
    if ($LASTEXITCODE -ne 0) {
        throw 'Git could not apply the patch.'
    }

    $Required = @(
        'index.html',
        'assets/css/styles.css',
        'assets/js/app.js',
        'README.md',
        '.gitignore'
    )
    foreach ($File in $Required) {
        if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $File))) {
            throw "Patch applied, but expected file is missing: $File"
        }
    }

    Write-Host ''
    Write-Host 'Patch applied successfully.' -ForegroundColor Green
    Write-Host 'Open index.html in your browser to test the app.'
    Write-Host 'Review the changes with: git status' -ForegroundColor Yellow
}
finally {
    Pop-Location
}

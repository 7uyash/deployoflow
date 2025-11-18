# PowerShell wrapper for tauri build with VS Build Tools environment setup
$vsPath = "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools"
$vsDevCmd = "$vsPath\Common7\Tools\VsDevCmd.bat"

# Add cargo to PATH
$cargoPath = "$env:USERPROFILE\.cargo\bin"
if (Test-Path $cargoPath) {
    $env:Path = "$cargoPath;$env:Path"
}

# Find Windows SDK version
$sdkLibBase = "C:\Program Files (x86)\Windows Kits\10\Lib"
$sdkVersion = $null
if (Test-Path $sdkLibBase) {
    $versions = Get-ChildItem $sdkLibBase -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending
    if ($versions) {
        $sdkVersion = $versions[0].Name
    }
}

# Use cmd to run in Developer Command Prompt context
if (Test-Path $vsDevCmd) {
    Write-Host "[OK] Launching in VS Developer Command Prompt context" -ForegroundColor Green
    if ($sdkVersion) {
        Write-Host "[OK] Found Windows SDK version: $sdkVersion" -ForegroundColor Green
    } else {
        Write-Host "[WARN] Windows SDK not found - installation may be in progress" -ForegroundColor Yellow
    }
    
    $tempScript = [System.IO.Path]::GetTempFileName() + ".bat"
    $currentDir = (Get-Location).Path
    @"
@echo off
call "$vsDevCmd" -arch=x64 -host_arch=x64
cd /d "$currentDir"
npx tauri build
"@ | Out-File -FilePath $tempScript -Encoding ASCII
    
    & cmd /c $tempScript
    $exitCode = $LASTEXITCODE
    Remove-Item $tempScript -Force -ErrorAction SilentlyContinue
    exit $exitCode
} else {
    Write-Host "[ERROR] Visual Studio Build Tools not found" -ForegroundColor Red
    Write-Host "Please install Visual Studio Build Tools 2019 or later" -ForegroundColor Red
    exit 1
}

# Setup Visual Studio Build Tools environment for Rust compilation
$vsPath = "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Tools\MSVC\14.29.30133\bin\Hostx64\x64"
if (Test-Path $vsPath) {
    $env:Path = "$vsPath;$env:Path"
    Write-Host "✓ Added VS2019 Build Tools to PATH" -ForegroundColor Green
} else {
    Write-Host "⚠ VS2019 Build Tools not found at expected path" -ForegroundColor Yellow
    Write-Host "Please install Visual Studio Build Tools 2019 or later with C++ workload" -ForegroundColor Yellow
}


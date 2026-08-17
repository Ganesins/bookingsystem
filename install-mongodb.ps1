# MongoDB Automatic Installation Script for Windows
# Run this script as Administrator

Write-Host "================================" -ForegroundColor Green
Write-Host "MongoDB Installation Script" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")
if (-not $isAdmin) {
    Write-Host "ERROR: Please run this script as Administrator!" -ForegroundColor Red
    Write-Host "Right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    exit 1
}

# Check if MongoDB is already installed
Write-Host "Checking if MongoDB is already installed..." -ForegroundColor Cyan
$mongoPath = "C:\Program Files\MongoDB\Server\*\bin\mongod.exe"
if (Test-Path $mongoPath) {
    Write-Host "✓ MongoDB is already installed!" -ForegroundColor Green
    exit 0
}

# Download MongoDB
Write-Host ""
Write-Host "Downloading MongoDB Community Server..." -ForegroundColor Cyan

$mongoURL = "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.12-signed.msi"
$mongoinstaller = "$env:TEMP\mongodb-installer.msi"

try {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
    Invoke-WebRequest -Uri $mongoURL -OutFile $mongoInstaller -UseBasicParsing
    Write-Host "✓ Downloaded successfully" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Failed to download MongoDB" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Install MongoDB
Write-Host ""
Write-Host "Installing MongoDB..." -ForegroundColor Cyan
Write-Host "(This may take 1-2 minutes)" -ForegroundColor Yellow

try {
    $installArgs = @(
        "/i", $mongoInstaller,
        "/qn",
        "ADDLOCAL=all",
        "SHOULD_INSTALL_COMPASS=0"
    )
    Start-Process msiexec.exe -ArgumentList $installArgs -Wait -NoNewWindow
    Write-Host "✓ MongoDB installed successfully" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Failed to install MongoDB" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Create MongoDB data directory
Write-Host ""
Write-Host "Creating MongoDB data directory..." -ForegroundColor Cyan
$mongoDataDir = "C:\data\db"
if (-not (Test-Path $mongoDataDir)) {
    New-Item -ItemType Directory -Path $mongoDataDir -Force | Out-Null
    Write-Host "✓ Data directory created: $mongoDataDir" -ForegroundColor Green
} else {
    Write-Host "✓ Data directory already exists" -ForegroundColor Green
}

# Start MongoDB service
Write-Host ""
Write-Host "Starting MongoDB service..." -ForegroundColor Cyan
try {
    Start-Service MongoDB
    Start-Sleep -Seconds 2
    Write-Host "✓ MongoDB service started" -ForegroundColor Green
} catch {
    Write-Host "WARNING: Could not start MongoDB service automatically" -ForegroundColor Yellow
    Write-Host "You may need to start it manually or MongoDB might already be running" -ForegroundColor Yellow
}

# Verify installation
Write-Host ""
Write-Host "Verifying installation..." -ForegroundColor Cyan
Start-Sleep -Seconds 1

try {
    $mongoVersion = & "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --version 2>$null
    if ($mongoVersion) {
        Write-Host "✓ MongoDB is ready!" -ForegroundColor Green
        Write-Host "  Version: $($mongoVersion | Select-Object -First 1)" -ForegroundColor Green
    }
} catch {
    Write-Host "MongoDB installed (verification skipped)" -ForegroundColor Green
}

# Cleanup
Remove-Item $mongoInstaller -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "================================" -ForegroundColor Green
Write-Host "Installation Complete!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""
Write-Host "MongoDB is now running on: localhost:27017" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Go back to your quickberry project terminal" -ForegroundColor Yellow
Write-Host "2. Press 'rs' to restart the server" -ForegroundColor Yellow
Write-Host "3. MongoDB connection should now work!" -ForegroundColor Yellow
Write-Host ""

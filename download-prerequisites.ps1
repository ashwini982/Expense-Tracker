# Self-contained Portable Environment Downloader and Launcher
# This script downloads a portable JDK 17 and Apache Maven into the project folder
# to bypass system installations and Administrator UAC requirements.

$trackerDir = "C:\Users\Lenovo\Desktop\tracker"
$jdkZip = "$trackerDir\jdk17.zip"
$mavenZip = "$trackerDir\maven.zip"
$jdkDest = "$trackerDir\jdk17"
$mavenDest = "$trackerDir\maven"

Write-Host "============================================================"
Write-Host "  CopperFlow - Self-Contained Environment Setup"
Write-Host "============================================================"

# 1. Download & Extract JDK 17
if (-not (Test-Path "$jdkDest\jdk-17.0.10+7")) {
    Write-Host "[1/4] Downloading Portable JDK 17..." -ForegroundColor Yellow
    $jdkUrl = "https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.10%2B7/OpenJDK17U-jdk_x64_windows_hotspot_17.0.10_7.zip"
    Invoke-WebRequest -Uri $jdkUrl -OutFile $jdkZip
    
    Write-Host "[2/4] Extracting JDK 17..." -ForegroundColor Yellow
    Expand-Archive -Path $jdkZip -DestinationPath $jdkDest -Force
    Remove-Item $jdkZip
    Write-Host "[OK] JDK 17 extracted successfully." -ForegroundColor Green
} else {
    Write-Host "[OK] JDK 17 already exists." -ForegroundColor Green
}

# 2. Download & Extract Maven 3.9.6
if (-not (Test-Path "$mavenDest\apache-maven-3.9.6")) {
    Write-Host "[3/4] Downloading Portable Apache Maven..." -ForegroundColor Yellow
    $mavenUrl = "https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip"
    Invoke-WebRequest -Uri $mavenUrl -OutFile $mavenZip
    
    Write-Host "[4/4] Extracting Apache Maven..." -ForegroundColor Yellow
    Expand-Archive -Path $mavenZip -DestinationPath $mavenDest -Force
    Remove-Item $mavenZip
    Write-Host "[OK] Apache Maven extracted successfully." -ForegroundColor Green
} else {
    Write-Host "[OK] Apache Maven already exists." -ForegroundColor Green
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  PORTABLE PREREQUISITES READY!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

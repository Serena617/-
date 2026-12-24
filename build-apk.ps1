# 一键重新打包正式签名 Android Release APK 脚本
$ErrorActionPreference = 'Stop'

$jdk = (Get-ChildItem 'C:\Program Files\Eclipse Adoptium' -Directory | Sort-Object Name -Descending | Select-Object -First 1).FullName
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'

$env:JAVA_HOME = $jdk
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:PATH = "$jdk\bin;$sdk\cmdline-tools\latest\bin;$env:PATH"

Set-Location $PSScriptRoot
npm run typecheck
npm run build
npx cap sync android

Set-Location (Join-Path $PSScriptRoot 'android')
.\gradlew.bat assembleRelease --no-daemon

$apkSrc = Join-Path $PSScriptRoot 'android\app\build\outputs\apk\release\app-release.apk'
$releaseDir = Join-Path $PSScriptRoot 'release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
$apkDst = Join-Path $releaseDir '学情档案-v1.2.0-release.apk'
Copy-Item $apkSrc $apkDst -Force

Write-Host "正式签名包打包完成：$apkDst" -ForegroundColor Green

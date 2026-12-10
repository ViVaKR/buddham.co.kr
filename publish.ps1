#!/usr/bin/env pwsh
#Requires -Version 7.0

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$AppName        = 'buddham'
$RemoteHost     = 'ubuntu-server'
$RemoteBaseDir  = "/var/www/$AppName"
$LocalDistDir   = 'dist/buddham-co-kr'

function Write-Step {
    param(
        [string]$Message,
        [ConsoleColor]$Color = 'Yellow'
    )
    Write-Host $Message -ForegroundColor $Color
}

# 네이티브 명령은 실패해도 예외가 안 나므로, 종료 코드를 직접 검사한다.
function Invoke-Native {
    param(
        [Parameter(Mandatory)][string]$Exe,
        [string[]]$Arguments = @()
    )
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "'$Exe' failed with exit code $LASTEXITCODE"
    }
}

try {
    Write-Step '🔨 Building Angular application...'
    Invoke-Native -Exe 'ng' -Arguments @('build', '--configuration=production')

    if (-not (Test-Path -Path $LocalDistDir -PathType Container)) {
        throw "Build directory not found: $LocalDistDir"
    }

    $Release          = Get-Date -Format 'yyyyMMdd_HHmmss'
    $RemoteReleaseDir = "$RemoteBaseDir/releases/$Release"
j
    Write-Step "📦 Release: $Release" Green
    Write-Step "🚀 Deploying to $RemoteHost..." Green

    Write-Step '▶ Creating release directory...'
    Invoke-Native -Exe 'ssh' -Arguments @($RemoteHost, "mkdir -p $RemoteReleaseDir")

    Write-Step '▶ Transferring files...'
    Invoke-Native -Exe 'rsync' -Arguments @(
        '-avz',
        '--delete',
        '--progress',
        '-e', 'ssh',
        "$LocalDistDir/",
        "${RemoteHost}:${RemoteReleaseDir}/"
    )

    Write-Step '▶ Setting permissions and updating symlink...'
    $remoteScript = @"
find '$RemoteReleaseDir' -type d -exec chmod 755 {} + 2>/dev/null || true
find '$RemoteReleaseDir' -type f -exec chmod 644 {} + 2>/dev/null || true
ln -sfn '$RemoteReleaseDir' '$RemoteBaseDir/current'
echo "✅ Permissions and symlink updated"
"@
    # heredoc 대신 stdin으로 원격 bash에 스크립트를 전달
    $remoteScript | & ssh $RemoteHost 'bash -s'
    if ($LASTEXITCODE -ne 0) {
        throw "Remote permission/symlink step failed (exit code $LASTEXITCODE)"
    }

    Write-Step '▶ Updating ownership (requires sudo)...'
    # 옛날 릴리즈는 5개만 보관하고 나머지는 삭제 (서버에서 실행)
    $sudoCmd = "sudo chown -R www-data:www-data $RemoteReleaseDir && " +
               "sudo chown -h www-data:www-data $RemoteBaseDir/current && " +
               "cd $RemoteBaseDir/releases && ls -dt */ | tail -n +6 | sudo xargs -r rm -rf"
    Invoke-Native -Exe 'ssh' -Arguments @('-t', $RemoteHost, $sudoCmd)

    Write-Host ''
    Write-Step '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' Green
    Write-Step '🎉 Deployment successful!' Green
    Write-Step "📍 Release: $Release" Green
    Write-Step "🔗 Current: $RemoteBaseDir/current -> releases/$Release" Green
    Write-Step '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' Green
}
catch {
    Write-Step "❌ $($_.Exception.Message)" Red
    exit 1
}

# 롤백
# ln -sfn /var/www/buddham/releases/<이전폴더> /var/www/buddham/current

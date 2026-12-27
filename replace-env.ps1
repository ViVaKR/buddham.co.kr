
param(
    [switch]$Apply
)

$root = "src"
$oldPaths = @(
    "@app/environments/environment",
    "@app/environments/environment.development"
)

$newPaths = @(
    "@env/environment",
    "@env/environment.development"
)

$files = Get-ChildItem $root -Recurse -File -Filter "*.ts"

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $updated = $content

    for ($i = 0; $i -lt $oldPaths.Count; $i++) {
        $updated = $updated.Replace($oldPaths[$i], $newPaths[$i])
    }

    if ($content -cne $updated) {
        Write-Host "변경 대상: $($file.FullName)" -ForegroundColor Yellow

        if ($Apply) {
            Set-Content -Path $file.FullName -Value $updated -NoNewline
            Write-Host "  -> 적용 완료" -ForegroundColor Green
        }
    }
}

if (-not $Apply) {
    Write-Host "`n미리보기 완료. 실제 변경하려면 -Apply 옵션을 사용하세요." -ForegroundColor Cyan
}

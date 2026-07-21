if (!([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell.exe "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`"" -Verb RunAs
    exit
}

Write-Host "Iniciando reset de senha do PostgreSQL para '123456'..." -ForegroundColor Cyan

$pgHba = "C:\Program Files\PostgreSQL\16\data\pg_hba.conf"
if (Test-Path $pgHba) {
    Write-Host "Alterando pg_hba.conf para 'trust'..."
    $content = Get-Content $pgHba
    $content = $content -replace "scram-sha-256", "trust"
    $content = $content -replace "md5", "trust"
    Set-Content -Path $pgHba -Value $content

    Write-Host "Reiniciando o serviço do PostgreSQL..."
    Restart-Service postgresql-x64-16

    Write-Host "Alterando a senha no banco de dados..."
    $psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
    & $psql -U postgres -c "ALTER USER postgres WITH PASSWORD '123456';"

    Write-Host "Restaurando a segurana no pg_hba.conf para 'scram-sha-256'..."
    $content = Get-Content $pgHba
    $content = $content -replace "trust", "scram-sha-256"
    Set-Content -Path $pgHba -Value $content

    Write-Host "Reiniciando o serviço do PostgreSQL novamente..."
    Restart-Service postgresql-x64-16

    Write-Host "`nSUCESSO! A senha do usuario postgres foi alterada para '123456' e a segurana foi restaurada." -ForegroundColor Green
} else {
    Write-Host "Arquivo pg_hba.conf nao encontrado no caminho padrao." -ForegroundColor Red
}

Write-Host "`nPressione qualquer tecla para fechar..."
$null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')

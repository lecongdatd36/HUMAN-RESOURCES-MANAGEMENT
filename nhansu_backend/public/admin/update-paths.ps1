# Script để cập nhật paths trong tất cả HTML files sau khi tổ chức lại cấu trúc

$adminPath = "e:\DOANCHUYENNGANH\nhansu_backend\public\admin"

Write-Host "Đang cập nhật paths trong các files HTML..." -ForegroundColor Green

# Update paths in pages/*.html (từ pages/ cần đi lên ../ để access vendor, css, js)
$pagesFiles = Get-ChildItem -Path "$adminPath\pages\*.html"
foreach ($file in $pagesFiles) {
    Write-Host "Processing: $($file.Name)" -ForegroundColor Yellow
    
    $content = Get-Content $file.FullName -Raw -Encoding UTF8
    
    # Update CSS/vendor paths (pages/ -> ../)
    $content = $content -replace 'href="vendor/', 'href="../vendor/'
    $content = $content -replace 'href="css/', 'href="../css/'
    
    # Update JS paths
    $content = $content -replace 'src="vendor/', 'src="../vendor/'
    $content = $content -replace 'src="js/', 'src="../js/'
    $content = $content -replace 'src="assets/js/', 'src="../assets/js/'
    
    # Update navigation links (pages are in same folder)
    $content = $content -replace 'href="index\.html"', 'href="../index.html"'
    $content = $content -replace 'href="employees\.html"', 'href="employees.html"'
    $content = $content -replace 'href="departments\.html"', 'href="departments.html"'
    $content = $content -replace 'href="attendance\.html"', 'href="attendance.html"'
    $content = $content -replace 'href="payroll\.html"', 'href="payroll.html"'
    
    # Save updated content
    Set-Content -Path $file.FullName -Value $content -Encoding UTF8 -NoNewline
}

# Update index.html at root
$indexFile = "$adminPath\index.html"
if (Test-Path $indexFile) {
    Write-Host "Processing: index.html (root)" -ForegroundColor Yellow
    
    $content = Get-Content $indexFile -Raw -Encoding UTF8
    
    # Navigation links to pages
    $content = $content -replace 'href="employees\.html"', 'href="pages/employees.html"'
    $content = $content -replace 'href="departments\.html"', 'href="pages/departments.html"'
    $content = $content -replace 'href="attendance\.html"', 'href="pages/attendance.html"'
    $content = $content -replace 'href="payroll\.html"', 'href="pages/payroll.html"'
    
    # Update JS paths to assets
    $content = $content -replace 'src="js/auth\.js"', 'src="assets/js/auth.js"'
    $content = $content -replace 'src="js/dashboard\.js"', 'src="assets/js/dashboard.js"'
    
    Set-Content -Path $indexFile -Value $content -Encoding UTF8 -NoNewline
}

# Update login.html
$loginFile = "$adminPath\login.html"
if (Test-Path $loginFile) {
    Write-Host "Processing: login.html" -ForegroundColor Yellow
    
    $content = Get-Content $loginFile -Raw -Encoding UTF8
    
    # Update JS path
    $content = $content -replace 'src="js/login\.js"', 'src="assets/js/login.js"'
    
    Set-Content -Path $loginFile -Value $content -Encoding UTF8 -NoNewline
}

Write-Host "`nHoàn thành! Tất cả paths đã được cập nhật." -ForegroundColor Green
Write-Host "`nCấu trúc mới:" -ForegroundColor Cyan
Write-Host "  /admin/index.html          -> Dashboard" -ForegroundColor White
Write-Host "  /admin/login.html          -> Login" -ForegroundColor White
Write-Host "  /admin/pages/*.html        -> Các trang quản lý" -ForegroundColor White
Write-Host "  /admin/assets/js/*.js      -> Custom JavaScript" -ForegroundColor White
Write-Host "  /admin/vendor/             -> Libraries" -ForegroundColor White
Write-Host "  /admin/css/                -> Styles" -ForegroundColor White

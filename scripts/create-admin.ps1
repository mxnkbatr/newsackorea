# Анхны админ бүртгэлийг үүсгэнэ. Нууц үг зөвхөн Supabase руу очно, хаана ч хадгалагдахгүй.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Read-Secret($label) {
  $s = Read-Host $label -AsSecureString
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}
$cfg = @{}
Get-Content (Join-Path $PSScriptRoot '..\.env.local') | ForEach-Object { if ($_ -match '^(\w+)=(.+)$') { $cfg[$Matches[1]] = $Matches[2].Trim() } }

$email = (Read-Host 'И-мэйл').Trim()
if ($email -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') { Write-Host 'И-мэйл буруу байна. Дахин ажиллуулна уу.' -ForegroundColor Red; exit 1 }
$pw = Read-Secret 'Шинэ нууц үг (10-аас дээш тэмдэгт, бичихэд од харагдана)'
if ($pw.Length -lt 10) { Write-Host 'Нууц үг богино байна. Дахин ажиллуулна уу.' -ForegroundColor Red; exit 1 }
if ($pw -cne (Read-Secret 'Нууц үгээ давтана уу')) { Write-Host 'Хоёр нууц үг таарахгүй байна. Дахин ажиллуулна уу.' -ForegroundColor Red; exit 1 }

$body = [Text.Encoding]::UTF8.GetBytes((@{ email = $email; password = $pw } | ConvertTo-Json))
try {
  $null = Invoke-RestMethod -Method Post -Uri "$($cfg.NEXT_PUBLIC_SUPABASE_URL)/auth/v1/signup" -Headers @{ apikey = $cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } -ContentType 'application/json' -Body $body
  Write-Host 'Болсон! Claude-д "үүсгэсэн" гэж бичээрэй.' -ForegroundColor Green
} catch {
  Write-Host "Болсонгүй: $($_.Exception.Message) $($_.ErrorDetails.Message)" -ForegroundColor Red; exit 1
}

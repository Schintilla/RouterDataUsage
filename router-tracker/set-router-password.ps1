$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$envPath = Join-Path $root 'login.env'
$examplePath = Join-Path $root 'login.env.example'

if (-not (Test-Path -LiteralPath $envPath)) {
  if (Test-Path -LiteralPath $examplePath) {
    Copy-Item -LiteralPath $examplePath -Destination $envPath
    Write-Host "Created login.env from login.env.example. Verify ROUTER_IP before scraping."
  } else {
    Write-Error "Cannot find login.env or login.env.example in $root."
    exit 1
  }
}

$secure = Read-Host -AsSecureString -Prompt 'New router password'
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

if ([string]::IsNullOrWhiteSpace($plain)) {
  Write-Error 'Password cannot be empty.'
  exit 1
}

# Encode for dotenv: bare if safe, otherwise single/double quotes.
if ($plain -match '^[^\s#''"]+$') {
  $value = $plain
} elseif ($plain -notmatch "'") {
  $value = "'" + $plain + "'"
} elseif ($plain -notmatch '"') {
  $value = '"' + $plain + '"'
} else {
  Write-Error "Password contains both single and double quotes; edit login.env manually."
  exit 1
}

$lines = @(Get-Content -LiteralPath $envPath)
$updated = $false
$lines = $lines | ForEach-Object {
  if ($_ -match '^\s*ROUTER_PASSWORD\s*=') {
    $updated = $true
    "ROUTER_PASSWORD=$value"
  } else {
    $_
  }
}
if (-not $updated) { $lines += "ROUTER_PASSWORD=$value" }

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines($envPath, [string[]]$lines, $utf8NoBom)

$plain = $null
Write-Host "Updated ROUTER_PASSWORD in $envPath"
Write-Host "The tracker must restart to pick up the new password."

# Create public GitHub repo and push (needs classic PAT with "repo" scope).
# Usage:
#   $env:GITHUB_TOKEN = "ghp_xxxxxxxx"
#   .\scripts\publish-to-github.ps1
# Optional: $env:GITHUB_REPO_NAME = "other-name" (default: fingerprint-generator)

$ErrorActionPreference = 'Stop'
$repoName = if ($env:GITHUB_REPO_NAME) { $env:GITHUB_REPO_NAME } else { 'fingerprint-generator' }
$token = $env:GITHUB_TOKEN
if (-not $token) {
  Write-Host 'Set GITHUB_TOKEN first, e.g. $env:GITHUB_TOKEN = "ghp_xxxx"' -ForegroundColor Yellow
  exit 1
}

$headers = @{
  Authorization = "Bearer $token"
  Accept        = 'application/vnd.github+json'
  'User-Agent'  = 'fingerprint-publish-script'
}

$user = Invoke-RestMethod -Uri 'https://api.github.com/user' -Headers $headers -Method Get
$login = $user.login
Write-Host "GitHub user: $login" -ForegroundColor Green

$body = @{ name = $repoName; private = $false; auto_init = $false } | ConvertTo-Json
try {
  Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Headers $headers -Method Post -Body $body -ContentType 'application/json' | Out-Null
  Write-Host "Created https://github.com/$login/$repoName" -ForegroundColor Green
} catch {
  $code = $null
  if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
  if ($code -eq 422) {
    Write-Host 'Repo may already exist; continuing with remote and push...' -ForegroundColor Yellow
  } else {
    Write-Host $_.Exception.Message -ForegroundColor Red
    throw
  }
}

Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Test-Path .git)) {
  throw 'No .git directory; run from project root.'
}

$remoteName = 'origin'
$existing = git remote 2>$null
if ($existing -match $remoteName) {
  git remote remove $remoteName
}

$authRemote = "https://x-access-token:${token}@github.com/${login}/${repoName}.git"
git remote add $remoteName $authRemote
try {
  git push -u $remoteName HEAD:main
} finally {
  git remote set-url $remoteName "https://github.com/${login}/${repoName}.git"
}

Write-Host "Done. origin (no token): https://github.com/${login}/${repoName}.git" -ForegroundColor Green
Write-Host 'Next pushes: use Git Credential Manager or run gh auth login.' -ForegroundColor Gray

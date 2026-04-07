# 一键在 GitHub 上创建公开仓库并推送当前分支（需 Personal Access Token）
# 用法：
#   1. 在 GitHub → Settings → Developer settings → Personal access tokens 创建 classic token，勾选 repo
#   2. PowerShell：
#        $env:GITHUB_TOKEN = "ghp_你的令牌"
#        .\scripts\publish-to-github.ps1
#   可选：$env:GITHUB_REPO_NAME = "其他仓库名"（默认 fingerprint-generator）

$ErrorActionPreference = 'Stop'
$repoName = if ($env:GITHUB_REPO_NAME) { $env:GITHUB_REPO_NAME } else { 'fingerprint-generator' }
$token = $env:GITHUB_TOKEN
if (-not $token) {
  Write-Host "请先在当前会话设置环境变量 GITHUB_TOKEN（classic PAT，需 repo 权限），例如：" -ForegroundColor Yellow
  Write-Host '  $env:GITHUB_TOKEN = "ghp_xxxxxxxx"' -ForegroundColor Cyan
  exit 1
}

$headers = @{
  Authorization = "Bearer $token"
  Accept        = 'application/vnd.github+json'
  'User-Agent'  = 'fingerprint-publish-script'
}

$user = Invoke-RestMethod -Uri 'https://api.github.com/user' -Headers $headers -Method Get
$login = $user.login
Write-Host "已识别 GitHub 用户: $login" -ForegroundColor Green

$body = @{ name = $repoName; private = $false; auto_init = $false } | ConvertTo-Json
try {
  Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Headers $headers -Method Post -Body $body -ContentType 'application/json' | Out-Null
  Write-Host "已创建仓库: https://github.com/$login/$repoName" -ForegroundColor Green
} catch {
  if ($_.Exception.Response.StatusCode -eq 422) {
    Write-Host "仓库可能已存在，继续配置 remote 并尝试推送…" -ForegroundColor Yellow
  } else {
    throw
  }
}

Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Test-Path .git)) {
  Write-Error "未找到 .git，请在项目根目录运行"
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

Write-Host "完成。远程已设为（不含令牌）: https://github.com/${login}/${repoName}.git" -ForegroundColor Green
Write-Host "后续推送请使用本机已保存的凭据，或安装 GitHub CLI 后执行: gh auth login" -ForegroundColor Gray

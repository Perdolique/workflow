foreach ($command in 'vp', 'vpx') {
    if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
        [Console]::Error.WriteLine("$command is required to set up global skills.")
        exit 1
    }
}

$script = Join-Path $PSScriptRoot 'setup-global-skills.ts'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..') -ErrorAction Stop
try {
    & vp node -- $script @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}

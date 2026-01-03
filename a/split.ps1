$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$src = Join-Path $root 'original.html'
$outCss = Join-Path $root 'style.css'
$outJs = Join-Path $root 'game.js'
$outHtml = Join-Path $root 'index.html'

$raw = Get-Content -LiteralPath $src -Raw -Encoding UTF8

$opt = [System.Text.RegularExpressions.RegexOptions]::IgnoreCase

$styleMatch = [regex]::Match($raw, '<style>([\s\S]*?)</style>', $opt)
if (-not $styleMatch.Success) { throw 'style block not found' }
$style = $styleMatch.Groups[1].Value

$scriptMatches = [regex]::Matches($raw, '<script>([\s\S]*?)</script>', $opt)
if ($scriptMatches.Count -lt 1) { throw 'script block not found' }
$script = $scriptMatches[$scriptMatches.Count - 1].Groups[1].Value

$preMatch = [regex]::Match($raw, '^([\s\S]*?)<style>', $opt)
if (-not $preMatch.Success) { throw 'head preamble not found' }
$pre = $preMatch.Groups[1].Value

$bodyMatch = [regex]::Match($raw, '</style>\s*</head>\s*<body>\s*([\s\S]*?)\s*<script>', $opt)
if (-not $bodyMatch.Success) { throw 'body block not found' }
$body = $bodyMatch.Groups[1].Value

Set-Content -LiteralPath $outCss -Value $style -Encoding UTF8
Set-Content -LiteralPath $outJs -Value $script -Encoding UTF8

$linkTag = @'
<link rel="stylesheet" href="./style.css" />
'@

$tail = @'
<script src="./game.js"></script>
</body>
</html>
'@

$out = $pre + $linkTag + "`n</head>`n<body>`n" + $body + "`n" + $tail
Set-Content -LiteralPath $outHtml -Value $out -Encoding UTF8

Write-Host 'Split complete'
Get-Item $outCss, $outJs, $outHtml | Select-Object Name, Length, FullName

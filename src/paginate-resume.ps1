$ErrorActionPreference = 'Stop'
$word = New-Object -ComObject Word.Application
try {
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3
    $document = $word.Documents.Open([ref]$env:UNIVERSALCV_LAYOUT_DOCX, [ref]$false, [ref]$false)
    try {
        $document.Repaginate()
        if ($document.ComputeStatistics(2) -gt 1) {
            # Keep fonts, heading styles and indentation. Recover space from margins and paragraph gaps.
            $document.PageSetup.TopMargin = [Math]::Min($document.PageSetup.TopMargin, 25.2)
            $document.PageSetup.BottomMargin = [Math]::Min($document.PageSetup.BottomMargin, 25.2)
            $document.PageSetup.LeftMargin = [Math]::Min($document.PageSetup.LeftMargin, 32.4)
            $document.PageSetup.RightMargin = [Math]::Min($document.PageSetup.RightMargin, 32.4)
            foreach ($paragraph in $document.Paragraphs) {
                $format = $paragraph.Format
                $format.SpaceBefore = [Math]::Min($format.SpaceBefore, 3)
                $format.SpaceAfter = [Math]::Min($format.SpaceAfter, 2)
            }
            $document.Repaginate()
            if ($document.ComputeStatistics(2) -gt 1) { throw 'UNIVERSALCV_RESUME_OVERFLOW' }
            $document.Save()
            Write-Output 'UNIVERSALCV_COMPACTED'
        }
        if ($env:UNIVERSALCV_LAYOUT_PDF) { $document.ExportAsFixedFormat($env:UNIVERSALCV_LAYOUT_PDF, 17) }
    } finally { $document.Close([ref]0) }
} finally { $word.Quit([ref]0) }

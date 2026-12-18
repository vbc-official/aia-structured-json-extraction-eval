<#
.SYNOPSIS
PowerShell runner for standalone skill repository aia-structured-json-extraction-eval.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/aia-structured-json-extraction-eval'
)

$ErrorActionPreference = 'Stop'
$SkillId = '462'
$SkillSlug = 'aia-structured-json-extraction-eval'
$RepoUrl = 'https://github.com/vbc-official/aia-structured-json-extraction-eval.git'

$RequiredInputs = @(
    @{ Field = 'Tập mẫu văn bản thô đa dạng'; Detail = '30-100 mẫu thực tế bao gồm cả mẫu chuẩn, mẫu viết tắt, sai chính tả và mẫu thiếu thông tin.' },
    @{ Field = 'Lược đồ JSON mục tiêu (Target Schema)'; Detail = 'Tên từng trường, kiểu dữ liệu, mô tả ý nghĩa, giá trị enum hợp lệ và trường nào bắt buộc / cho phép null.' },
    @{ Field = 'Nhãn chuẩn (Ground Truth Dataset)'; Detail = 'Kết quả JSON đúng do con người gán nhãn cho tập mẫu dùng để chấm điểm tự động.' },
    @{ Field = 'Ngưỡng chấp nhận sản xuất'; Detail = 'Độ chính xác tối thiểu yêu cầu cho từng trường quan trọng (ví dụ: Số tiền >= 99%, Ghi chú >= 90%).' }
)
$Checklist = @(
    'Định nghĩa Pydantic / JSON Schema chuẩn strict mode kèm mô tả chi tiết từng trường.',
    'Prompt trích xuất có bộ ví dụ Few-shot cho các tình huống biên và quy tắc trả `null`.',
    'Bộ kiểm thử tự động (Eval Script) xuất báo cáo Accuracy/F1 theo từng trường trên tập Ground Truth.',
    'Lớp Post-validation kiểm tra logic nghiệp vụ trước khi ghi vào database.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Trích xuất dữ liệu JSON có cấu trúc từ văn bản tự do và kiểm định độ chính xác'
            Category = 'AI Agent, Tự động hóa & BI Dữ liệu'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}

# Reads beta and grant messages from ONE Outlook account, and nothing else.
#
#   python scripts/beta-desk/read-mail.py --since 2026-12-03     (use that, not this)
#
# WHAT IT MAY READ (Ken, December 3 2026): only beta and grant messages in
# ken@volksswitch.org. A message counts when
#   - it is to or from an address in the beta record, or anyone at ussaac.org, or
#   - its subject names the Conversant beta, a problem report, the mini grant or Speaker
#     Connection (not just "Conversant": that also matched Ken's talks with other people), or
#   - it came from the website's own forms and its text mentions Conversant.
# Everything else is skipped here, so it never leaves Outlook: no subject, no sender.
#
# It changes nothing. Messages are not opened, marked read, moved or sent.
# Keys and passwords are hidden before anything is written (the welcome emails carry them).
param(
    [Parameter(Mandatory = $true)][datetime]$Since,
    [Parameter(Mandatory = $true)][string]$AddressFile,
    [Parameter(Mandatory = $true)][string]$Out,
    [string]$Account = 'ken@volksswitch.org'
)
$ErrorActionPreference = 'Stop'
$known = @(Get-Content -Raw -Encoding UTF8 $AddressFile | ConvertFrom-Json | ForEach-Object { $_.ToLower() })
$subjectRx = '(?i)conversant aac beta|conversant aac - problem report|try conversant aac|mini.?grant|amplifying aac voices|speaker connection'
$formRx = '(?i)^(wordpress|no-?reply|forms?|admin|info)@(.*\.)?volksswitch\.org$'

$ol = New-Object -ComObject Outlook.Application
$ns = $ol.GetNamespace('MAPI')
$acct = $ns.Accounts | Where-Object { $_.SmtpAddress -eq $Account }
if (-not $acct) { throw "Outlook has no account for $Account." }
$root = $acct.DeliveryStore.GetRootFolder()

function Get-Smtp($entry, $fallback) {
    try {
        if ($entry -and $entry.Type -eq 'EX') { return $entry.GetExchangeUser().PrimarySmtpAddress.ToLower() }
    } catch { }
    if ($fallback) { return $fallback.ToLower() }
    return ''
}
function Hide-Secrets([string]$t) {
    $t = $t -replace 'sk-ant-\S+', '[AI key hidden]'
    $t = $t -replace '\b[0-9a-f]{32,}\b', '[key hidden]'
    $t = $t -replace '(?i)(password\s*[:=]\s*)\S+', '$1[hidden]'
    return $t
}
function Test-Known([string[]]$addresses) {
    foreach ($a in $addresses) { if ($known -contains $a -or $a -like '*@ussaac.org') { return $true } }
    return $false
}

$found = New-Object System.Collections.ArrayList
$script:checked = 0
$script:unreadable = 0
function Read-Folder($f) {
    # Unsent drafts are not evidence of anything. Deleted mail is read too: a deleted
    # reply still says when somebody was last heard from.
    if ($f.Name -match '^(Drafts|Outbox)$') { return }
    if ($f.DefaultItemType -eq 0) {
        $items = $f.Items.Restrict("[ReceivedTime] >= '" + $Since.ToString('g') + "'")
        foreach ($m in $items) {
            if ($m.Class -ne 43) { continue }          # mail only
            if (-not $m.Sent) { continue }             # a deleted draft was never said to anyone
            $script:checked++
            try {
                $from = Get-Smtp $m.Sender $m.SenderEmailAddress
                $to = @($m.Recipients | ForEach-Object { Get-Smtp $_.AddressEntry $_.Address })
                $why = $null
                if (Test-Known (@($from) + $to)) { $why = 'known address' }
                elseif ($m.Subject -match $subjectRx) { $why = 'subject' }
                elseif ($from -match $formRx -and $m.Body -match '(?i)conversant') { $why = 'website form' }
                if (-not $why) { continue }
                [void]$found.Add([pscustomobject]@{
                    folder = $f.Name; when = $m.ReceivedTime.ToString('yyyy-MM-dd HH:mm'); from = $from; to = $to
                    subject = $m.Subject; why = $why; unread = $m.UnRead; id = $m.EntryID
                    attachments = @($m.Attachments | ForEach-Object { $_.FileName })
                    body = Hide-Secrets $m.Body
                })
            } catch { $script:unreadable++ }
        }
    }
    foreach ($s in $f.Folders) { Read-Folder $s }
}
Read-Folder $root
$list = @($found | Sort-Object when)
[IO.File]::WriteAllText($Out, (ConvertTo-Json -InputObject $list -Depth 5), (New-Object Text.UTF8Encoding $false))
"Checked $script:checked messages in $Account since $($Since.ToString('yyyy-MM-dd')); kept $($list.Count); could not read $script:unreadable."

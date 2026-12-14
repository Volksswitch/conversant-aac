# Leaves draft replies in Outlook for Ken to read, change and send.
#
#   powershell -File scripts/beta-desk/make-drafts.ps1 -Manifest <file.json>
#
# The manifest is a list of { replyTo, to, cc, noCopy, paragraphs }. replyTo is the "id" that
# read-mail.py gives for a message; the draft goes in that conversation, with the
# message quoted under it. Keep the manifest outside the project: it names people.
# End the paragraphs with the last sentence, not a sign-off: this script adds Ken's
# "Thanks, Ken" itself when Outlook adds no signature (none was set up on December 5 2026).
# By December 14 Outlook was adding one, so it is used, the empty lines Outlook puts above it
# are dropped, and a list that already ends with "Thanks" is not signed twice.
#
# To start a new conversation instead, leave replyTo out and give a subject.
# draft-email.py uses html (a whole formatted message) and attach in place of paragraphs.
#
# (!) IT NEVER SENDS, and there must be no call here that could. Ken sends (December 3 2026).
# Every draft is From ken@volksswitch.org: three welcome emails once went out from another
# of Ken's accounts, so testers' replies went to the wrong place.
param(
    [Parameter(Mandatory = $true)][string]$Manifest,
    [string]$Account = 'ken@volksswitch.org'
)
$ErrorActionPreference = 'Stop'
$items = Get-Content -Raw -Encoding UTF8 $Manifest | ConvertFrom-Json

# (!) An attachment's file name and title are seen by the person it goes to, so our own
# tracking marks must never be in them (Ken, December 14 2026, after "F - Draft Speaker
# Connection announcement.docx" went into a draft to Sarah and Tami). Refused here, before
# any draft is made: a letter prefix ("F - "), a record ID (N5, T14, D4, P2, K1), a backup
# time stamp, or a sync-conflict copy. Rename the file (or a copy) and run again.
$trackingMarks = @(
    @{ re = '^[A-Z]{1,2}\s*-\s'; why = 'a letter prefix such as "F - "' },
    @{ re = '\b[NTDPK]\d{1,3}\b'; why = 'a beta record ID such as T14' },
    @{ re = '\d{4}-\d{2}-\d{2}_\d{6}'; why = 'a backup time stamp' },
    @{ re = '-Helix\d|\(\d\)\.\w+$'; why = 'a sync-conflict copy' }
)
function Get-TrackingMark([string]$text) {
    foreach ($t in $trackingMarks) { if ($text -match $t.re) { return $t.why } }
    return $null
}
function Get-DocTitle([string]$path) {
    if ($path -notmatch '\.(docx|xlsx|pptx)$') { return '' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($path)
    try {
        $e = $zip.GetEntry('docProps/core.xml')
        if (-not $e) { return '' }
        $r = New-Object IO.StreamReader($e.Open())
        $xml = $r.ReadToEnd(); $r.Close()
        $m = [regex]::Match($xml, '<dc:title>(.*?)</dc:title>')
        if ($m.Success) { return $m.Groups[1].Value } else { return '' }
    } finally { $zip.Dispose() }
}
foreach ($it in $items) {
    foreach ($f in @($it.attach | Where-Object { $_ })) {
        if (-not (Test-Path -LiteralPath $f)) { throw "No such file to attach: $f" }
        $leaf = Split-Path -Leaf $f
        $why = Get-TrackingMark $leaf
        if ($why) { throw "The attachment's file name has $why in it: $leaf" }
        $title = Get-DocTitle $f
        $why = Get-TrackingMark $title
        if ($why) { throw "The attachment's title has $why in it: $leaf (title: $title)" }
    }
}
$ol = New-Object -ComObject Outlook.Application
$ns = $ol.GetNamespace('MAPI')
$acct = $ns.Accounts | Where-Object { $_.SmtpAddress -eq $Account }
if (-not $acct) { throw "Outlook has no account for $Account." }
$store = $acct.DeliveryStore
$drafts = $store.GetDefaultFolder(16)          # olFolderDrafts

foreach ($it in $items) {
    if ($it.replyTo) {
        $m = $ns.GetItemFromID($it.replyTo, $store.StoreID).Reply()
    } else {
        if (-not $it.subject) { throw "A new message needs a subject: $($it.to)" }
        # Made inside this account's Drafts, so it belongs to this account. One made with
        # CreateItem belongs to the default account and refuses to be changed afterward.
        $m = $drafts.Items.Add(0)              # olMailItem
        $m.Subject = $it.subject
    }
    # Replying to a message Ken sent would address it to Ken, so always set the address.
    while ($m.Recipients.Count) { $m.Recipients.Remove(1) }
    $m.To = $it.to
    # A tester's helper is copied whenever the tester asked for that. noCopy is for an email
    # that is only for the person it goes to, such as a decline.
    $cc = @($it.cc | Where-Object { $_ })
    if (-not $it.noCopy) {
        $helper = & python (Join-Path $PSScriptRoot 'helper_of.py') $it.to
        if ($LASTEXITCODE) { throw "Could not tell whether to copy a helper: $($it.to)" }
        if ($helper -and ("$($it.to);$($it.cc)" -notlike "*$helper*")) { $cc += $helper }
    }
    if ($cc) { $m.CC = $cc -join '; ' }
    $already = @($drafts.Items | Where-Object { $_.Class -eq 43 -and $_.Subject -eq $m.Subject -and $_.To -like "*$($it.to)*" })
    if ($already.Count) { "Skipped, a draft is already there: $($it.to)"; $m.Close(1); continue }
    # A reply to a message in this account normally already goes out from it. Where it does
    # not, set it, and stop if that fails: a draft from the wrong account is worse than none.
    if (-not $m.SendUsingAccount -or $m.SendUsingAccount.SmtpAddress -ne $Account) {
        [void][System.__ComObject].InvokeMember('SendUsingAccount',
            [System.Reflection.BindingFlags]::SetProperty, $null, $m, [object[]]@($acct.PSObject.BaseObject))
        if ($m.SendUsingAccount.SmtpAddress -ne $Account) { throw "Outlook would not send this from $Account." }
    }
    if ($it.html) {
        $m.BodyFormat = 2                      # olFormatHTML
        $m.HTMLBody = $it.html
        if ($it.attach) { [void]$m.Attachments.Add($it.attach) }
        $m.Save()
        "Draft saved in $($drafts.FolderPath): $($m.To) | $($m.Subject)"
        continue
    }
    $p = 'margin:0 0 10.0pt 0;font-family:Arial,sans-serif;font-size:11.0pt;line-height:115%'
    $html = -join ($it.paragraphs | ForEach-Object {
        "<p style=`"$p`">" + ([Net.WebUtility]::HtmlEncode($_) -replace "`n", '<br>') + '</p>' })
    $body = $m.HTMLBody
    $lastPara = "$(@($it.paragraphs)[-1])".Trim()
    $outlookSigned = $body -match '_MailAutoSig|id="?Signature'
    if (-not $outlookSigned -and $lastPara -notmatch '^Thanks') {
        $html += "<p style=`"$p`">Thanks,<br>Ken</p>"
    }
    # Outlook's signature (December 14 2026: it now adds "Thanks, Ken" itself) comes with two
    # empty lines above it. With our text put above those, the draft had two blank lines before
    # the sign-off (Ken). Drop them: our last paragraph's own spacing is the one blank line.
    if ($outlookSigned) {
        $body = [regex]::Replace($body,
            '(?is)(<div class=WordSection1>)((?:\s*<p class=MsoNormal>(?:(?!</p>).)*?&nbsp;(?:(?!</p>).)*?</p>)+)(\s*<div>\s*<p class=MsoNormal><a name="_MailAutoSig")',
            '$1$3')
    }
    $at = [regex]::Match($body, '(?i)<body[^>]*>')
    $m.HTMLBody = if ($at.Success) { $body.Insert($at.Index + $at.Length, $html) } else { $html + $body }
    # attach may be one path or a list. A missing file stops the run rather than leaving a
    # draft that says "attached" with nothing attached.
    foreach ($f in @($it.attach | Where-Object { $_ })) {
        if (-not (Test-Path -LiteralPath $f)) { $m.Close(1); throw "No such file to attach: $f" }
        [void]$m.Attachments.Add($f)
    }
    $m.Save()
    if ($m.Parent.EntryID -ne $drafts.EntryID) { $m = $m.Move($drafts) }
    "Draft saved in $($drafts.FolderPath): $($m.To) | $($m.Subject)"
}

# Writes unsent Outlook messages (.msg) from a JSON list made by make-beta-emails.py.
# Each entry: { path, subject, html, attach, from }. Needs classic Outlook installed.
#
# "from" is the address for the From box. If Outlook has an account with that
# address, the message is set to send through it; the address is also stamped as
# the sender so the From box shows it when the saved .msg is opened.
param([Parameter(Mandatory = $true)][string]$Manifest)

$items = Get-Content -Raw -Encoding UTF8 $Manifest | ConvertFrom-Json
$ol = New-Object -ComObject Outlook.Application
foreach ($it in $items) {
    $m = $ol.CreateItem(0)                 # olMailItem
    $m.Subject = $it.subject
    $m.BodyFormat = 2                      # olFormatHTML
    $m.HTMLBody = $it.html
    if ($it.from) {
        $acct = $null
        foreach ($a in $ol.Session.Accounts) {
            if ($a.SmtpAddress -eq $it.from) { $acct = $a; break }
        }
        if ($acct) {
            # A plain assignment can fail from PowerShell with a type mismatch.
            [void][System.__ComObject].InvokeMember('SendUsingAccount',
                [System.Reflection.BindingFlags]::SetProperty, $null, $m, @($acct))
        } else {
            Write-Warning "No Outlook account for $($it.from); setting the From box only."
        }
        $m.SentOnBehalfOfName = $it.from
    }
    if ($it.attach) { [void]$m.Attachments.Add($it.attach) }
    $m.SaveAs($it.path, 9)                 # olMSGUnicode
    $m.Close(1)                            # olDiscard: nothing is left in Drafts
    Write-Output $it.path
}

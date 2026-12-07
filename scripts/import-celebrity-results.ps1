param(
    [Parameter(Mandatory = $true)][string]$WorkbookPath,
    [Parameter(Mandatory = $true)][string]$SourceWorkbook,
    [Parameter(Mandatory = $true)][string]$VerifiedBackup
)

$ErrorActionPreference = 'Stop'

function Get-CelebrityTable($book, [string]$sheetName, [string]$tableName, [string[]]$headers) {
    $sheet = try { $book.Worksheets.Item($sheetName) } catch { $null }
    if ($sheet) {
        $table = $sheet.ListObjects.Item($tableName)
        $existing = for ($i = 1; $i -le $table.ListColumns.Count; $i++) { $table.ListColumns.Item($i).Name }
        if (($existing -join '|') -cne ($headers -join '|')) { throw "Unexpected schema in $sheetName." }
        return $table
    }
    $sheet = $book.Worksheets.Add([Type]::Missing, $book.Worksheets.Item($book.Worksheets.Count))
    $sheet.Name = $sheetName
    $sheet.Tab.Color = 6714115
    $headerRange = $sheet.Range($sheet.Cells.Item(1, 1), $sheet.Cells.Item(1, $headers.Count))
    [object[,]]$cells = [object[,]]::new(1, $headers.Count)
    for ($i = 0; $i -lt $headers.Count; $i++) { $cells[0, $i] = $headers[$i] }
    Set-RangeValues $headerRange $cells
    $table = $sheet.ListObjects.Add(1, $headerRange, [Type]::Missing, 1)
    $table.Name = $tableName
    $table.TableStyle = 'TableStyleMedium2'
    return $table
}

function Set-RangeValues($range, [object[,]]$cells) {
    [void]$range.GetType().InvokeMember('Value2', [Reflection.BindingFlags]::SetProperty, $null, $range, [object[]](,$cells))
}

function Get-TableHeaders($table) {
    $index = @{}
    for ($i = 1; $i -le $table.ListColumns.Count; $i++) { $index[$table.ListColumns.Item($i).Name] = $i }
    return $index
}

function Get-TableData($table) {
    if ($table.ListRows.Count -eq 0) { return @() }
    $names = Get-TableHeaders $table
    $cells = $table.DataBodyRange.Value2
    return @(for ($i = 1; $i -le $table.ListRows.Count; $i++) {
        $record = @{}
        foreach ($name in $names.Keys) { $record[$name] = $cells[$i, $names[$name]] }
        $record
    })
}

function Add-TableRecords($table, [Collections.Generic.List[hashtable]]$records, [string[]]$textHeaders) {
    if ($records.Count -eq 0) { return }
    $oldCount = $table.ListRows.Count
    $width = $table.ListColumns.Count
    $sheet = $table.Parent
    $table.Resize($sheet.Range($sheet.Cells.Item(1, 1), $sheet.Cells.Item(1 + $oldCount + $records.Count, $width)))
    $firstNew = $oldCount + 2
    $lastNew = $firstNew + $records.Count - 1
    $headers = Get-TableHeaders $table
    foreach ($name in $textHeaders) {
        $index = $headers[$name]
        $sheet.Range($sheet.Cells.Item($firstNew, $index), $sheet.Cells.Item($lastNew, $index)).NumberFormat = '@'
    }
    [object[,]]$cells = [object[,]]::new($records.Count, $width)
    for ($i = 0; $i -lt $records.Count; $i++) {
        foreach ($name in $records[$i].Keys) { $cells[$i, ($headers[$name] - 1)] = $records[$i][$name] }
    }
    Set-RangeValues ($sheet.Range($sheet.Cells.Item($firstNew, 1), $sheet.Cells.Item($lastNew, $width))) $cells
}

function Format-Columns($table, [hashtable]$formats) {
    foreach ($name in $formats.Keys) { $table.ListColumns.Item($name).Range.NumberFormat = $formats[$name] }
}

function Set-ComputedColumns($table, [hashtable]$formulas) {
    foreach ($name in $formulas.Keys) {
        $range = $table.ListColumns.Item($name).DataBodyRange
        if ($range) { $range.Formula2 = $formulas[$name] }
    }
}

function Get-SourceUrl([string]$formula) {
    if ($formula -notmatch '^=HYPERLINK\("(https://[^"]+)","[^"]+"\)$') { return '' }
    $url = $Matches[1]
    $uri = $null
    if ($url -match '\s|\\' -or -not [uri]::TryCreate($url, [UriKind]::Absolute, [ref]$uri) -or $uri.UserInfo) {
        throw 'The source workbook contains an invalid result or biography link.'
    }
    return $url
}

function Get-CelebrityId([string]$name) {
    $ascii = $name.Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}', ''
    $slug = $ascii.ToLowerInvariant() -replace "['\u2019]", '' -replace '[^a-z0-9]+', '-'
    if (-not $slug.Trim('-')) { throw 'A celebrity name cannot form a usable ID.' }
    return 'celeb-' + $slug.Trim('-')
}

function Get-RaceImportKey($row) {
    return ConvertTo-Json -Compress -InputObject @(
        [string]$row['Athlete ID'], $row['Date of Race'], [string]$row['Distance'], [string]$row['Event']
    )
}

function Verify-Person($previous, $next) {
    foreach ($field in @('Participant', 'DoB', 'Gender', 'Nationality')) {
        if ($previous[$field] -cne $next[$field]) {
            throw "Conflicting celebrity biography for $($next['Athlete ID']) in $field. Resolve it before importing."
        }
    }
}

function Use-CelebritySeed($source, $people, $races) {
    $table = $source.Worksheets.Item('Race times').ListObjects.Item('CelebrityRaceTimes')
    $header = Get-TableHeaders $table
    foreach ($name in @('Celebrity','Sex','Nationality','Known for','Date of birth','Distance','Race','Race date',
        'Finish time','Result link','Birth-date source','Fame era','Notes')) {
        if (-not $header.ContainsKey($name)) { throw "Source column is missing: $name" }
    }
    $values = $table.DataBodyRange.Value2
    $formulas = $table.DataBodyRange.Formula
    $peopleById = @{}
    $racesByKey = @{}
    foreach ($person in (Get-TableData $people)) { $peopleById.Add([string]$person['Athlete ID'], $person) }
    foreach ($race in (Get-TableData $races)) { $racesByKey.Add((Get-RaceImportKey $race), $race) }
    $newPeople = [Collections.Generic.List[hashtable]]::new()
    $newRaces = [Collections.Generic.List[hashtable]]::new()
    $distances = @{
        '1 mile' = '1 Mile'; '5 km' = '5 km'; '5 miles' = '5 Mile'; '5 mile' = '5 Mile'
        '10 km' = '10 km'; '10 miles' = '10 Mile'; '10 mile' = '10 Mile'
        'Half marathon' = 'Half Marathon'; 'Marathon' = 'Marathon'
    }
    $ready = 0
    for ($i = 1; $i -le $table.ListRows.Count; $i++) {
        $name = [string]$values[$i, $header['Celebrity']]
        $id = Get-CelebrityId $name
        $sex = [string]$values[$i, $header['Sex']]
        $dateOfBirth = $values[$i, $header['Date of birth']]
        $birthSource = Get-SourceUrl $formulas[$i, $header['Birth-date source']]
        $person = @{
            'Participant' = $name; 'Athlete ID' = $id; 'Dashboard Group' = 'Celebrity'; 'DoB' = $dateOfBirth
            'Gender' = $sex; 'ProfileStatus' = 'Active'; 'DOBStatus' = $(if ($dateOfBirth) { 'Sourced' } else { 'Unknown' })
            'Known For' = [string]$values[$i, $header['Known for']]; 'Nationality' = [string]$values[$i, $header['Nationality']]
            'Birth Source' = $birthSource; 'Fame Era' = [string]$values[$i, $header['Fame era']]
        }
        if ($peopleById.ContainsKey($id)) { Verify-Person $peopleById[$id] $person }
        else { $peopleById.Add($id, $person); $newPeople.Add($person) }

        $rawDistance = [string]$values[$i, $header['Distance']]
        $distance = $distances[$rawDistance]
        if (-not $distance) { throw "Unsupported distance on source row $($i + 5)." }
        $raceDate = $values[$i, $header['Race date']]
        $time = $values[$i, $header['Finish time']]
        $event = [string]$values[$i, $header['Race']]
        $sourceUrl = Get-SourceUrl $formulas[$i, $header['Result link']]
        $note = [string]$values[$i, $header['Notes']]
        $course = if ($event -match 'parkrun') { 'Timed parkrun' } elseif ($event -match 'cross country') { 'Cross-country' } else { '' }
        $holding = $note -match 'could not be verified|could not be tied|unconfirmed|seconds could not be verified'
        $state = if ($dateOfBirth -and $birthSource -and $raceDate -and $time -and $sourceUrl -and $event -and
            $sex -in @('Male','Female') -and -not $holding -and $raceDate -gt $dateOfBirth) { 'Ready' } else { 'Review' }
        if ($state -eq 'Ready') { $ready++ }
        $race = @{
            'Athlete ID' = $id; 'Distance' = $distance; 'Date of Race' = $raceDate; 'Event' = $event; 'Time' = $time
            'Results Link' = $sourceUrl; 'Time Class' = 'Sourced'; 'League Status' = $state; 'Course Type' = $course
            'Notes' = $note
        }
        $key = Get-RaceImportKey $race
        if ($racesByKey.ContainsKey($key)) {
            if ($racesByKey[$key]['Time'] -ne $time) { throw "Conflicting finish time for $id at $event. Resolve it before importing." }
        } else {
            $racesByKey.Add($key, $race)
            $newRaces.Add($race)
        }
    }
    $personText = @('Participant','Athlete ID','Dashboard Group','ProfileStatus','DOBStatus','Gender','Known For','Nationality','Birth Source','Fame Era')
    $raceText = @('Athlete ID','Distance','Event','Results Link','Time Class','League Status','Course Type','Notes')
    Add-TableRecords $people $newPeople $personText
    Add-TableRecords $races $newRaces $raceText
    return [pscustomobject]@{ ParticipantsAdded = $newPeople.Count; RacesAdded = $newRaces.Count
        SourceRows = $table.ListRows.Count; SourceRowsReady = $ready }
}

function Update-CelebrityCalculations($book, $people, $races) {
    Format-Columns $people @{ 'DoB' = 'dd mmm yyyy'; 'Age now' = '0.00' }
    Format-Columns $races @{ 'Date of Race' = 'dd mmm yyyy'; 'Race Year' = '0'; 'DOB' = 'dd mmm yyyy'; 'Age on Day' = '0'
        'YearsSinceResult' = '0.00'; 'Time' = '[h]:mm:ss.000'; 'Time Seconds' = '0.000'; 'Age Factor' = '0.0000'
        'OC' = '0.000'; 'AG OC' = '0.000'; 'Age Graded Score' = '0.00%' }

    Set-ComputedColumns $people @{ 'Age now' = '=IF([@DoB]>0,(TODAY()-[@DoB])/365.25,"")' }
    Set-ComputedColumns $races @{
        'Participant' = '=XLOOKUP([@[Athlete ID]],tbCelebrityParticipants[Athlete ID],tbCelebrityParticipants[Participant],"")'
        'YearsSinceResult' = '=IF([@[Date of Race]]>0,DATEDIF([@[Date of Race]],TODAY(),"D")/365.25,"")'
        'Race Year' = '=IF([@[Date of Race]]>0,YEAR([@[Date of Race]]),"")'
        'Profile Active' = '=XLOOKUP([@[Athlete ID]],tbCelebrityParticipants[Athlete ID],tbCelebrityParticipants[ProfileStatus],"")="Active"'
        'Within 12 Months' = '=AND([@[Date of Race]]>TODAY()-365,[@[Date of Race]]<=TODAY())'
        'DOB' = '=LET(v,XLOOKUP([@[Athlete ID]],tbCelebrityParticipants[Athlete ID],tbCelebrityParticipants[DoB],0),IF(v>0,v,""))'
        'Sex' = '=XLOOKUP([@[Athlete ID]],tbCelebrityParticipants[Athlete ID],tbCelebrityParticipants[Gender],"")'
        'Age on Day' = '=IF(AND(ISNUMBER([@DOB]),[@[Date of Race]]>[@DOB]),DATEDIF([@DOB],[@[Date of Race]],"Y"),"")'
        'SexAgeEvent' = '=IF(AND(ISNUMBER([@[Age on Day]]),[@Sex]<>""),LEFT([@Sex],1)&[@[Age on Day]]&"|"&IF([@Distance]="Half Marathon","H. Mar",[@Distance]),"")'
        'Time Seconds' = '=IF([@Time]>0,[@Time]*86400,"")'
        'Age Factor' = '=IF([@SexAgeEvent]="","",IFERROR(1*XLOOKUP([@SexAgeEvent],tbAgeFactorsCombined[SexAgeEvent],tbAgeFactorsCombined[Factor]),""))'
        'OC' = '=IF([@Sex]="","",IFERROR(1*XLOOKUP(LEFT([@Sex],1)&"|"&IF([@Distance]="Half Marathon","H. Mar",[@Distance]),tbOCRecordsCombined[SexEvent],tbOCRecordsCombined[OC sec]),""))'
        'AG OC' = '=IF(AND(ISNUMBER([@OC]),ISNUMBER([@[Age Factor]])),[@OC]/[@[Age Factor]],"")'
        'Age Graded Score' = '=IF(AND(ISNUMBER([@[AG OC]]),ISNUMBER([@[Time Seconds]])),[@[AG OC]]/[@[Time Seconds]],"")'
        'Age Graded Category' = '=IF(ISNUMBER([@[Age Graded Score]]),XLOOKUP([@[Age Graded Score]],tbStandards[To],tbStandards[Class],"",1),"")'
        'Lifetime PB' = '=AND([@[Profile Active]],[@[League Status]]="Ready",ISNUMBER([@[Age Graded Score]]),[@[Age Graded Score]]=MAXIFS([Age Graded Score],[Athlete ID],[@[Athlete ID]],[League Status],"Ready"))'
        'Best 12m' = '=AND([@[Profile Active]],[@[League Status]]="Ready",[@[Within 12 Months]],ISNUMBER([@[Age Graded Score]]),[@[Age Graded Score]]=MAXIFS([Age Graded Score],[Athlete ID],[@[Athlete ID]],[League Status],"Ready",[Within 12 Months],TRUE))'
    }

    [void]$people.Parent.UsedRange.Columns.AutoFit()
    [void]$races.Parent.UsedRange.Columns.AutoFit()
    foreach ($layout in @(
        @{ Table = $people; Widths = @{ 'Known For' = 52; 'Birth Source' = 35 } }
        @{ Table = $races; Widths = @{ 'Results Link' = 35; 'Event' = 39; 'Notes' = 48 } }
    )) {
        foreach ($name in $layout.Widths.Keys) {
            $columnRange = $layout.Table.ListColumns.Item($name).Range
            $columnRange.ColumnWidth = $layout.Widths[$name]
        }
    }
    $people.Parent.Calculate()
    $races.Parent.Calculate()
}

$workbookPathResolved = (Resolve-Path -LiteralPath $WorkbookPath).ProviderPath
$backupPathResolved = (Resolve-Path -LiteralPath $VerifiedBackup).ProviderPath
$sourcePathResolved = (Resolve-Path -LiteralPath $SourceWorkbook).ProviderPath
if ($workbookPathResolved -eq $backupPathResolved -or $workbookPathResolved -eq $sourcePathResolved -or
    [IO.Path]::GetExtension($workbookPathResolved) -ne '.xlsm' -or (Get-Item -LiteralPath $backupPathResolved).Length -lt 1) {
    throw 'Use an editable private XLSM candidate and a separate verified backup.'
}
$repoPrefix = ([IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\') + '\')
if (@($workbookPathResolved,$backupPathResolved) | Where-Object { $_.StartsWith($repoPrefix, [StringComparison]::OrdinalIgnoreCase) }) {
    throw 'Keep the candidate and its backup outside the repository.'
}
$excel = $null
$book = $null
$source = $null
try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    $excel.EnableEvents = $false
    $excel.AutomationSecurity = 3
    $book = $excel.Workbooks.Open($workbookPathResolved, 0, $false)
    if ($book.ReadOnly) { throw 'The private candidate opened read-only. Close it before importing.' }
    $source = $excel.Workbooks.Open($sourcePathResolved, 0, $true)
    $personHeaders = @('Participant','Athlete ID','Dashboard Group','DoB','ProfileStatus','DOBStatus','Age now','Gender',
        'Permission?','Known For','Nationality','Birth Source','Fame Era')
    $raceHeaders = @('Participant','Athlete ID','Date of Race','YearsSinceResult','Event','Race Year','Profile Active',
        'Within 12 Months','Time Class','DOB','Sex','Age on Day','Distance','SexAgeEvent','Time','Time Seconds','Age Factor',
        'OC','AG OC','Age Graded Score','Age Graded Category','Lifetime PB','Best 12m','Results Link',
        'League Status','Course Type','Notes')
    $people = Get-CelebrityTable $book 'Celebrity Participants' 'tbCelebrityParticipants' $personHeaders
    $races = Get-CelebrityTable $book 'Celebrity Races' 'tbCelebrityRaces' $raceHeaders
    $report = Use-CelebritySeed $source $people $races
    Update-CelebrityCalculations $book $people $races
    $report | Add-Member -NotePropertyName Participants -NotePropertyValue $people.ListRows.Count
    $report | Add-Member -NotePropertyName Races -NotePropertyValue $races.ListRows.Count
    $book.Save()
    $report | ConvertTo-Json -Compress
} finally {
    if ($source) { $source.Close($false) }
    if ($book) { $book.Close($false) }
    if ($excel) { $excel.Quit() }
}

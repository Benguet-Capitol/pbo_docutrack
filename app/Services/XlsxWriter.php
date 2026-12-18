<?php

namespace App\Services;

use RuntimeException;
use ZipArchive;

/**
 * A plain Excel workbook (.xlsx) of one sheet: a title, the date it was made, then a table with bold headers, frozen
 * under the header row and with filters on. Built with ZipArchive (as LeaveFormExporter), so no spreadsheet library.
 * Text is written as text (inline strings), so a value starting with "=" is never read as a formula.
 */
class XlsxWriter
{
    /** Most rows one export may hold */
    public const MAX_ROWS = 20000;

    /**
     * @param  list<string>  $headers
     * @param  list<list<string|int|float|null>>  $rows
     * @return string  path of the temporary .xlsx file (the caller deletes it)
     */
    public static function build(string $title, array $headers, array $rows, ?string $subtitle = null): string
    {
        $path = tempnam(sys_get_temp_dir(), 'xlsx');
        $zip = new ZipArchive();
        if ($zip->open($path, ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Could not create the Excel file.');
        }

        $zip->addFromString('[Content_Types].xml', self::contentTypes());
        $zip->addFromString('_rels/.rels', self::rootRels());
        $zip->addFromString('xl/workbook.xml', self::workbook($title));
        $zip->addFromString('xl/_rels/workbook.xml.rels', self::workbookRels());
        $zip->addFromString('xl/styles.xml', self::styles());
        $zip->addFromString('xl/worksheets/sheet1.xml', self::sheet($title, $subtitle, $headers, $rows));
        $zip->close();

        return $path;
    }

    private static function sheet(string $title, ?string $subtitle, array $headers, array $rows): string
    {
        $columns = max(1, count($headers));
        $headerRow = 4;
        $lastRow = $headerRow + count($rows);
        $lastCol = self::col($columns - 1);

        // Column widths from the longest value (capped), so the sheet reads well when opened
        $widths = array_map(fn ($h) => mb_strlen((string) $h), $headers);
        foreach (array_slice($rows, 0, 500) as $row) {
            foreach (array_values($row) as $i => $value) {
                $widths[$i] = max($widths[$i] ?? 0, mb_strlen((string) $value));
            }
        }
        $cols = '';
        foreach (array_slice($widths, 0, $columns) as $i => $width) {
            $cols .= sprintf('<col min="%1$d" max="%1$d" width="%2$d" customWidth="1"/>', $i + 1, min(60, max(10, $width + 2)));
        }

        $xml = '';
        $xml .= '<row r="1">' . self::cell('A1', $title, 1) . '</row>';
        $xml .= '<row r="2">' . self::cell('A2', $subtitle ?? ('Generated ' . now()->format('F j, Y g:i A')), 2) . '</row>';

        $cells = '';
        foreach (array_values($headers) as $i => $header) {
            $cells .= self::cell(self::col($i) . $headerRow, $header, 3);
        }
        $xml .= "<row r=\"{$headerRow}\">{$cells}</row>";

        foreach (array_values($rows) as $r => $row) {
            $n = $headerRow + 1 + $r;
            $cells = '';
            foreach (array_slice(array_values($row), 0, $columns) as $i => $value) {
                $cells .= self::cell(self::col($i) . $n, $value, 4);
            }
            $xml .= "<row r=\"{$n}\">{$cells}</row>";
        }

        $filter = $rows ? "<autoFilter ref=\"A{$headerRow}:{$lastCol}{$lastRow}\"/>" : '';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' . $headerRow . '" topLeftCell="A' . ($headerRow + 1) . '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
            . "<cols>{$cols}</cols>"
            . "<sheetData>{$xml}</sheetData>"
            . $filter
            . '<pageSetup orientation="landscape"/>'
            . '</worksheet>';
    }

    /** One cell: numbers as numbers, everything else as text */
    private static function cell(string $ref, string|int|float|bool|null $value, int $style): string
    {
        if ($value === null || $value === '') {
            return "<c r=\"{$ref}\" s=\"{$style}\"/>";
        }
        if (is_int($value) || is_float($value)) {
            return "<c r=\"{$ref}\" s=\"{$style}\"><v>{$value}</v></c>";
        }

        return "<c r=\"{$ref}\" s=\"{$style}\" t=\"inlineStr\"><is><t xml:space=\"preserve\">" . self::text((string) $value) . '</t></is></c>';
    }

    /** XML-safe text, without the control characters Excel refuses */
    private static function text(string $value): string
    {
        $value = preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}]/u', '', $value) ?? '';

        return htmlspecialchars(mb_substr($value, 0, 32000), ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    /** 0 → A, 25 → Z, 26 → AA */
    private static function col(int $index): string
    {
        $name = '';
        for ($i = $index + 1; $i > 0; $i = intdiv($i - 1, 26)) {
            $name = chr(65 + ($i - 1) % 26) . $name;
        }

        return $name;
    }

    private static function workbook(string $title): string
    {
        // A sheet name: at most 31 characters, none of : \ / ? * [ ]
        $name = self::text(mb_substr(trim(preg_replace('/[:\\\\\/?*\[\]]/', ' ', $title)) ?: 'Sheet1', 0, 31));

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . "<sheets><sheet name=\"{$name}\" sheetId=\"1\" r:id=\"rId1\"/></sheets></workbook>";
    }

    private static function styles(): string
    {
        // 0 default · 1 title · 2 subtitle · 3 header · 4 data (wrapped, top-aligned)
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . '<fonts count="4">'
            . '<font><sz val="10"/><name val="Arial"/></font>'
            . '<font><b/><sz val="14"/><name val="Arial"/></font>'
            . '<font><i/><sz val="9"/><color rgb="FF6B7280"/><name val="Arial"/></font>'
            . '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>'
            . '</fonts>'
            . '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FF059669"/><bgColor indexed="64"/></patternFill></fill></fills>'
            . '<borders count="2"><border/><border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right><top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FFD1D5DB"/></bottom></border></borders>'
            . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
            . '<cellXfs count="5">'
            . '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
            . '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
            . '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
            . '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'
            . '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
            . '</cellXfs></styleSheet>';
    }

    private static function contentTypes(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            . '<Default Extension="xml" ContentType="application/xml"/>'
            . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            . '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            . '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            . '</Types>';
    }

    private static function rootRels(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            . '</Relationships>';
    }

    private static function workbookRels(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            . '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            . '</Relationships>';
    }
}

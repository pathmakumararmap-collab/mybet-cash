import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { strToU8, zipSync } from 'fflate';
import { Platform } from 'react-native';

import type { Transaction } from '@/api';
import type { T } from '@/i18n';

import { date, time } from './format';

type Row = (string | number)[];

function rowsFor(t: T, list: Transaction[], isSub = false): { header: string[]; rows: Row[] } {
  const typeName: Record<Transaction['type'], string> = {
    deposit: t('f_dep'),
    withdrawal: t('f_wd'),
    topup: t('f_top'),
    to_wm: t('f_wm'),
  };
  return {
    header: [t('col_no'), t('col_type'), t('col_detail'), t('col_amount'), t('col_date'), t('col_time')],
    rows: list.map((x) => [
      x.id,
      typeName[x.type],
      x.gameId ?? (x.type === 'topup' ? (isSub ? t('tx_topup_sub') : t('tx_topup')) : t('tx_to_wm')),
      x.amount,
      date(x.createdAt),
      time(x.createdAt),
    ]),
  };
}

function csv(header: string[], rows: Row[]) {
  const cell = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens Sinhala text correctly
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A minimal, valid .xlsx workbook with one sheet. */
function xlsx(header: string[], rows: Row[]): Uint8Array {
  const col = (i: number) => String.fromCharCode(65 + i);
  const cell = (v: string | number, ref: string) =>
    typeof v === 'number'
      ? `<c r="${ref}"><v>${v}</v></c>`
      : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  const sheetRows = [header, ...rows]
    .map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => cell(v, `${col(ci)}${ri + 1}`)).join('')}</row>`)
    .join('');
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    ),
    '_rels/.rels': strToU8(
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    'xl/workbook.xml': strToU8(
      `${head}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Transactions" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    ),
    'xl/worksheets/sheet1.xml': strToU8(
      `${head}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`,
    ),
  };
  return zipSync(files);
}

export function buildExport(t: T, list: Transaction[], format: 'csv' | 'xlsx', isSub = false) {
  const { header, rows } = rowsFor(t, list, isSub);
  return format === 'csv' ? strToU8(csv(header, rows)) : xlsx(header, rows);
}

const MIME = {
  csv: 'text/csv',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

/** Saves the list to a file and opens the phone's share sheet (WhatsApp, Drive, email…). */
export async function shareExport(t: T, list: Transaction[], format: 'csv' | 'xlsx', name: string, isSub = false) {
  const bytes = buildExport(t, list, format, isSub);
  const fileName = `${name}.${format}`;

  if (Platform.OS === 'web') {
    const copy = new Uint8Array(bytes);
    const url = URL.createObjectURL(new Blob([copy.buffer], { type: MIME[format] }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(bytes);
  await Sharing.shareAsync(file.uri, { mimeType: MIME[format], dialogTitle: fileName });
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IjinRecord, AgendaRecord, SaprasRecord } from '../types';

export const GOOGLE_SHEETS_URLS = {
  ijin: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTL84feq6rHmX5dTfL-U-OwPFFskzby91QzICwjIEoh5EIAmufkv89ejAdgz57JDpSLFnfyXuaWdAih/pub?gid=0&single=true&output=csv',
  agenda: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSOw2LDCzsgwVLGERfgED80ogu8ZK5mX-9fiiTOpbasRYs5BrszwywEYL3ss2SowpLAnfp_lsViypXj/pub?gid=0&single=true&output=csv',
  sapras: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRuyMw_JAWVEkHSNjgzua-yyYTPoJSVBdzqjWMfmaNeZ5mGix_e_kVgQVz3oScw18j9zrWwDUw-Gep1/pub?gid=0&single=true&output=csv'
};

export const INDON_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Robustly parses a date string in various Indonesian, English, or absolute formats.
 * Prioritizes Indonesian format DD/MM/YYYY.
 */
export function parseDateString(str: any, isEnglish?: boolean): Date | null {
  if (!str) return null;
  const s = String(str).trim();
  if (!s) return null;

  // Check if first part of the date is a 4-digit year (YYYY-MM-DD)
  const isYearFirst = /^\d{4}/.test(s);
  if (isYearFirst) {
    // Parse as YYYY-MM-DD
    const ymdPattern = /^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})(?:\b|[\sT](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/;
    const m = s.match(ymdPattern);
    if (m) {
      const year = parseInt(m[1], 10);
      const month = parseInt(m[2], 10);
      const day = parseInt(m[3], 10);
      const hour = m[4] ? parseInt(m[4], 10) : 0;
      const minute = m[5] ? parseInt(m[5], 10) : 0;
      const second = m[6] ? parseInt(m[6], 10) : 0;
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
        const d = new Date(year, month - 1, day, hour, minute, second);
        if (!isNaN(d.getTime())) return d;
      }
    }
  } else {
    // Parse as DD-MM-YYYY or MM-DD-YYYY depending on isEnglish flag
    const dmyPattern = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})(?:\b|[\sT](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/;
    const m = s.match(dmyPattern);
    if (m) {
      let day = parseInt(m[1], 10);
      let month = parseInt(m[2], 10);
      if (isEnglish) {
        month = parseInt(m[1], 10);
        day = parseInt(m[2], 10);
      }
      let year = parseInt(m[3], 10);
      if (year < 100) {
        year += 2000;
      }
      const hour = m[4] ? parseInt(m[4], 10) : 0;
      const minute = m[5] ? parseInt(m[5], 10) : 0;
      const second = m[6] ? parseInt(m[6], 10) : 0;
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
        const d = new Date(year, month - 1, day, hour, minute, second);
        if (!isNaN(d.getTime())) return d;
      }
    }
  }

  // Indonesian Textual Date parsing, e.g. "12 Januari 2026" or "Selasa, 15 April 2026"
  const cleanStr = s.toLowerCase();
  const indonMonthsLower = INDON_MONTHS.map(m => m.toLowerCase());
  const shortMonths = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu/agt', 'sep', 'okt', 'nov', 'des'];

  for (let m = 0; m < 12; m++) {
    const isFullMatch = cleanStr.includes(indonMonthsLower[m]);
    const isShortMatch = cleanStr.includes(shortMonths[m].split('/')[0]) || 
                         (shortMonths[m].includes('/') && cleanStr.includes(shortMonths[m].split('/')[1]));
                         
    if (isFullMatch || isShortMatch) {
      const numbers = cleanStr.match(/\d+/g);
      if (numbers && numbers.length >= 2) {
        // Usually day is the first number, year is the second (or last) 4-digit number
        const day = parseInt(numbers[0], 10);
        const yearMatch = numbers.find(num => num.length === 4);
        if (yearMatch && day <= 31) {
          const year = parseInt(yearMatch, 10);
          const d = new Date(year, m, day);
          if (!isNaN(d.getTime())) return d;
        }
      }
      break;
    }
  }

  // Fallback to standard javascript parses if needed
  const dFallback = new Date(s);
  if (!isNaN(dFallback.getTime())) {
    return dFallback;
  }

  return null;
}

export function formatIndonDate(date: Date | null): string {
  if (!date) return '-';
  const day = date.getDate();
  const month = INDON_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Fuzzy matches original keys in a record object to output standard fields
 */
function findValueByKeywords(record: Record<string, any>, keywords: string[], fallbackIndex = -1): string {
  const keys = Object.keys(record);
  for (const keyword of keywords) {
    const foundKey = keys.find(k => k.toLowerCase().replace(/[\s\_\-\/]/g, '').includes(keyword));
    if (foundKey) {
      return String(record[foundKey] ?? '').trim();
    }
  }
  
  // Fallback to absolute index if provided
  if (fallbackIndex >= 0 && fallbackIndex < keys.length) {
    return String(record[keys[fallbackIndex]] ?? '').trim();
  }
  return '';
}

export function mapToIjinRecords(rawRows: Record<string, any>[]): IjinRecord[] {
  return rawRows.map((row, i) => {
    // Keywords for mappings
    const timestamp = findValueByKeywords(row, ['timestamp', 'waktuelapor', 'waktu'], 0);
    const dateStrRaw = findValueByKeywords(row, ['tanggal', 'tgl', 'hari'], 1);
    const name = findValueByKeywords(row, ['nama', 'siswa', 'pegawai', 'guru', 'person'], 2);
    const department = findValueByKeywords(row, ['kelas', 'bidang', 'jabatan', 'divisi', 'unit', 'prodi', 'jurusan', 'bagian'], 3) || 'Umum';
    const reason = findValueByKeywords(row, ['keperluan', 'alasan', 'perlu', 'notes', 'keterangan'], 4) || 'Pribadi';
    const dest = findValueByKeywords(row, ['tujuan', 'keperluan', 'destinasi', 'lokasi', 'tempat'], 5) || 'Luar';
    
    let categoryOut = findValueByKeywords(row, ['kategorikeluar', 'kategori', 'jenis', 'tipe', 'sifat'], 6) || 'Pribadi';
    if (categoryOut.includes(':') || /^\d+$/.test(categoryOut)) {
      const rLower = reason.toLowerCase();
      if (rLower.includes('dinas') || rLower.includes('tugas') || rLower.includes('rapat') || rLower.includes('studi') || rLower.includes('industri') || rLower.includes('kerja') || rLower.includes('mou') || rLower.includes('seminar') || rLower.includes('pelatihan') || rLower.includes('kurikulum')) {
        categoryOut = 'Dinas';
      } else if (rLower.includes('sakit') || rLower.includes('medis') || rLower.includes('dokter') || rLower.includes('klinik') || rLower.includes('puskesmas') || rLower.includes('rs') || rLower.includes('obat')) {
        categoryOut = 'Sakit';
      } else {
        categoryOut = 'Pribadi';
      }
    }

    const timeIn = findValueByKeywords(row, ['jamkembali', 'waktukembali', 'pukulkembali', 'selesaiejin', 'pulang', 'sampaijam'], 7) || 'Selesai';
    
    // Status can sometimes be 'Status' or 'Persetujuan' or empty
    let status = findValueByKeywords(row, ['status', 'persetujuan', 'approval', 'izin', 'keputusan', 'rekomendasi'], 8);
    if (!status) {
      status = 'Disetujui'; // Default fallback
    }

    const dateParsed = parseDateString(dateStrRaw || timestamp);
    const dateObj = dateParsed || new Date();
    
    return {
      id: `ijin-${i}`,
      timestamp,
      date: dateParsed,
      dateStr: formatIndonDate(dateParsed),
      monthStr: INDON_MONTHS[dateObj.getMonth()],
      monthIndex: dateObj.getMonth(),
      year: dateObj.getFullYear(),
      name: name || 'Tanpa Nama',
      department,
      reason,
      dest,
      categoryOut,
      timeIn,
      status: normalizeApprovalStatus(status),
      raw: row
    };
  });
}

export function mapToAgendaRecords(rawRows: Record<string, any>[]): AgendaRecord[] {
  return rawRows.map((row, i) => {
    const keys = Object.keys(row);
    const timestamp = findValueByKeywords(row, ['timestamp', 'waktu'], 0);
    
    // Ensure we strictly lookup the "Tanggal Agenda" / event date column while avoiding "Tanggal Pengajuan"
    const dateKey = keys.find(k => {
      const kl = k.toLowerCase().replace(/[\s\_\-\/]/g, '');
      const hasDateKeyword = ['tanggalagenda', 'tanggalkegiatan', 'tanggal', 'tgl', 'hari', 'date'].some(kw => kl.includes(kw));
      const hasPengajuan = kl.includes('pengajuan');
      return hasDateKeyword && !hasPengajuan;
    });
    const dateStrRaw = dateKey ? String(row[dateKey] ?? '').trim() : findValueByKeywords(row, ['tanggalagenda', 'tanggalkegiatan', 'tanggal', 'tgl', 'hari', 'date'], 1);
    
    // Look for a key that contains event-related keywords but DOES NOT contain date-related terms.
    // This successfully prevents a column like "Hari/Tanggal Kegiatan" from being picked up as the event name
    // instead of the actual "Nama Kegiatan" or "Kegiatan" column.
    const eventKey = keys.find(k => {
      const kl = k.toLowerCase().replace(/[\s\_\-\/]/g, '');
      const hasEventKeyword = ['kegiatan', 'acara', 'agenda', 'buku', 'perihal', 'namakegiatan'].some(kw => kl.includes(kw));
      const hasDateKeyword = ['tanggal', 'tgl', 'hari', 'date'].some(kw => kl.includes(kw));
      return hasEventKeyword && !hasDateKeyword;
    });

    const event = eventKey ? String(row[eventKey] ?? '').trim() : findValueByKeywords(row, ['kegiatan', 'acara', 'agenda', 'buku', 'perihal', 'namakegiatan'], 2);
    const room = findValueByKeywords(row, ['ruang', 'tempat', 'lokasi', 'aula', 'lab', 'kelas'], 3) || 'Ruang Rapat';
    const organizer = findValueByKeywords(row, ['penyelenggara', 'pemohon', 'pengusul', 'panitia', 'unit', 'nama', 'instansi'], 4) || 'Internal';
    const timeStart = findValueByKeywords(row, ['jammulai', 'waktumulai', 'pukulmulai', 'mulai', 'darijam', 'awal'], 5) || '08:00';
    const timeEnd = findValueByKeywords(row, ['jamselesai', 'waktuselesai', 'pukulselesai', 'selesai', 'sampaijam', 'akhir'], 6) || 'Selesai';
    
    let status = findValueByKeywords(row, ['status', 'persetujuan', 'keterangan', 'approval'], 7);
    if (!status) {
      status = 'Diagendakan';
    }

    const dateParsed = parseDateString(dateStrRaw || timestamp);
    const dateObj = dateParsed || new Date();

    return {
      id: `agenda-${i}`,
      timestamp,
      date: dateParsed,
      dateStr: formatIndonDate(dateParsed),
      monthStr: INDON_MONTHS[dateObj.getMonth()],
      monthIndex: dateObj.getMonth(),
      year: dateObj.getFullYear(),
      event: event || 'Kegiatan Kantor',
      room,
      organizer,
      timeStart,
      timeEnd,
      status: normalizeApprovalStatus(status, 'Diagendakan'),
      raw: row
    };
  });
}

export function mapToSaprasRecords(rawRows: Record<string, any>[]): SaprasRecord[] {
  return rawRows.map((row, i) => {
    const timestamp = findValueByKeywords(row, ['timestamp', 'waktu'], 0);
    const dateStrRaw = findValueByKeywords(row, ['tanggal', 'tgl', 'hari'], 1);
    const itemName = findValueByKeywords(row, ['barang', 'sarana', 'prasarana', 'alat', 'namabarang', 'asset'], 2);
    const qtyStr = findValueByKeywords(row, ['jumlah', 'qty', 'banyak', 'volume'], 3);
    const category = findValueByKeywords(row, ['kategori', 'jenis', 'kelompok', 'tipe', 'sifat'], 4) || 'Umum';
    
    let status = findValueByKeywords(row, ['status', 'kondisi', 'keterangan', 'persetujuan', 'tersedia'], 5);
    if (!status) {
      status = 'Tersedia';
    }
    
    const requester = findValueByKeywords(row, ['peminjam', 'pemohon', 'pengirim', 'pengguna', 'unit', 'nama', 'pj', 'penanggungjawab'], 6) || 'Gedung / Inventaris';
    const teknisi = findValueByKeywords(row, ['teknisi', 'pekerja', 'petugas'], -1) || 'Tidak Ada';

    const quantity = parseInt(qtyStr.replace(/[^\d]/g, ''), 10) || 1;
    const dateParsed = parseDateString(dateStrRaw || timestamp, true);
    const dateObj = dateParsed || new Date();

    return {
      id: `sapras-${i}`,
      timestamp,
      date: dateParsed,
      dateStr: formatIndonDate(dateParsed),
      monthStr: INDON_MONTHS[dateObj.getMonth()],
      monthIndex: dateObj.getMonth(),
      year: dateObj.getFullYear(),
      itemName: itemName || 'Barang Sarana',
      quantity,
      category,
      status: normalizeApprovalStatus(status, 'Tersedia'),
      requester,
      teknisi,
      raw: row
    };
  });
}

function normalizeApprovalStatus(status: string, defaultStatus = 'Disetujui'): string {
  const s = status.toLowerCase();
  
  if (s.includes('menunggu') || s.includes('pending') || s.includes('proses') || s.includes('belum') || s.includes('diajukan') || s.includes('antri')) {
    return 'Menunggu';
  }
  if (s.includes('setuju') || s.includes('disetujui') || s.includes('terima') || s.includes('diterima') || s.includes('acc') || s.includes('aktif') || s.includes('ok') || s.includes('sehat') || s.includes('baik') || s.includes('tersedia')) {
    return 'Disetujui';
  }
  if (s.includes('tolak') || s.includes('ditolak') || s.includes('batal') || s.includes('rusak') || s.includes('tidak')) {
    return 'Ditolak';
  }
  
  // Return formatted status
  return status.charAt(0).toUpperCase() + status.slice(1);
}

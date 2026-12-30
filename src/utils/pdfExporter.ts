/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TabType } from '../types';
import { INDON_MONTHS } from './dataMapper';

export interface ExportPdfOptions {
  tabType: TabType;
  records: any[];
  startDate?: string;
  endDate?: string;
  selectedCategory?: string;
  selectedName?: string;
  searchQuery?: string;
  syncSource?: 'sheet' | 'fallback';
}

interface TableHeaderDef {
  label: string;
  key: string;
}

interface KpiBox {
  label: string;
  value: string;
  sub: string;
  accent: [number, number, number];
}

function formatInputDateIndon(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(day) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${day} ${INDON_MONTHS[monthIdx]} ${year}`;
}

function resolveHeaders(data: any[], tabType: TabType): TableHeaderDef[] {
  if (data && data.length > 0 && data[0].raw) {
    const rawKeys = Object.keys(data[0].raw).filter(k => k && k.trim() !== '');
    if (rawKeys.length > 0) {
      return rawKeys.map(key => ({ label: key, key }));
    }
  }

  if (tabType === 'ijin') {
    return [
      { label: 'Timestamp', key: 'Timestamp' },
      { label: 'Tanggal', key: 'Tanggal' },
      { label: 'Nama', key: 'Nama' },
      { label: 'Kelas / Unit', key: 'Kelas / Unit' },
      { label: 'Keperluan', key: 'Keperluan' },
      { label: 'Tujuan', key: 'Tujuan' },
      { label: 'Kategori Keluar', key: 'Kategori Keluar' },
      { label: 'Jam Kembali', key: 'Jam Kembali' },
      { label: 'Status', key: 'Status' }
    ];
  }

  if (tabType === 'agenda') {
    return [
      { label: 'Timestamp', key: 'Timestamp' },
      { label: 'Tanggal Agenda', key: 'Tanggal Agenda' },
      { label: 'Nama Kegiatan', key: 'Nama Kegiatan' },
      { label: 'Ruangan', key: 'Ruangan' },
      { label: 'Penyelenggara', key: 'Penyelenggara' },
      { label: 'Waktu Mulai', key: 'Waktu Mulai' },
      { label: 'Waktu Selesai', key: 'Waktu Selesai' },
      { label: 'Status', key: 'Status' },
      { label: 'Tamu External', key: 'Tamu External' }
    ];
  }

  return [
    { label: 'Timestamp', key: 'Timestamp' },
    { label: 'Tanggal', key: 'Tanggal' },
    { label: 'Nama Barang', key: 'Nama Barang' },
    { label: 'Jumlah', key: 'Jumlah' },
    { label: 'Kategori', key: 'Kategori' },
    { label: 'Status', key: 'Status' },
    { label: 'Peminjam / PJ', key: 'Peminjam / PJ' },
    { label: 'Teknisi', key: 'Teknisi' }
  ];
}

function findTamuExternalColumn(raw: Record<string, any>): string | undefined {
  if (!raw) return undefined;
  return Object.keys(raw).find(k => {
    const kl = k.toLowerCase();
    return (
      (kl.includes('tamu') && kl.includes('ext')) ||
      (kl.includes('tamu') && kl.includes('eks')) ||
      kl.includes('external') ||
      kl.includes('eksternal') ||
      kl.includes('tamu')
    );
  });
}

function buildServiceSummary(
  tabType: TabType,
  records: any[]
): { kpis: KpiBox[]; detailStripLabel: string; detailStripText: string } {
  if (tabType === 'ijin') {
    let dinasCount = 0;
    let pribadiCount = 0;
    let sakitOrTkCount = 0;
    let approvedCount = 0;
    const catCounts: Record<string, number> = {};

    records.forEach(rec => {
      const cat = rec.categoryOut || 'Pribadi';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
      const catLower = cat.toLowerCase();
      if (catLower.includes('dinas') || catLower.includes('tugas')) {
        dinasCount++;
      } else if (catLower === 'pribadi') {
        pribadiCount++;
      } else {
        sakitOrTkCount++;
      }

      const s = (rec.status || '').toLowerCase();
      if (s === 'disetujui' || s === 'selesai' || s === 'ok') {
        approvedCount++;
      }
    });

    const catSummary = Object.entries(catCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}: ${v}`)
      .join('  |  ') || '-';

    return {
      kpis: [
        {
          label: 'TOTAL IJIN KELUAR',
          value: String(records.length),
          sub: `${approvedCount} Disetujui`,
          accent: [30, 41, 59]
        },
        {
          label: 'KATEGORI TUGAS / DINAS',
          value: String(dinasCount),
          sub: records.length ? `${((dinasCount / records.length) * 100).toFixed(0)}% dari total` : '0%',
          accent: [59, 130, 246]
        },
        {
          label: 'KATEGORI PRIBADI',
          value: String(pribadiCount),
          sub: records.length ? `${((pribadiCount / records.length) * 100).toFixed(0)}% dari total` : '0%',
          accent: [99, 102, 241]
        },
        {
          label: 'SAKIT / TANPA KET.',
          value: String(sakitOrTkCount),
          sub: records.length ? `${((sakitOrTkCount / records.length) * 100).toFixed(0)}% dari total` : '0%',
          accent: [244, 63, 94]
        }
      ],
      detailStripLabel: 'DISTRIBUSI KATEGORI KELUAR:',
      detailStripText: catSummary
    };
  }

  if (tabType === 'agenda') {
    const statusCounts: Record<string, number> = {};
    const roomCounts: Record<string, number> = {};
    let tamuExternalCount = 0;
    let selesaiOrArsip = 0;

    records.forEach(rec => {
      const s = rec.status || 'Diagendakan';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
      const sLower = s.toLowerCase();
      if (sLower === 'selesai' || sLower === 'arsip' || sLower === 'disetujui') {
        selesaiOrArsip++;
      }

      const room = rec.room || 'Ruang Rapat';
      roomCounts[room] = (roomCounts[room] || 0) + 1;

      const tamuCol = findTamuExternalColumn(rec.raw || rec);
      if (tamuCol) {
        const val = (rec.raw || rec)[tamuCol];
        if (val !== undefined && val !== null && val !== '') {
          const strVal = String(val).trim().toLowerCase();
          const num = parseInt(strVal.replace(/[^0-9]/g, ''), 10);
          if (!isNaN(num)) {
            if (num > 0) tamuExternalCount++;
          } else if (
            strVal &&
            strVal !== '-' &&
            strVal !== '0' &&
            strVal !== 'tidak' &&
            strVal !== 'no' &&
            strVal !== 'none'
          ) {
            tamuExternalCount++;
          }
        }
      }
    });

    const topRoomEntry = Object.entries(roomCounts).sort((a, b) => b[1] - a[1])[0];
    const statusSummary = Object.entries(statusCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}: ${v}`)
      .join('  |  ') || '-';

    return {
      kpis: [
        {
          label: 'TOTAL AGENDA KEGIATAN',
          value: String(records.length),
          sub: 'Total baris data terpilih',
          accent: [99, 102, 241]
        },
        {
          label: 'KEGIATAN TAMU EKSTERNAL',
          value: String(tamuExternalCount),
          sub: 'Agenda dengan tamu luar',
          accent: [16, 185, 129]
        },
        {
          label: 'SELESAI / ARSIP',
          value: String(selesaiOrArsip),
          sub: records.length ? `${((selesaiOrArsip / records.length) * 100).toFixed(0)}% terlaksana` : '0%',
          accent: [20, 184, 166]
        },
        {
          label: 'RUANGAN TERAKTIF',
          value: topRoomEntry ? topRoomEntry[0] : '-',
          sub: topRoomEntry ? `${topRoomEntry[1]} kegiatan` : 'Tidak ada data',
          accent: [245, 158, 11]
        }
      ],
      detailStripLabel: 'DISTRIBUSI STATUS AGENDA:',
      detailStripText: statusSummary
    };
  }

  // sapras
  let countLaporan = 0;
  let countKomponen = 0;
  let countK3 = 0;
  let countSelesai = 0;
  const teknisiCounts: Record<string, number> = {};

  records.forEach(rec => {
    const s = (rec.status || '').toLowerCase().trim();
    if (s.includes('laporan') || s.includes('lapor') || s === 'pengajuan' || s === 'baru') {
      countLaporan++;
    } else if (s.includes('komponen') || s.includes('penggantian') || s.includes('ganti') || s === 'rusak' || s === 'dipinjam') {
      countKomponen++;
    } else if (s.includes('k3') || s.includes('keselamatan') || s.includes('pihak k3')) {
      countK3++;
    } else if (s.includes('selesai') || s.includes('disetujui') || s === 'ok' || s === 'baik' || s === 'tuntas' || s === 'tersedia') {
      countSelesai++;
    } else {
      countLaporan++;
    }

    const tek = rec.teknisi || 'Tidak Ada';
    teknisiCounts[tek] = (teknisiCounts[tek] || 0) + 1;
  });

  const teknisiSummary = Object.entries(teknisiCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: ${v} tiket`)
    .join('  |  ') || '-';

  return {
    kpis: [
      {
        label: 'STATUS: LAPORAN',
        value: String(countLaporan),
        sub: `Dari ${records.length} total item`,
        accent: [71, 85, 105]
      },
      {
        label: 'BUTUH GANTI KOMPONEN',
        value: String(countKomponen),
        sub: 'Proses suku cadang',
        accent: [245, 158, 11]
      },
      {
        label: 'BUTUH PIHAK K3 / VENDOR',
        value: String(countK3),
        sub: 'Mendesak / K3 eksternal',
        accent: [244, 63, 94]
      },
      {
        label: 'SELESAI DIPERBAIKI',
        value: String(countSelesai),
        sub: records.length ? `${((countSelesai / records.length) * 100).toFixed(0)}% tuntas` : '0%',
        accent: [16, 185, 129]
      }
    ],
    detailStripLabel: 'DISTRIBUSI BEBAN KERJA TEKNISI:',
    detailStripText: teknisiSummary
  };
}

function getFallbackCellValue(row: any, key: string, tabType: TabType): string {
  if (row.raw && key in row.raw) {
    const keyLower = key.toLowerCase();
    if (
      keyLower === 'tanggal' ||
      keyLower === 'tgl' ||
      keyLower === 'date' ||
      keyLower.includes('tanggal') ||
      keyLower.includes('tgl')
    ) {
      return row.dateStr && row.dateStr !== '-' ? row.dateStr : String(row.raw[key] ?? '');
    }
    return String(row.raw[key] ?? '');
  }

  if (tabType === 'ijin') {
    const map: Record<string, string> = {
      Timestamp: row.timestamp || '-',
      Tanggal: row.dateStr || '-',
      Nama: row.name || '-',
      'Kelas / Unit': row.department || '-',
      Keperluan: row.reason || '-',
      Tujuan: row.dest || '-',
      'Kategori Keluar': row.categoryOut || '-',
      'Jam Kembali': row.timeIn || '-',
      Status: row.status || '-'
    };
    return map[key] ?? String(row[key] ?? '-');
  }

  if (tabType === 'agenda') {
    const map: Record<string, string> = {
      Timestamp: row.timestamp || '-',
      'Tanggal Agenda': row.dateStr || '-',
      'Nama Kegiatan': row.event || '-',
      Ruangan: row.room || '-',
      Penyelenggara: row.organizer || '-',
      'Waktu Mulai': row.timeStart || '-',
      'Waktu Selesai': row.timeEnd || '-',
      Status: row.status || '-',
      'Tamu External': row.raw?.['Tamu External'] ?? '-'
    };
    return map[key] ?? String(row[key] ?? '-');
  }

  const map: Record<string, string> = {
    Timestamp: row.timestamp || '-',
    Tanggal: row.dateStr || '-',
    'Nama Barang': row.itemName || '-',
    Jumlah: String(row.quantity ?? '-'),
    Kategori: row.category || '-',
    Status: row.status || '-',
    'Peminjam / PJ': row.requester || '-',
    Teknisi: row.teknisi || '-'
  };
  return map[key] ?? String(row[key] ?? '-');
}

export function exportServiceToPdf({
  tabType,
  records,
  startDate,
  endDate,
  selectedCategory,
  selectedName,
  searchQuery,
  syncSource
}: ExportPdfOptions): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 269mm

  const serviceMeta = {
    ijin: {
      title: 'LAPORAN LAYANAN IJIN KELUAR KANTOR',
      badge: 'IJIN KELUAR KANTOR',
      fileSlug: 'Ijin_Keluar_Kantor',
      categoryLabel: 'Kategori Keluar'
    },
    agenda: {
      title: 'LAPORAN LAYANAN AGENDA & RUANGAN',
      badge: 'AGENDA & RUANGAN',
      fileSlug: 'Agenda_dan_Ruangan',
      categoryLabel: 'Ruangan'
    },
    sapras: {
      title: 'LAPORAN LAYANAN SARANA & PRASARANA (SAPRAS)',
      badge: 'SAPRAS',
      fileSlug: 'Sarana_Prasarana',
      categoryLabel: 'Kategori Sapras'
    }
  }[tabType];

  // --- 1. Top Header Banner ---
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, pageWidth, 26, 'F');

  // Subtle accent stripe under banner
  doc.setFillColor(79, 70, 229); // indigo-600
  doc.rect(0, 26, pageWidth, 1.2, 'F');

  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('POLITEKNIK ATI MAKASSAR  •  SISTEM MONITORING LAYANAN TERPADU', marginX, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(serviceMeta.title, marginX, 17.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225); // slate-300
  const nowStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  doc.text(`Dicetak: ${nowStr}`, pageWidth - marginX, 10, { align: 'right' });
  doc.text(
    `Sumber Data: ${syncSource === 'fallback' ? 'Cache Lokal' : 'Google Sheets CSV'}`,
    pageWidth - marginX,
    15,
    { align: 'right' }
  );
  doc.text(`Total Record: ${records.length} Data`, pageWidth - marginX, 20, { align: 'right' });

  // --- 2. Active Filter Strip ---
  let cursorY = 32;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(marginX, cursorY, contentWidth, 11, 1.5, 1.5, 'FD');

  const periodText =
    startDate && endDate
      ? `${formatInputDateIndon(startDate)} s/d ${formatInputDateIndon(endDate)}`
      : startDate
        ? `Mulai ${formatInputDateIndon(startDate)}`
        : endDate
          ? `Sampai ${formatInputDateIndon(endDate)}`
          : 'Semua Waktu';

  const filterParts: string[] = [`Periode: ${periodText}`];
  if (selectedCategory && selectedCategory !== 'Semua') {
    filterParts.push(`${serviceMeta.categoryLabel}: ${selectedCategory}`);
  } else {
    filterParts.push(`${serviceMeta.categoryLabel}: Semua`);
  }
  if (tabType === 'ijin' && selectedName && selectedName !== 'Semua') {
    filterParts.push(`Pegawai: ${selectedName}`);
  }
  if (searchQuery && searchQuery.trim()) {
    filterParts.push(`Kata Kunci: "${searchQuery.trim()}"`);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('KRITERIA FILTER AKTIF:', marginX + 3.5, cursorY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(filterParts.join('    |    '), marginX + 3.5, cursorY + 8.5);

  // --- 3. KPI Summary Cards ---
  cursorY += 15;
  const { kpis, detailStripLabel, detailStripText } = buildServiceSummary(tabType, records);
  const gap = 4;
  const cardWidth = (contentWidth - gap * 3) / 4;
  const cardHeight = 19;

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (cardWidth + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

    // Left accent bar
    doc.setFillColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
    doc.rect(x + 1.5, cursorY + 2.5, 1.2, cardHeight - 5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 5, cursorY + 5.5, { maxWidth: cardWidth - 7 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(kpi.value.length > 14 ? 9.5 : 12.5);
    doc.setTextColor(15, 23, 42);
    const truncatedVal = kpi.value.length > 26 ? `${kpi.value.slice(0, 24)}...` : kpi.value;
    doc.text(truncatedVal, x + 5, cursorY + 12.2, { maxWidth: cardWidth - 7 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 5, cursorY + 16.5, { maxWidth: cardWidth - 7 });
  });

  // --- 4. Detail Summary Strip ---
  cursorY += cardHeight + 3.5;
  doc.setFillColor(241, 245, 249); // slate-100
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, contentWidth, 8, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(detailStripLabel, marginX + 3.5, cursorY + 5.1);

  const labelWidth = doc.getTextWidth(detailStripLabel) + 3;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(detailStripText, marginX + 3.5 + labelWidth, cursorY + 5.1, {
    maxWidth: contentWidth - labelWidth - 7
  });

  // --- 5. Main Data Table ---
  cursorY += 12;
  const headers = resolveHeaders(records, tabType);
  const tableHead = [['No', ...headers.map(h => h.label)]];
  const tableBody =
    records.length > 0
      ? records.map((row, idx) => [
          String(idx + 1),
          ...headers.map(h => getFallbackCellValue(row, h.key, tabType) || '-')
        ])
      : [['-', ...headers.map((_, i) => (i === 0 ? 'Tidak ada data yang sesuai filter' : ''))]];

  const statusColIndex =
    headers.findIndex(h => {
      const kl = h.key.toLowerCase();
      return kl === 'status' || kl === 'persetujuan' || kl === 'kondisi' || kl === 'keputusan';
    }) + 1; // +1 due to "No" column

  autoTable(doc, {
    startY: cursorY,
    head: tableHead,
    body: tableBody,
    margin: { left: marginX, right: marginX, bottom: 16 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: 2.3,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
      halign: 'left'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold' }
    },
    didParseCell: data => {
      if (data.section === 'body' && statusColIndex > 0 && data.column.index === statusColIndex) {
        const valLower = String(data.cell.raw || '').toLowerCase();
        data.cell.styles.fontStyle = 'bold';
        if (
          valLower.includes('disetujui') ||
          valLower.includes('selesai') ||
          valLower === 'ok' ||
          valLower === 'baik' ||
          valLower === 'tersedia'
        ) {
          data.cell.styles.textColor = [4, 120, 87]; // emerald-700
        } else if (
          valLower.includes('menunggu') ||
          valLower.includes('diagendakan') ||
          valLower.includes('pengajuan') ||
          valLower.includes('komponen')
        ) {
          data.cell.styles.textColor = [180, 83, 9]; // amber-700
        } else if (
          valLower.includes('ditolak') ||
          valLower.includes('batal') ||
          valLower.includes('k3') ||
          valLower.includes('rusak')
        ) {
          data.cell.styles.textColor = [190, 18, 60]; // rose-700
        }
      }
    }
  });

  // --- 6. Footer with Page Numbers across all pages ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Laporan ${serviceMeta.badge} • Politeknik ATI Makassar`,
      marginX,
      pageHeight - 6.5
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 6.5,
      { align: 'right' }
    );
  }

  const fileDate = new Date().toISOString().slice(0, 10);
  doc.save(`Laporan_${serviceMeta.fileSlug}_${fileDate}.pdf`);
}

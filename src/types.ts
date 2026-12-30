/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IjinRecord {
  id: string;
  timestamp: string;
  date: Date | null;
  dateStr: string;
  monthStr: string; // e.g. "Januari", "Februari", etc.
  monthIndex: number; // 0-based
  year: number;
  name: string;
  department: string; // e.g. Kelas / Bidang / Jabatan
  reason: string; // Keperluan / Tujuan
  dest: string; // Tempat Tujuan
  categoryOut: string;
  timeIn: string;
  status: string; // Persetujuan / Status
  raw: Record<string, any>;
}

export interface AgendaRecord {
  id: string;
  timestamp: string;
  date: Date | null;
  dateStr: string;
  monthStr: string;
  monthIndex: number;
  year: number;
  event: string; // Nama Kegiatan
  room: string; // Ruangan / Tempat
  organizer: string; // Penyelenggara / Pemohon
  timeStart: string;
  timeEnd: string;
  status: string; // Status Agenda
  raw: Record<string, any>;
}

export interface SaprasRecord {
  id: string;
  timestamp: string;
  date: Date | null;
  dateStr: string;
  monthStr: string;
  monthIndex: number;
  year: number;
  itemName: string; // Nama Barang / Sarana
  quantity: number; // Jumlah
  category: string; // Kategori / Jenis Sapras
  status: string; // Status barang / status peminjaman / kondisi
  requester: string; // Peminjam / Penanggung Jawab
  teknisi?: string;
  raw: Record<string, any>;
}

export type TabType = 'ijin' | 'agenda' | 'sapras';

export interface DashboardStats {
  total: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  secondaryMetricLabel: string;
  secondaryMetricValue: string | number;
}

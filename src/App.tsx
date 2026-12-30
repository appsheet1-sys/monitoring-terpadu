/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Papa from 'papaparse';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Calendar, 
  Package, 
  RefreshCw, 
  CalendarDays, 
  SlidersHorizontal, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  TrendingUp, 
  Database,
  Building2,
  Filter,
  Info,
  ChevronDown,
  User,
  ListTodo,
  Users,
  Activity,
  AlertTriangle,
  Wrench,
  ShieldAlert,
  CheckCircle,
  FileDown
} from 'lucide-react';

import { IjinRecord, AgendaRecord, SaprasRecord, TabType } from './types';
import { 
  GOOGLE_SHEETS_URLS, 
  mapToIjinRecords, 
  mapToAgendaRecords, 
  mapToSaprasRecords,
  formatIndonDate
} from './utils/dataMapper';
import { exportServiceToPdf } from './utils/pdfExporter';
import StatsCard from './components/StatsCard';
import DashboardCharts from './components/DashboardCharts';
import DataTable from './components/DataTable';

// Robust offline/fallback mock data if Google Sheets can't be resolved (e.g., CORS in specific sandboxes or downtime)
const MOCK_DATA_FALLBACKS = {
  ijin: [
    { "Timestamp": "12/01/2026 08:30:10", "Tanggal": "12/01/2026", "Nama": "Budi Santoso", "Kelas / Unit": "Humas", "Keperluan": "Konsultasi industri", "Tujuan": "PT. Semen Tonasa", "Kategori Keluar": "Dinas", "Jam Kembali": "12:00", "Status": "Disetujui" },
    { "Timestamp": "15/01/2026 09:12:44", "Tanggal": "15/01/2026", "Nama": "Siti Rahma", "Kelas / Unit": "Keuangan", "Keperluan": "Pencairan dana bank", "Tujuan": "Bank Mandiri Cabang", "Kategori Keluar": "Dinas", "Jam Kembali": "11:30", "Status": "Disetujui" },
    { "Timestamp": "20/01/2026 13:02:01", "Tanggal": "20/01/2026", "Nama": "Ahmad Fauzi", "Kelas / Unit": "Teknik Kimia", "Keperluan": "Pembelian bahan reagen", "Tujuan": "Toko Bio Kimia", "Kategori Keluar": "Dinas", "Jam Kembali": "16:00", "Status": "Disetujui" },
    { "Timestamp": "05/02/2026 08:00:12", "Tanggal": "05/02/2026", "Nama": "Rian Hidayat", "Kelas / Unit": "Teknik Mesin", "Keperluan": "Sakit / Izin Medis", "Tujuan": "Puskesmas Utama", "Kategori Keluar": "Sakit", "Jam Kembali": "10:30", "Status": "Disetujui" },
    { "Timestamp": "10/02/2026 10:45:00", "Tanggal": "10/02/2026", "Nama": "Lina Marlina", "Kelas / Unit": "Administrasi", "Keperluan": "Keluarga mendesak", "Tujuan": "Rumah Pribadi", "Kategori Keluar": "Pribadi", "Jam Kembali": "14:00", "Status": "Menunggu" },
    { "Timestamp": "14/02/2026 14:00:00", "Tanggal": "14/02/2026", "Nama": "Eko Prasetyo", "Kelas / Unit": "Sistem Informasi", "Keperluan": "Dinas Pelatihan Kurikulum", "Tujuan": "LPMP Provinsi", "Kategori Keluar": "Dinas", "Jam Kembali": "Selesai", "Status": "Disetujui" },
    { "Timestamp": "02/03/2026 09:33:00", "Tanggal": "02/03/2026", "Nama": "Dewi Lestari", "Kelas / Unit": "Teknik Kimia", "Keperluan": "Lomba Karya Ilmiah", "Tujuan": "Universitas Negeri", "Kategori Keluar": "Dinas", "Jam Kembali": "17:00", "Status": "Disetujui" },
    { "Timestamp": "15/03/2026 11:20:10", "Tanggal": "15/03/2026", "Nama": "Adi Wijaya", "Kelas / Unit": "Humas", "Keperluan": "Sertifikasi Industri", "Tujuan": "Balai Standarisasi", "Kategori Keluar": "Dinas", "Jam Kembali": "16:30", "Status": "Ditolak" },
    { "Timestamp": "04/04/2026 08:15:32", "Tanggal": "04/04/2026", "Nama": "Putri Utami", "Kelas / Unit": "Administrasi", "Keperluan": "Mengambil berkas ijazah", "Tujuan": "Dinas Pendidikan", "Kategori Keluar": "Pribadi", "Jam Kembali": "10:30", "Status": "Disetujui" },
    { "Timestamp": "12/04/2026 14:10:00", "Tanggal": "12/04/2026", "Nama": "Anisa Amalia", "Kelas / Unit": "Sistem Informasi", "Keperluan": "Ujian kompetensi", "Tujuan": "Kampus Terpadu", "Kategori Keluar": "Dinas", "Jam Kembali": "16:30", "Status": "Disetujui" },
    { "Timestamp": "03/05/2026 11:00:00", "Tanggal": "03/05/2026", "Nama": "Ahmad Fauzi", "Kelas / Unit": "Teknik Kimia", "Keperluan": "Pengujian sample lab", "Tujuan": "Lab Sucofindo", "Kategori Keluar": "Dinas", "Jam Kembali": "15:00", "Status": "Menunggu" },
    { "Timestamp": "18/05/2026 09:00:00", "Tanggal": "18/05/2026", "Nama": "Budi Santoso", "Kelas / Unit": "Humas", "Keperluan": "Kerjasama MoU magang", "Tujuan": "PT. Indofood", "Kategori Keluar": "Dinas", "Jam Kembali": "13:00", "Status": "Disetujui" },
    { "Timestamp": "05/06/2026 10:20:44", "Tanggal": "05/06/2026", "Nama": "Siti Rahma", "Kelas / Unit": "Keuangan", "Keperluan": "Belanja ATK Kantor", "Tujuan": "Gramedia Mall", "Kategori Keluar": "Dinas", "Jam Kembali": "13:00", "Status": "Disetujui" }
  ],
  agenda: [
    { "Timestamp": "01/01/2026 08:00:00", "Tanggal Agenda": "05/01/2026", "Nama Kegiatan": "Rapat Koordinasi Akademik Caturwulan", "Ruangan": "R. Rapat Senat", "Penyelenggara": "Sub-Bagian Akademik", "Waktu Mulai": "09:00", "Waktu Selesai": "12:00", "Status": "Arsip", "Tamu External": "10" },
    { "Timestamp": "04/01/2026 14:30:12", "Tanggal Agenda": "15/01/2026", "Nama Kegiatan": "Kuliah Tamu Ahli Industri Kimia", "Ruangan": "Aula Utama", "Penyelenggara": "Humas & Kerjasama", "Waktu Mulai": "10:00", "Waktu Selesai": "14:00", "Status": "Arsip", "Tamu External": "120" },
    { "Timestamp": "12/01/2026 10:11:45", "Tanggal Agenda": "22/01/2026", "Nama Kegiatan": "Workshop Standar ISO 9001:2015", "Ruangan": "Aula Utama", "Penyelenggara": "Unit Penjaminan Mutu", "Waktu Mulai": "08:30", "Waktu Selesai": "16:00", "Status": "Arsip", "Tamu External": "45" },
    { "Timestamp": "02/02/2026 09:20:00", "Tanggal Agenda": "08/02/2026", "Nama Kegiatan": "Audit Internal Sistem Keuangan", "Ruangan": "R. Rapat Senat", "Penyelenggara": "SPI Kantor", "Waktu Mulai": "09:00", "Waktu Selesai": "15:00", "Status": "Arsip", "Tamu External": "2" },
    { "Timestamp": "15/02/2026 11:30:00", "Tanggal Agenda": "25/02/2026", "Nama Kegiatan": "Ujian Praktik CNC Bubut", "Ruangan": "Workshop Mesin", "Penyelenggara": "Jurusan Teknik Mesin", "Waktu Mulai": "08:00", "Waktu Selesai": "12:00", "Status": "Selesai", "Tamu External": "0" },
    { "Timestamp": "01/03/2026 10:00:00", "Tanggal Agenda": "10/03/2026", "Nama Kegiatan": "Sosialisasi Beasiswa IISMA 2026", "Ruangan": "Perpustakaan Digital", "Penyelenggara": "Himpunan Mahasiswa", "Waktu Mulai": "13:30", "Waktu Selesai": "15:30", "Status": "Selesai", "Tamu External": "5" },
    { "Timestamp": "10/03/2026 08:30:00", "Tanggal Agenda": "20/03/2026", "Nama Kegiatan": "Ujian Tengah Semester Ganjil", "Ruangan": "R. Kelas XI-A", "Penyelenggara": "Panitia UTS", "Waktu Mulai": "07:30", "Waktu Selesai": "13:00", "Status": "Batal", "Tamu External": "0" },
    { "Timestamp": "01/04/2026 13:00:00", "Tanggal Agenda": "07/04/2026", "Nama Kegiatan": "Pertemuan Wali Murid & Penyerahan KHS", "Ruangan": "Aula Utama", "Penyelenggara": "Tata Usaha Terpadu", "Waktu Mulai": "09:00", "Waktu Selesai": "12:00", "Status": "Diagendakan", "Tamu External": "180" },
    { "Timestamp": "12/04/2026 15:45:00", "Tanggal Agenda": "18/04/2026", "Nama Kegiatan": "Webinar Cloud Computing & Gemini AI", "Ruangan": "Perpustakaan Digital", "Penyelenggara": "Bagian IT & Humas", "Waktu Mulai": "10:00", "Waktu Selesai": "12:00", "Status": "Selesai", "Tamu External": "55" },
    { "Timestamp": "02/05/2026 09:00:00", "Tanggal Agenda": "15/05/2026", "Nama Kegiatan": "Rapat Pleno Akreditasi Campus", "Ruangan": "R. Rapat Senat", "Penyelenggara": "Wakil Direktur II", "Waktu Mulai": "09:00", "Waktu Selesai": "13:00", "Status": "Pengajuan", "Tamu External": "12" },
    { "Timestamp": "20/05/2026 10:30:00", "Tanggal Agenda": "28/05/2026", "Nama Kegiatan": "Pra-Kondisi Magang Bersama BUMN", "Ruangan": "Aula Utama", "Penyelenggara": "Humas & Hubind", "Waktu Mulai": "08:30", "Waktu Selesai": "15:00", "Status": "Pengajuan", "Tamu External": "8" },
    { "Timestamp": "01/06/2026 08:10:00", "Tanggal Agenda": "10/06/2026", "Nama Kegiatan": "Sidang Tugas Akhir Tahap I", "Ruangan": "R. Kelas XI-A", "Penyelenggara": "Panitia Sidang", "Waktu Mulai": "08:00", "Waktu Selesai": "16:00", "Status": "Pengajuan", "Tamu External": "0" },
    { "Timestamp": "08/06/2026 14:00:00", "Tanggal Agenda": "17/06/2026", "Nama Kegiatan": "Focus Group Discussion (FGD) Kurikulum", "Ruangan": "R. Rapat Senat", "Penyelenggara": "Jurusan Kimia", "Waktu Mulai": "13:00", "Waktu Selesai": "16:30", "Status": "Pengajuan", "Tamu External": "4" }
  ],
  sapras: [
    { "Timestamp": "03/01/2026 09:15:00", "Tanggal": "05/01/2026", "Nama Barang": "AC Split Aula Rektorat Bocor", "Jumlah": "1", "Kategori": "Utilitas Ruangan", "Status": "Butuh Penggantian Komponen", "Peminjam / PJ": "Gedung Rektorat", "Teknisi": "Yacub" },
    { "Timestamp": "05/01/2026 10:30:22", "Tanggal": "06/01/2026", "Nama Barang": "Proyektor LCD Kelas XI-A Mati Total", "Jumlah": "1", "Kategori": "Elektronik", "Status": "Laporan", "Peminjam / PJ": "Sub-Bagian Akademik", "Teknisi": "Taufik" },
    { "Timestamp": "12/01/2026 11:45:00", "Tanggal": "14/01/2026", "Nama Barang": "Kabel Konslet Ruang Server", "Jumlah": "1", "Kategori": "Kelistrikan", "Status": "Butuh Pihak K3", "Peminjam / PJ": "Sekretariat IT", "Teknisi": "Yacub" },
    { "Timestamp": "01/02/2026 08:30:01", "Tanggal": "03/02/2026", "Nama Barang": "Kran Air Wastafel Lab Kimia Patah", "Jumlah": "3", "Kategori": "Plumbing/Sanitasi", "Status": "Selesai", "Peminjam / PJ": "Jurusan Teknik Kimia", "Teknisi": "Rudi" },
    { "Timestamp": "10/02/2026 14:00:00", "Tanggal": "12/02/2026", "Nama Barang": "Papan Tulis Whiteboard Retak", "Jumlah": "1", "Kategori": "Media Belajar", "Status": "Selesai", "Peminjam / PJ": "Sub-Bagian Akademik", "Teknisi": "Taufik" },
    { "Timestamp": "20/02/2026 09:12:44", "Tanggal": "22/02/2026", "Nama Barang": "Kerusakan Hydrant Koridor Gedung B", "Jumlah": "1", "Kategori": "Fasilitas Umum", "Status": "Butuh Pihak K3", "Peminjam / PJ": "Gedung Utama", "Teknisi": "Yacub" },
    { "Timestamp": "05/03/2026 10:30:00", "Tanggal": "07/03/2026", "Nama Barang": "Saklar Utama Koridor II Konslet", "Jumlah": "1", "Kategori": "Kelistrikan", "Status": "Butuh Penggantian Komponen", "Peminjam / PJ": "Jurusan Teknik Mesin", "Teknisi": "Rudi" },
    { "Timestamp": "15/03/2026 13:00:00", "Tanggal": "18/03/2026", "Nama Barang": "Pintu Kaca Lab Fisika Pecah", "Jumlah": "1", "Kategori": "Fasilitas Umum", "Status": "Laporan", "Peminjam / PJ": "Lab Fisika Dasar", "Teknisi": "Yacub" },
    { "Timestamp": "01/04/2026 08:15:32", "Tanggal": "04/04/2026", "Nama Barang": "Lampu LED Aula Redup/Mati", "Jumlah": "5", "Kategori": "Kelistrikan", "Status": "Selesai", "Peminjam / PJ": "Sub-Bagian Akademik", "Teknisi": "Rudi" },
    { "Timestamp": "12/04/2026 11:00:00", "Tanggal": "15/04/2026", "Nama Barang": "Exhaust Fan Lab Kimia Bising", "Jumlah": "2", "Kategori": "Utilitas Ruangan", "Status": "Butuh Penggantian Komponen", "Peminjam / PJ": "Jurusan Teknik Kimia", "Teknisi": "Taufik" },
    { "Timestamp": "05/05/2026 15:44:00", "Tanggal": "08/05/2026", "Nama Barang": "Atap Kelas XI-B Bocor Air Hujan", "Jumlah": "1", "Kategori": "Fasilitas Umum", "Status": "Butuh Pihak K3", "Peminjam / PJ": "Lantai 2 Gedung", "Teknisi": "Yacub" },
    { "Timestamp": "20/05/2026 09:00:00", "Tanggal": "22/05/2026", "Nama Barang": "Pompa Air Cadangan Mati", "Jumlah": "1", "Kategori": "Plumbing/Sanitasi", "Status": "Laporan", "Peminjam / PJ": "Bagian Umum", "Teknisi": "Rudi" }
  ]
};

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('ijin');
  
  // Data load states
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [syncSource, setSyncSource] = useState<'sheet' | 'fallback'>('sheet');
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

  // Primary datasets
  const [ijinRecords, setIjinRecords] = useState<IjinRecord[]>([]);
  const [agendaRecords, setAgendaRecords] = useState<AgendaRecord[]>([]);
  const [saprasRecords, setSaprasRecords] = useState<SaprasRecord[]>([]);

  // Filter configurations
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedName, setSelectedName] = useState<string>('Semua');
  const [pdfMenuOpen, setPdfMenuOpen] = useState<boolean>(false);
  const pdfMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pdfMenuRef.current && !pdfMenuRef.current.contains(event.target as Node)) {
        setPdfMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Trigger data synchronization from Google Sheets
  const synchronizeData = useCallback(async (forceSilent = false) => {
    if (!forceSilent) setLoading(true);
    setError(null);
    try {
      // 1. Fetch Ijin Keluar Kantor
      const ijinResponse = await fetch(GOOGLE_SHEETS_URLS.ijin).catch(() => null);
      let parsedIjin: any[] = [];
      if (ijinResponse && ijinResponse.ok) {
        const text = await ijinResponse.text();
        const pObj = Papa.parse(text, { header: true, skipEmptyLines: true });
        parsedIjin = pObj.data;
      }

      // 2. Fetch Agenda & Ruangan
      const agendaResponse = await fetch(GOOGLE_SHEETS_URLS.agenda).catch(() => null);
      let parsedAgenda: any[] = [];
      if (agendaResponse && agendaResponse.ok) {
        const text = await agendaResponse.text();
        const pObj = Papa.parse(text, { header: true, skipEmptyLines: true });
        parsedAgenda = pObj.data;
      }

      // 3. Fetch Sapras
      const saprasResponse = await fetch(GOOGLE_SHEETS_URLS.sapras).catch(() => null);
      let parsedSapras: any[] = [];
      if (saprasResponse && saprasResponse.ok) {
        const text = await saprasResponse.text();
        const pObj = Papa.parse(text, { header: true, skipEmptyLines: true });
        parsedSapras = pObj.data;
      }

      // Determine synchronizing source & populate
      const todayLimit = new Date();
      todayLimit.setHours(23, 59, 59, 999);

      if (parsedIjin.length > 0 && parsedAgenda.length > 0) {
        setIjinRecords(mapToIjinRecords(parsedIjin).filter(r => r.date !== null && r.date <= todayLimit));
        setAgendaRecords(mapToAgendaRecords(parsedAgenda).filter(r => r.date !== null));
        setSaprasRecords(mapToSaprasRecords(parsedSapras).filter(r => r.date !== null));
        setSyncSource('sheet');
      } else {
        // Safe backend failure / sandboxed fallback
        setIjinRecords(mapToIjinRecords(MOCK_DATA_FALLBACKS.ijin).filter(r => r.date !== null && r.date <= todayLimit));
        setAgendaRecords(mapToAgendaRecords(MOCK_DATA_FALLBACKS.agenda).filter(r => r.date !== null));
        setSaprasRecords(mapToSaprasRecords(MOCK_DATA_FALLBACKS.sapras).filter(r => r.date !== null));
        setSyncSource('fallback');
      }

      setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err: any) {
      console.warn("Spreadsheet Load Warn: Loading high-fidelity secure cache fallback instead.", err);
      const todayLimit = new Date();
      todayLimit.setHours(23, 59, 59, 999);

      setIjinRecords(mapToIjinRecords(MOCK_DATA_FALLBACKS.ijin).filter(r => r.date !== null && r.date <= todayLimit));
      setAgendaRecords(mapToAgendaRecords(MOCK_DATA_FALLBACKS.agenda).filter(r => r.date !== null));
      setSaprasRecords(mapToSaprasRecords(MOCK_DATA_FALLBACKS.sapras).filter(r => r.date !== null));
      setSyncSource('fallback');
      setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } finally {
      if (!forceSilent) setLoading(false);
    }
  }, []);

  // Sync on startup once
  useEffect(() => {
    synchronizeData();
  }, [synchronizeData]);

  // Reset category fitments upon changing tables
  useEffect(() => {
    setSelectedCategory('Semua');
    setSelectedName('Semua');
  }, [currentTab]);

  // Extract the specific dataset according to active tab
  const activeDatasetRaw = useMemo(() => {
    if (currentTab === 'ijin') return ijinRecords;
    if (currentTab === 'agenda') return agendaRecords;
    return saprasRecords;
  }, [currentTab, ijinRecords, agendaRecords, saprasRecords]);

  // Find unique categories dynamically found inside the loaded dataset
  const uniqueCategories = useMemo(() => {
    const categoriesSet = new Set<string>();
    
    activeDatasetRaw.forEach((item: any) => {
      let catValue = '';
      if (currentTab === 'ijin') {
        catValue = item.categoryOut;
      } else if (currentTab === 'agenda') {
        catValue = item.room;
      } else if (currentTab === 'sapras') {
        catValue = item.category;
      }
      if (catValue) categoriesSet.add(catValue);
    });

    const list = Array.from(categoriesSet);
    list.sort();
    return list;
  }, [currentTab, activeDatasetRaw]);

  // Find unique names dynamically found inside the loaded dataset specifically for "ijin" tab
  const uniqueNames = useMemo(() => {
    if (currentTab !== 'ijin') return [];
    const namesSet = new Set<string>();
    ijinRecords.forEach((item: any) => {
      const name = item.name;
      if (name && name.trim()) {
        namesSet.add(name.trim());
      }
    });
    const list = Array.from(namesSet);
    list.sort();
    return list;
  }, [currentTab, ijinRecords]);

  // Apply filters: Start Date, End Date, Category, and Employee Name (only for ijin tab)
  const filteredDataset = useMemo(() => {
    return activeDatasetRaw.filter((rec: any) => {
      // 1. Date filters
      if (rec.date) {
        const itemTime = rec.date.getTime();
        if (startDate) {
          const parts = startDate.split('-');
          const sTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0).getTime()
            : new Date(startDate).getTime();
          if (itemTime < sTime) return false;
        }
        if (endDate) {
          const parts = endDate.split('-');
          const eTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59, 999).getTime()
            : new Date(endDate).setHours(23, 59, 59, 999);
          if (itemTime > eTime) return false;
        }
      }

      // 2. Category selection
      if (selectedCategory !== 'Semua') {
        let recCat = '';
        if (currentTab === 'ijin') {
          recCat = rec.categoryOut;
        } else if (currentTab === 'agenda') {
          recCat = rec.room;
        } else if (currentTab === 'sapras') {
          recCat = rec.category;
        }
        if (recCat !== selectedCategory) return false;
      }

      // 3. Employee Name selection (specifically for ijin keluar kantor tab)
      if (currentTab === 'ijin' && selectedName !== 'Semua') {
        if (rec.name !== selectedName) return false;
      }

      return true;
    });
  }, [activeDatasetRaw, currentTab, startDate, endDate, selectedCategory, selectedName]);

  // Calculate Metrics/KPI of the filtered dataset
  const currentMetrics = useMemo(() => {
    let total = filteredDataset.length;
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    filteredDataset.forEach((rec: any) => {
      const s = (rec.status || '').toLowerCase();
      if (s === 'disetujui' || s === 'tersedia' || s === 'selesai' || s === 'baik' || s === 'ok') {
        approvedCount++;
      } else if (s === 'menunggu' || s === 'pending' || s === 'proses' || s === 'diagendakan') {
        pendingCount++;
      } else {
        rejectedCount++;
      }
    });

    // Secondary metrics for creative card information
    let secondaryMetricLabel = 'Rerata / Bulan';
    let secondaryMetricValue: string | number = '0';

    if (total > 0) {
      // average volume per month
      const activeMonths = new Set(filteredDataset.map(r => r.monthIndex));
      const monthsDivisor = activeMonths.size || 1;
      secondaryMetricValue = (total / monthsDivisor).toFixed(1);

      if (currentTab === 'ijin') {
        secondaryMetricLabel = 'Faktor Keperluan Terbanyak';
        const reasonCounts: Record<string, number> = {};
        filteredDataset.forEach((r: any) => { reasonCounts[r.reason] = (reasonCounts[r.reason] || 0) + 1; });
        const topReason = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0];
        secondaryMetricValue = topReason ? `${topReason[0]} (${topReason[1]}x)` : '-';
      } else if (currentTab === 'agenda') {
        secondaryMetricLabel = 'Penyelenggara Teraktif';
        const orgCounts: Record<string, number> = {};
        filteredDataset.forEach((r: any) => { orgCounts[r.organizer] = (orgCounts[r.organizer] || 0) + 1; });
        const topOrg = Object.entries(orgCounts).sort((a, b) => b[1] - a[1])[0];
        secondaryMetricValue = topOrg ? `${topOrg[0]}` : '-';
      } else if (currentTab === 'sapras') {
        secondaryMetricLabel = 'Barang Terbanyak Pinjam';
        const itemCounts: Record<string, number> = {};
        filteredDataset.forEach((r: any) => { itemCounts[r.itemName] = (itemCounts[r.itemName] || 0) + r.quantity; });
        const topItem = Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0];
        secondaryMetricValue = topItem ? `${topItem[0]} (${topItem[1]} unit)` : '-';
      }
    }

    return {
      total,
      approvedCount,
      pendingCount,
      rejectedCount,
      secondaryMetricLabel,
      secondaryMetricValue
    };
  }, [filteredDataset, currentTab]);

  // Custom calculations for the Ijin tab's 4 metrics cards based on date filter (per User Request)
  const ijinMetricsData = useMemo(() => {
    if (currentTab !== 'ijin') return null;

    // Filter by date ONLY (just like the user requested: "sesuai filter tanggal")
    const dateFiltered = ijinRecords.filter((rec: any) => {
      if (rec.date) {
        const itemTime = rec.date.getTime();
        if (startDate) {
          const parts = startDate.split('-');
          const sTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0).getTime()
            : new Date(startDate).getTime();
          if (itemTime < sTime) return false;
        }
        if (endDate) {
          const parts = endDate.split('-');
          const eTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59, 999).getTime()
            : new Date(endDate).setHours(23, 59, 59, 999);
          if (itemTime > eTime) return false;
        }
      }
      return true;
    });

    // 1. Total data by category out
    const categoryDistribution: Record<string, number> = {};
    dateFiltered.forEach((rec: any) => {
      const cat = rec.categoryOut || 'Pribadi';
      categoryDistribution[cat] = (categoryDistribution[cat] || 0) + 1;
    });

    // Top 10 Pegawai with 'Pribadi'
    const nameCountsPribadi: Record<string, number> = {};
    // Top 10 Pegawai with 'Tugas Luar' / 'Dinas'
    const nameCountsTugasLuar: Record<string, number> = {};
    // Top 10 Pegawai with 'Tanpa Keterangan'
    const nameCountsTanpaKeterangan: Record<string, number> = {};

    dateFiltered.forEach((rec: any) => {
      const name = rec.name || 'Tanpa Nama';
      const catLower = (rec.categoryOut || '').toLowerCase();

      if (catLower === 'pribadi') {
        nameCountsPribadi[name] = (nameCountsPribadi[name] || 0) + 1;
      } else if (catLower === 'tugas luar' || catLower === 'dinas') {
        nameCountsTugasLuar[name] = (nameCountsTugasLuar[name] || 0) + 1;
      } else if (
        catLower.includes('tanpa keterangan') ||
        catLower === 'tk' ||
        catLower.includes('no info') ||
        catLower.includes('tanpa ket')
      ) {
        nameCountsTanpaKeterangan[name] = (nameCountsTanpaKeterangan[name] || 0) + 1;
      }
    });

    const getTop10 = (counts: Record<string, number>) => {
      return Object.entries(counts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    };

    return {
      totalDateFiltered: dateFiltered.length,
      categoryDistribution,
      topPribadi: getTop10(nameCountsPribadi),
      topTugasLuar: getTop10(nameCountsTugasLuar),
      topTanpaKeterangan: getTop10(nameCountsTanpaKeterangan)
    };
  }, [ijinRecords, currentTab, startDate, endDate]);

  // Find key that matches 'tamu' or 'external' or 'eksternal' dynamically (helper for google sheets columns)
  const findTamuExternalColumn = useCallback((raw: Record<string, any>) => {
    if (!raw) return null;
    const keys = Object.keys(raw);
    return keys.find(k => {
      const kl = k.toLowerCase();
      return (kl.includes('tamu') && kl.includes('ext')) || 
             (kl.includes('tamu') && kl.includes('eks')) ||
             kl.includes('external') ||
             kl.includes('eksternal') ||
             kl.includes('tamu');
    });
  }, []);

  // Custom calculations for the Agenda tab's metrics cards based on date filter (per User Request)
  const agendaMetricsData = useMemo(() => {
    if (currentTab !== 'agenda') return null;

    // Filter by date ONLY
    const dateFiltered = agendaRecords.filter((rec: any) => {
      if (rec.date) {
        const itemTime = rec.date.getTime();
        if (startDate) {
          const parts = startDate.split('-');
          const sTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0).getTime()
            : new Date(startDate).getTime();
          if (itemTime < sTime) return false;
        }
        if (endDate) {
          const parts = endDate.split('-');
          const eTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59, 999).getTime()
            : new Date(endDate).setHours(23, 59, 59, 999);
          if (itemTime > eTime) return false;
        }
      }
      return true;
    });

    // 1. Total data by status column (distribution)
    const statusDistribution: Record<string, number> = {};
    dateFiltered.forEach((rec: any) => {
      const s = rec.status || 'Diagendakan';
      statusDistribution[s] = (statusDistribution[s] || 0) + 1;
    });

    // 2. Count of data (rows) that contain external guests
    let tamuExternalCount = 0;
    let tamuColumnName = 'Tamu External';
    const tamuAgendasList: any[] = [];
    dateFiltered.forEach((rec: any) => {
      const tamuCol = findTamuExternalColumn(rec.raw || rec);
      if (tamuCol) {
        tamuColumnName = tamuCol;
        const val = (rec.raw || rec)[tamuCol];
        if (val !== undefined && val !== null && val !== '') {
          const strVal = String(val).trim().toLowerCase();
          const num = parseInt(strVal.replace(/[^0-9]/g, ''), 10);
          
          let hasTamu = false;
          // Check if there is an actual guest count or non-empty indicator
          if (!isNaN(num)) {
            if (num > 0) {
              hasTamu = true;
            }
          } else {
            if (strVal && strVal !== '-' && strVal !== '0' && strVal !== 'tidak' && strVal !== 'no' && strVal !== 'none') {
              hasTamu = true;
            }
          }

          if (hasTamu) {
            tamuExternalCount += 1;
            tamuAgendasList.push({
              id: rec.id,
              event: rec.event,
              tamuValue: String(val),
              dateStr: rec.dateStr,
              room: rec.room,
              organizer: rec.organizer,
              timeStart: rec.timeStart,
              timeEnd: rec.timeEnd,
              status: rec.status,
            });
          }
        }
      }
    });

    return {
      totalDateFiltered: dateFiltered.length,
      statusDistribution,
      tamuExternalCount,
      tamuColumnName,
      tamuAgendasList,
      listAgendas: dateFiltered.slice(0, 8) // Limit to 8 for preview list spacing
    };
  }, [agendaRecords, currentTab, startDate, endDate, findTamuExternalColumn]);

  const saprasMetricsData = useMemo(() => {
    if (currentTab !== 'sapras') return null;

    // Filter by date range ONLY for high fidelity metrics
    const dateFiltered = saprasRecords.filter((rec: any) => {
      if (rec.date) {
        const itemTime = rec.date.getTime();
        if (startDate) {
          const parts = startDate.split('-');
          const sTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0).getTime()
            : new Date(startDate).getTime();
          if (itemTime < sTime) return false;
        }
        if (endDate) {
          const parts = endDate.split('-');
          const eTime = parts.length === 3
            ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59, 999).getTime()
            : new Date(endDate).setHours(23, 59, 59, 999);
          if (itemTime > eTime) return false;
        }
      }
      return true;
    });

    let countLaporan = 0;
    let countKomponen = 0;
    let countK3 = 0;
    let countSelesai = 0;

    dateFiltered.forEach((rec: any) => {
      const s = (rec.status || '').toLowerCase().trim();
      
      // Categorize properly based on status terms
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
    });

    return {
      totalDateFiltered: dateFiltered.length,
      countLaporan,
      countKomponen,
      countK3,
      countSelesai,
    };
  }, [saprasRecords, currentTab, startDate, endDate]);

  const categoryFilterLabel = {
    ijin: 'Kategori Keluar',
    agenda: 'Ruangan',
    sapras: 'Kategori Sapras',
  }[currentTab];

  const categoryFilterAllOption = {
    ijin: 'Semua Kategori Keluar',
    agenda: 'Semua Ruangan',
    sapras: 'Semua Kategori Sapras',
  }[currentTab];

  const handleExportServicePdf = useCallback((targetTab: TabType) => {
    let targetRecords: any[] = [];
    if (targetTab === currentTab) {
      targetRecords = filteredDataset;
    } else {
      const baseDataset =
        targetTab === 'ijin'
          ? ijinRecords
          : targetTab === 'agenda'
            ? agendaRecords
            : saprasRecords;
      targetRecords = baseDataset.filter((rec: any) => {
        if (rec.date) {
          const itemTime = rec.date.getTime();
          if (startDate) {
            const parts = startDate.split('-');
            const sTime =
              parts.length === 3
                ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0).getTime()
                : new Date(startDate).getTime();
            if (itemTime < sTime) return false;
          }
          if (endDate) {
            const parts = endDate.split('-');
            const eTime =
              parts.length === 3
                ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59, 999).getTime()
                : new Date(endDate).setHours(23, 59, 59, 999);
            if (itemTime > eTime) return false;
          }
        }
        return true;
      });
    }

    exportServiceToPdf({
      tabType: targetTab,
      records: targetRecords,
      startDate,
      endDate,
      selectedCategory: targetTab === currentTab ? selectedCategory : 'Semua',
      selectedName: targetTab === 'ijin' && currentTab === 'ijin' ? selectedName : 'Semua',
      syncSource
    });
    setPdfMenuOpen(false);
  }, [currentTab, filteredDataset, ijinRecords, agendaRecords, saprasRecords, startDate, endDate, selectedCategory, selectedName, syncSource]);

  return (
    <div className="min-h-screen bg-slate-50/70 font-sans antialiased text-slate-800">
      
      {/* Top Professional High-Density Header Bar - Touch & Wrap Scaled */}
      <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shrink-0 transition-colors duration-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-slate-800 p-2 rounded-xl text-white flex-shrink-0 shadow-[0_4px_10px_rgba(30,41,59,0.15)]">
            <Building2 className="w-5.5 h-5.5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h1 className="text-lg sm:text-lg lg:text-xl font-extrabold tracking-tight text-slate-850 leading-snug">
                Sistem Monitoring Layanan Terpadu
              </h1>
              <span className="text-[9px] sm:text-[10px] bg-slate-100/90 text-slate-700 font-extrabold px-2 py-0.5 rounded-full border border-slate-250 uppercase tracking-widest">
                v2.0.4-Stable
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider mt-0.5 truncate">
              Dashboard Analitik Operasional • Politeknik ATI Makassar
            </p>
          </div>
        </div>

        {/* Sync connection tag controls - Neatly grouped on Mobile */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl flex items-center gap-2 shadow-sm flex-grow sm:flex-grow-0">
            <Database className={`w-3.5 h-3.5 ${syncSource === 'sheet' ? 'text-slate-600' : 'text-amber-600'}`} />
            <div className="text-left font-mono text-[9px] sm:text-[10px] leading-tight">
              <span className="text-slate-400 font-bold">DATA: </span>
              <strong className="text-slate-700 font-extrabold uppercase">
                {syncSource === 'sheet' ? '🔵 Google CSV' : '⚠ Cache'}
              </strong>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl flex items-center gap-2 shadow-sm flex-grow sm:flex-grow-0">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <div className="text-left font-mono text-[9px] sm:text-[10px] leading-tight">
              <span className="text-slate-400 font-bold">SINKRON: </span>
              <strong className="text-slate-700 font-extrabold">{lastSyncTime || 'Pending'}</strong>
            </div>
          </div>

          <button
            onClick={() => synchronizeData(false)}
            disabled={loading}
            className="p-2.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl shadow-[0_2px_8px_rgba(30,41,59,0.12)] hover:shadow-md transition-all duration-200 focus:outline-none flex-shrink-0 cursor-pointer active:scale-95"
            title="Semburkan / Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Container Workspace - Fluid Responsive Padding */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        
        {/* Navigation Tabs - swipeable overflow table format */}
        <div id="navigation-tabs" className="bg-white border border-slate-200/80 rounded-2xl px-2 sm:px-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between shadow-sm">
          <div className="flex flex-row overflow-x-auto gap-1 sm:gap-2 no-scrollbar scroll-smooth">
            {/* Tab 1: Ijin Keluar Kantor */}
            <button
              onClick={() => setCurrentTab('ijin')}
              className={`relative flex items-center gap-2 px-3 sm:px-5 py-3 sm:py-4 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-250 select-none cursor-pointer border-b-2 whitespace-nowrap ${
                currentTab === 'ijin'
                  ? 'border-slate-850 text-slate-900 font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Ijin Keluar Kantor</span>
            </button>

            {/* Tab 2: Agenda & Ruangan */}
            <button
              onClick={() => setCurrentTab('agenda')}
              className={`relative flex items-center gap-2 px-3 sm:px-5 py-3 sm:py-4 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-250 select-none cursor-pointer border-b-2 whitespace-nowrap ${
                currentTab === 'agenda'
                  ? 'border-slate-850 text-slate-900 font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Agenda & Ruangan</span>
            </button>

            {/* Tab 3: Sapras */}
            <button
              onClick={() => setCurrentTab('sapras')}
              className={`relative flex items-center gap-2 px-3 sm:px-5 py-3 sm:py-4 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-250 select-none cursor-pointer border-b-2 whitespace-nowrap ${
                currentTab === 'sapras'
                  ? 'border-slate-850 text-slate-900 font-extrabold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Sapras</span>
            </button>
          </div>

          <div className="py-2.5 flex flex-wrap items-center justify-center sm:justify-end gap-2 border-t border-slate-100 sm:border-transparent">
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-150 px-2.5 py-1.5 rounded-lg">
              TOTAL RECORD: {activeDatasetRaw.length}
            </span>

            {/* Per-Service PDF Export Dropdown */}
            <div className="relative" ref={pdfMenuRef}>
              <button
                type="button"
                onClick={() => setPdfMenuOpen(prev => !prev)}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider rounded-lg shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Ekspor PDF</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${pdfMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {pdfMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30 text-left">
                  <div className="px-3 py-1.5 border-b border-slate-100">
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400">
                      Pilih Layanan Laporan PDF
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExportServicePdf('ijin')}
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-rose-600" />
                      <span>Ijin Keluar Kantor</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{ijinRecords.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportServicePdf('agenda')}
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-rose-600" />
                      <span>Agenda &amp; Ruangan</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{agendaRecords.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportServicePdf('sapras')}
                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-rose-600" />
                      <span>Sapras</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{saprasRecords.length}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Global Filters Section - Compact White Panel */}
        <section id="filters-section" className="bg-white border border-slate-200/80 p-4 sm:p-5 rounded-2xl space-y-3.5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-700" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Kriteria Filter Operasional</h3>
            </div>
            
            {/* Quick shortcuts with robust touchscreen padding */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] font-bold">
              <span className="text-slate-400 mr-1 uppercase">PINTASAN:</span>
              <button
                onClick={() => { setStartDate(''); setEndDate(''); }}
                className="px-2.5 py-1 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white rounded text-slate-600 transition cursor-pointer active:scale-95"
              >
                Semua Waktu
              </button>
              
              {/* Dynamic shortcuts for the current system date */}
              <button
                onClick={() => {
                  const today = new Date();
                  const year = today.getFullYear();
                  const month = String(today.getMonth() + 1).padStart(2, '0');
                  const day = String(today.getDate()).padStart(2, '0');
                  const todayStr = `${year}-${month}-${day}`;
                  setStartDate(todayStr);
                  setEndDate(todayStr);
                }}
                className="px-2.5 py-1 border border-slate-300 hover:border-slate-400 hover:bg-slate-100 bg-slate-50 text-slate-800 rounded transition cursor-pointer active:scale-95"
              >
                Hari Ini
              </button>

              <button
                onClick={() => {
                  const today = new Date();
                  const day = today.getDay();
                  const startOffset = day === 0 ? -6 : 1 - day;
                  
                  const startOfWeek = new Date(today);
                  startOfWeek.setDate(today.getDate() + startOffset);
                  const endOfWeek = new Date(startOfWeek);
                  endOfWeek.setDate(startOfWeek.getDate() + 6);

                  const formatDateStr = (d: Date) => {
                    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  };

                  setStartDate(formatDateStr(startOfWeek));
                  setEndDate(formatDateStr(endOfWeek));
                }}
                className="px-2.5 py-1 border border-slate-300 hover:border-slate-400 hover:bg-slate-100 bg-slate-50 text-slate-800 rounded transition cursor-pointer active:scale-95"
              >
                Minggu Ini
              </button>

              <button
                onClick={() => {
                  const today = new Date();
                  const startOfIdx = new Date(today.getFullYear(), today.getMonth(), 1);
                  const endOfIdx = new Date(today.getFullYear(), today.getMonth() + 1, 0);

                  const formatDateStr = (d: Date) => {
                    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  };

                  setStartDate(formatDateStr(startOfIdx));
                  setEndDate(formatDateStr(endOfIdx));
                }}
                className="px-2.5 py-1 border border-slate-300 hover:border-slate-400 hover:bg-slate-100 bg-slate-50 text-slate-800 rounded transition cursor-pointer active:scale-95"
              >
                Bulan Ini
              </button>

              <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

              <button
                onClick={() => { setStartDate('2026-01-01'); setEndDate('2026-03-31'); }}
                className="px-2.5 py-1 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white rounded text-slate-600 transition cursor-pointer active:scale-95"
              >
                Jan - Mar
              </button>
              <button
                onClick={() => { setStartDate('2026-04-01'); setEndDate('2026-06-30'); }}
                className="px-2.5 py-1 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white rounded text-slate-600 transition cursor-pointer active:scale-95"
              >
                Apr - Jun
              </button>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${currentTab === 'ijin' ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-4 border-t border-slate-100 pt-3`}>
            {/* Date Start Filter */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                <span>Tanggal Awal</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-slate-350 bg-white rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 text-slate-800 transition"
              />
            </div>

            {/* Date End Filter */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                <span>Tanggal Akhir</span>
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-slate-355 bg-white rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 text-slate-800 transition"
              />
            </div>

            {/* Dynamic Category Slicer */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span>{categoryFilterLabel}</span>
              </label>
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full appearance-none border border-slate-365 bg-white rounded px-2.5 py-1.5 pr-8 text-xs focus:ring-1 focus:ring-blue-500 text-slate-800 transition font-semibold"
                >
                  <option value="Semua">{categoryFilterAllOption}</option>
                  {uniqueCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Dynamic Employee Name Slicer (only for Ijin Tab) */}
            {currentTab === 'ijin' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Nama Pegawai</span>
                </label>
                <div className="relative">
                  <select
                    value={selectedName}
                    onChange={(e) => setSelectedName(e.target.value)}
                    className="w-full appearance-none border border-slate-365 bg-white rounded px-2.5 py-1.5 pr-8 text-xs focus:ring-1 focus:ring-blue-500 text-slate-800 transition font-semibold"
                  >
                    <option value="Semua">Semua Nama</option>
                    {uniqueNames.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {(startDate || endDate || selectedCategory !== 'Semua' || (currentTab === 'ijin' && selectedName !== 'Semua')) && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-[10px] text-slate-700 font-extrabold flex items-center gap-1">
                <Info className="w-3 h-3 text-slate-500" />
                Filter aktif: {filteredDataset.length} item ditemukan
              </span>
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSelectedCategory('Semua');
                  setSelectedName('Semua');
                }}
                className="text-[10px] font-bold text-red-650 hover:text-red-700 transition cursor-pointer uppercase tracking-wider"
              >
                Atur Ulang Filter
              </button>
            </div>
          )}
        </section>

        {/* Global Loading Spinner for Tab Transitions */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-16 flex flex-col items-center justify-center bg-white border border-slate-200/80 rounded-2xl shadow-sm"
            >
              <RefreshCw className="w-8 h-8 text-slate-700 animate-spin mb-3" />
              <p className="text-slate-600 font-semibold text-sm animate-pulse">Menghubungkan ke Google Sheets...</p>
              <p className="text-xs text-slate-400 mt-0.5">Mem-parsing data operasional real-time.</p>
            </motion.div>
          ) : (
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              
              {/* Analytics KPI Dashboard Stats Cards */}
              {currentTab === 'ijin' && ijinMetricsData ? (
                <div id="kpi-cards-grid-ijin" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card 1: Total data sesuai kategori keluar */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 matches-ijin-dist">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                          <span>Distribusi Kategori Keluar</span>
                        </p>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight leading-normal font-sans">
                          Total: <span className="font-black text-slate-800">{ijinMetricsData.totalDateFiltered}</span> Data
                        </h3>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-2.5 scrollbar-thin">
                        {Object.entries(ijinMetricsData.categoryDistribution).length === 0 ? (
                           <p className="text-xs text-slate-400 italic text-center py-4">Tidak ada data</p>
                        ) : (
                          (Object.entries(ijinMetricsData.categoryDistribution) as [string, number][])
                            .sort((a, b) => b[1] - a[1])
                            .map(([cat, count]) => {
                              const countNum = Number(count);
                              const totalFiltered = Number(ijinMetricsData.totalDateFiltered);
                              const pct = totalFiltered ? ((countNum / totalFiltered) * 100).toFixed(0) : '0';
                              
                              // Category badge color
                              let barBg = 'bg-slate-650';
                              let textBg = 'text-slate-700 bg-slate-50 border-slate-200/80 hover:bg-slate-100';
                              const catLower = cat.toLowerCase();
                              if (catLower === 'pribadi') {
                                barBg = 'bg-indigo-500';
                                textBg = 'text-indigo-700 bg-indigo-50/70 border-indigo-100/80 hover:bg-indigo-100/55';
                              } else if (catLower === 'sakit') {
                                barBg = 'bg-amber-500';
                                textBg = 'text-amber-700 bg-amber-50/70 border-amber-100/80 hover:bg-amber-100/55';
                              } else if (catLower.includes('keterangan') || catLower === 'tk') {
                                barBg = 'bg-rose-500';
                                textBg = 'text-rose-700 bg-rose-50/70 border-rose-100/80 hover:bg-rose-100/55';
                              }

                              return (
                                <div key={cat} className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border transition-colors ${textBg}`}>
                                      {cat}
                                    </span>
                                    <span className="font-mono text-slate-500">{count} (<span className="text-slate-800 font-bold">{pct}%</span>)</span>
                                  </div>
                                  <div className="w-full bg-slate-100/80 h-1.5 rounded-full overflow-hidden">
                                    <div className={`${barBg} h-full rounded-full transition-all duration-300`} style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                              );
                            })
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Periode filter tanggal
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 2: Top 10 Pegawai - Kategori Pribadi */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-indigo-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                          <span>Top 10 Pegawai (Pribadi)</span>
                        </p>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-tight">Kategori Keluar: Pribadi</h4>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
                        {ijinMetricsData.topPribadi.length === 0 ? (
                          <div className="h-full flex items-center justify-center py-8">
                            <p className="text-xs text-slate-400 italic">Tidak ada data</p>
                          </div>
                        ) : (
                          ijinMetricsData.topPribadi.map((item, idx) => (
                            <div key={item.name} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-4.5 h-4.5 flex-shrink-0 flex items-center justify-center rounded-full text-[9px] font-black font-mono transition-transform duration-200 hover:scale-105 ${
                                  idx === 0 ? 'bg-amber-100 text-amber-700 font-bold border border-amber-200/50' :
                                  idx === 1 ? 'bg-slate-100 text-slate-700 font-bold border border-slate-200/50' :
                                  idx === 2 ? 'bg-orange-100 text-orange-700 font-bold border border-orange-200/50' :
                                  'bg-slate-50 text-slate-400'
                                }`}>
                                  {idx + 1}
                                </span>
                                <span className="font-semibold text-slate-700 truncate" title={item.name}>{item.name}</span>
                              </div>
                              <span className="font-mono bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black px-1.5 py-0.2 rounded-full flex-shrink-0">
                                {item.count}x
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Rangking Frekuensi Ijin
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 3: Top 10 Pegawai - Kategori Tugas Luar / Dinas */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                          <span>Top 10 Pegawai (Tugas Luar)</span>
                        </p>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-tight">Kategori Keluar: Tugas/Dinas</h4>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
                        {ijinMetricsData.topTugasLuar.length === 0 ? (
                          <div className="h-full flex items-center justify-center py-8">
                            <p className="text-xs text-slate-400 italic">Tidak ada data</p>
                          </div>
                        ) : (
                          ijinMetricsData.topTugasLuar.map((item, idx) => (
                            <div key={item.name} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-4.5 h-4.5 flex-shrink-0 flex items-center justify-center rounded-full text-[9px] font-black font-mono transition-transform duration-200 hover:scale-105 ${
                                  idx === 0 ? 'bg-amber-100 text-amber-700 font-bold border border-amber-200/50' :
                                  idx === 1 ? 'bg-slate-100 text-slate-700 font-bold border border-slate-200/50' :
                                  idx === 2 ? 'bg-orange-100 text-orange-700 font-bold border border-orange-200/50' :
                                  'bg-slate-50 text-slate-400'
                                }`}>
                                  {idx + 1}
                                </span>
                                <span className="font-semibold text-slate-700 truncate" title={item.name}>{item.name}</span>
                              </div>
                              <span className="font-mono bg-slate-100 border border-slate-200 text-slate-750 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full flex-shrink-0">
                                {item.count}x
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Rangking Frekuensi Ijin
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 4: Top 10 Pegawai - Kategori Tanpa Keterangan */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-rose-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          <span>Top 10 Pegawai (Tanpa Ket.)</span>
                        </p>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-tight">Kategori Keluar: Tanpa Keterangan</h4>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
                        {ijinMetricsData.topTanpaKeterangan.length === 0 ? (
                          <div className="h-full flex items-center justify-center py-8">
                            <p className="text-xs text-slate-400 italic">Tidak ada data</p>
                          </div>
                        ) : (
                          ijinMetricsData.topTanpaKeterangan.map((item, idx) => (
                            <div key={item.name} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-4.5 h-4.5 flex-shrink-0 flex items-center justify-center rounded-full text-[9px] font-black font-mono transition-transform duration-200 hover:scale-105 ${
                                  idx === 0 ? 'bg-amber-100 text-amber-700 font-bold border border-amber-200/50' :
                                  idx === 1 ? 'bg-slate-100 text-slate-700 font-bold border border-slate-200/50' :
                                  idx === 2 ? 'bg-orange-100 text-orange-700 font-bold border border-orange-200/50' :
                                  'bg-slate-50 text-slate-400'
                                }`}>
                                  {idx + 1}
                                </span>
                                <span className="font-semibold text-slate-700 truncate" title={item.name}>{item.name}</span>
                              </div>
                              <span className="font-mono bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-black px-1.5 py-0.2 rounded-full flex-shrink-0">
                                {item.count}x
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Rangking Frekuensi Ijin
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : currentTab === 'agenda' && agendaMetricsData ? (
                <div id="kpi-cards-grid-agenda" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
                  {/* Card 1: Total Agenda */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-indigo-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1.5 animate-fade-in">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                          <span>Total Agenda</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-850 tracking-tight leading-none font-sans mt-2">
                          {agendaMetricsData.totalDateFiltered.toLocaleString('id-ID')}
                        </h3>
                        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-1.5">
                          TOTAL KEGIATAN TERPILIH
                        </p>
                      </div>

                      <div className="flex-1 mt-2.5 flex flex-col justify-center items-center bg-slate-50/80 rounded-xl p-3.5 text-center border border-dashed border-slate-200/70">
                        <Calendar className="w-6.5 h-6.5 text-indigo-500/25 mb-1.5" />
                        <span className="text-[11px] font-bold text-slate-600">Frekuensi Agenda</span>
                        <p className="text-[9px] text-slate-400/95 mt-1 leading-relaxed">
                          Menghitung total baris agenda yang aktif dan ter-filter berdasarkan rentang tanggal yang dipilih.
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Kumulatif Agenda
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 2: Total data pada kolom tamu external */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-emerald-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Tamu Eksternal</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-850 tracking-tight leading-none font-sans mt-2">
                          {agendaMetricsData.tamuExternalCount.toLocaleString('id-ID')}
                        </h3>
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mt-1.5">
                          KEGIATAN DENGAN TAMU EXTERNAL
                        </p>
                      </div>

                      <div className="flex-1 mt-2.5 flex flex-col justify-center items-center bg-slate-50/80 rounded-xl p-3.5 text-center border border-dashed border-slate-200/70">
                        <Users className="w-6.5 h-6.5 text-emerald-500/25 mb-1.5" />
                        <span className="text-[11px] font-bold text-slate-600">Frekuensi Tamu Luar</span>
                        <p className="text-[9px] text-slate-400/95 mt-1 leading-relaxed truncate-3-lines">
                          Menghitung jumlah baris/data kegiatan yang mencantumkan adanya tamu eksternal pada kolom <strong className="text-slate-500">"{agendaMetricsData.tamuColumnName}"</strong>.
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Total Baris Data Terpilih
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 3: Daftar Kegiatan dengan Tamu Eksternal (Scrollable List) */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-teal-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-11.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <ListTodo className="w-3.5 h-3.5 text-teal-500" />
                          <span>Daftar Kegiatan Tamu</span>
                        </p>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-tight">Informasi Tamu Eksternal</h4>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-2.5 scrollbar-thin max-h-[145px]">
                        {agendaMetricsData.tamuAgendasList.length === 0 ? (
                          <div className="h-full flex items-center justify-center py-8">
                            <p className="text-xs text-slate-400 italic">Tidak ada tamu eksternal</p>
                          </div>
                        ) : (
                          agendaMetricsData.tamuAgendasList.map((item: any, idx: number) => (
                            <div key={item.id || idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-150 text-[11px] hover:bg-slate-100/90 hover:border-slate-300 transition-colors space-y-1.5">
                              <div>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">Nama Agenda</span>
                                <div className="font-bold text-slate-800 line-clamp-2 leading-tight" title={item.event}>
                                  {item.event}
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200/60">
                                <div>
                                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">Tamu Eksternal</span>
                                  <span className="font-extrabold text-teal-700 truncate block mt-0.5" title={item.tamuValue}>
                                    {item.tamuValue}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">Ruangan</span>
                                  <span className="font-bold text-slate-600 truncate block mt-0.5" title={item.room}>
                                    {item.room}
                                  </span>
                                </div>
                              </div>
                              <div className="text-[8px] font-mono text-slate-400 flex justify-end font-semibold pt-0.5">
                                <span>Tanggal: {item.dateStr}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Scroll untuk Selengkapnya
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 4: Total jumlah data sesuai kolom status */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-amber-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 h-[270px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-amber-500" />
                          <span>Status Distribusi Agenda</span>
                        </p>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight leading-normal font-sans">
                          Kategori Kolom Status
                        </h3>
                      </div>

                      <div className="flex-1 mt-2 overflow-y-auto pr-1 space-y-2.5 scrollbar-thin">
                        {Object.entries(agendaMetricsData.statusDistribution).length === 0 ? (
                          <p className="text-xs text-slate-400 italic text-center py-4">Tidak ada data</p>
                        ) : (
                          (Object.entries(agendaMetricsData.statusDistribution) as [string, number][])
                            .sort((a, b) => b[1] - a[1])
                            .map(([statusName, count]) => {
                              const countNum = Number(count);
                              const totalFiltered = Number(agendaMetricsData.totalDateFiltered);
                              const pct = totalFiltered ? ((countNum / totalFiltered) * 100).toFixed(0) : '0';
                              
                              // Status color settings
                              let barBg = 'bg-amber-500';
                              let textBg = 'text-amber-700 bg-amber-50/70 border-amber-100/80 hover:bg-amber-100/55';
                              const statusLower = statusName.toLowerCase();
                              if (statusLower === 'arsip') {
                                barBg = 'bg-blue-500';
                                textBg = 'text-blue-700 bg-blue-50/70 border-blue-100/80 hover:bg-blue-100/55';
                              } else if (statusLower === 'pengajuan') {
                                barBg = 'bg-amber-800'; // brown colored
                                textBg = 'text-amber-900 bg-orange-50/70 border-orange-200/85 hover:bg-orange-100/55';
                              } else if (statusLower === 'selesai' || statusLower === 'disetujui') {
                                barBg = 'bg-emerald-500';
                                textBg = 'text-emerald-700 bg-emerald-50/70 border-emerald-100/80 hover:bg-emerald-100/55';
                              } else if (statusLower === 'batal') {
                                barBg = 'bg-rose-500';
                                textBg = 'text-rose-700 bg-rose-50/70 border-rose-100/80 hover:bg-rose-100/55';
                              }

                              return (
                                <div key={statusName} className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase border transition-colors ${textBg}`}>
                                      {statusName}
                                    </span>
                                    <span className="font-mono text-slate-500 font-semibold">{count} (<span className="text-slate-800 font-bold">{pct}%</span>)</span>
                                  </div>
                                  <div className="w-full bg-slate-100/80 h-1.5 rounded-full overflow-hidden">
                                    <div className={`${barBg} h-full rounded-full transition-all duration-300`} style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                              );
                            })
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Berdasarkan Kolom Status
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : currentTab === 'sapras' && saprasMetricsData ? (
                <div id="kpi-cards-grid-sapras" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
                  {/* Card 1: Laporan */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 min-h-[160px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
                          <span>Laporan</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none mt-2 font-sans">
                          {saprasMetricsData.countLaporan.toLocaleString('id-ID')}
                        </h3>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Status Laporan
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 2: Butuh Penggantian Komponen */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 min-h-[160px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-slate-500" />
                          <span>Butuh Penggantian Komponen</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none mt-2 font-sans">
                          {saprasMetricsData.countKomponen.toLocaleString('id-ID')}
                        </h3>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Proses Suku Cadang
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 3: Butuh Pihak Ketiga / Vendor */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 min-h-[160px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
                          <span className="truncate">Butuh Pihak Ketiga/Teknisi/Vendor External</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none mt-2 font-sans">
                          {saprasMetricsData.countK3.toLocaleString('id-ID')}
                        </h3>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Mendesak / K3
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 4: Selesai */}
                  <motion.div
                    whileHover={{ y: -3, scale: 1.01 }}
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                    className="relative pl-7 pr-5 py-5 bg-gradient-to-br from-white via-white to-slate-50/15 rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300 min-h-[160px] overflow-hidden"
                  >
                    <div className="absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]" />
                    <div className="flex flex-col h-full justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-slate-500" />
                          <span>Selesai</span>
                        </p>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none mt-2 font-sans">
                          {saprasMetricsData.countSelesai.toLocaleString('id-ID')}
                        </h3>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        Tuntas Diperbaiki
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : (
                <div id="kpi-cards-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* Stats Card 1: Total volume */}
                  <StatsCard
                    title={
                      currentTab === 'ijin' ? 'TOTAL IJIN OUT' :
                      currentTab === 'agenda' ? 'TOTAL AGENDA' :
                      'TOTAL ITEM SAPRAS'
                    }
                    value={currentMetrics.total}
                    icon={
                      currentTab === 'ijin' ? FileText :
                      currentTab === 'agenda' ? Calendar :
                      Package
                    }
                    description="Berdasarkan filter aktif"
                    colorScheme="indigo"
                  />

                  {/* Stats Card 2: Approved Stats */}
                  <StatsCard
                    title={
                      currentTab === 'ijin' ? 'DISETUJUI' :
                      currentTab === 'agenda' ? 'SELESAI / JADWAL' :
                      'TERSIDIA / BAIK'
                    }
                    value={currentMetrics.approvedCount}
                    icon={CheckCircle2}
                    description={`${currentMetrics.total ? ((currentMetrics.approvedCount / currentMetrics.total) * 100).toFixed(0) : 0}% Rasio Keberhasilan`}
                    colorScheme="emerald"
                  />

                  {/* Stats Card 3: Pending Stats */}
                  <StatsCard
                    title="MENUNGGU REVIEW"
                    value={currentMetrics.pendingCount}
                    icon={Clock}
                    description={`${currentMetrics.pendingCount} record pending`}
                    colorScheme="amber"
                  />

                  {/* Stats Card 4: Rejected or Secondary statistics */}
                  <StatsCard
                    title={currentMetrics.secondaryMetricLabel.toUpperCase()}
                    value={currentMetrics.secondaryMetricValue}
                    icon={TrendingUp}
                    description="Metrik relasional aktif"
                    colorScheme="indigo"
                  />

                </div>
              )}

              {/* Graphical Charts Section */}
              <DashboardCharts 
                data={filteredDataset} 
                tabType={currentTab} 
              />

              {/* Data Table Base Division */}
              <DataTable 
                data={filteredDataset} 
                tabType={currentTab}
                startDate={startDate}
                endDate={endDate}
                selectedCategory={selectedCategory}
                selectedName={selectedName}
                syncSource={syncSource}
              />

            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* Footer Branding Area - High Density Style */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-[11px] text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="uppercase tracking-widest font-black text-slate-500">
            SINKRONISASI TERAKHIR: {lastSyncTime} • USER: appsheet1@atim.ac.id
          </p>
          <div className="flex gap-4">
            <span className="font-bold text-slate-500">Politeknik ATI Makassar</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">v2.0.4-Stable</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

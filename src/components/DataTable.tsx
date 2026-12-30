/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  ArrowUpDown, 
  Search, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  XCircle,
  HelpCircle,
  Database,
  PenTool,
  FileText
} from 'lucide-react';
import { IjinRecord, AgendaRecord, SaprasRecord } from '../types';
import { exportServiceToPdf } from '../utils/pdfExporter';

interface DataTableProps {
  data: any[];
  tabType: 'ijin' | 'agenda' | 'sapras';
  startDate?: string;
  endDate?: string;
  selectedCategory?: string;
  selectedName?: string;
  syncSource?: 'sheet' | 'fallback';
}

export default function DataTable({
  data,
  tabType,
  startDate,
  endDate,
  selectedCategory,
  selectedName,
  syncSource
}: DataTableProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<string>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Reset page when search or tabType changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, tabType]);

  // Headers definitions based on active tab.
  // Dynamically reads from `row.raw` to match exact Google Sheet columns.
  const headers = useMemo(() => {
    if (data && data.length > 0 && data[0].raw) {
      const rawKeys = Object.keys(data[0].raw).filter(k => k && k.trim() !== '');
      if (rawKeys.length > 0) {
        return rawKeys.map(key => ({
          label: key,
          key: key
        }));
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
    } else if (tabType === 'agenda') {
       return [
         { label: 'Timestamp', key: 'Timestamp' },
         { label: 'Tanggal Agenda', key: 'Tanggal Agenda' },
         { label: 'Nama Kegiatan', key: 'Nama Kegiatan' },
        { label: 'Ruangan', key: 'Ruangan' },
        { label: 'Penyelenggara', key: 'Penyelenggara' },
        { label: 'Waktu Mulai', key: 'Waktu Mulai' },
        { label: 'Waktu Selesai', key: 'Waktu Selesai' },
        { label: 'Status', key: 'Status' }
      ];
    } else {
      return [
        { label: 'Timestamp', key: 'Timestamp' },
        { label: 'Tanggal', key: 'Tanggal' },
        { label: 'Nama Barang', key: 'Nama Barang' },
        { label: 'Jumlah', key: 'Jumlah' },
        { label: 'Kategori', key: 'Kategori' },
        { label: 'Status', key: 'Status' },
        { label: 'Peminjam / PJ', key: 'Peminjam / PJ' }
      ];
    }
  }, [tabType, data]);

  // Handle header sorting click
  const handleSort = (key: string) => {
    if (sortField === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // Filter & Search data
  const filteredData = useMemo(() => {
    let result = [...data];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item => {
        return Object.values(item).some(val => {
          if (val === null || val === undefined) return false;
          if (val instanceof Date) return false;
          return String(val).toLowerCase().includes(q);
        });
      });
    }

    // Apply sorting
    result.sort((a, b) => {
      // Resolve values (check a[sortField] then look in raw)
      let valA = sortField in a ? a[sortField] : (a.raw ? a.raw[sortField] : '');
      let valB = sortField in b ? b[sortField] : (b.raw ? b.raw[sortField] : '');

      const sfLower = String(sortField).toLowerCase();
      // Handle date fields or columns representing date
      if (sfLower === 'date' || sfLower === 'tanggal' || sfLower === 'tgl' || sfLower === 'timestamp' || sfLower.includes('tanggal') || sfLower.includes('tgl')) {
        const timeA = a.date ? a.date.getTime() : 0;
        const timeB = b.date ? b.date.getTime() : 0;
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      }

      // Handle numerical sort for purely numeric values or counts
      const numA = typeof valA === 'number' ? valA : parseFloat(String(valA).replace(/[^\d\.]/g, ''));
      const numB = typeof valB === 'number' ? valB : parseFloat(String(valB).replace(/[^\d\.]/g, ''));
      if (!isNaN(numA) && !isNaN(numB)) {
        return sortOrder === 'asc' ? numA - numB : numB - numA;
      }

      // Case-insensitive alphabetical sort
      const strA = String(valA || '').toLowerCase();
      const strB = String(valB || '').toLowerCase();
      if (strA < strB) return sortOrder === 'asc' ? -1 : 1;
      if (strA > strB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [data, search, sortField, sortOrder]);

  // Paginated records
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredData, currentPage, rowsPerPage]);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage) || 1;

  // Export dynamically to Excel-compliant UTF-8 CSV
  const handleExportToExcel = () => {
    let csvContent = '\uFEFF'; // Prepend UTF-8 BOM so Excel opens with proper encoding immediately
    
    // Header labels
    csvContent += headers.map(h => `"${h.label}"`).join(';') + '\n';

    // Rows
    filteredData.forEach(row => {
      const rowData = headers.map(h => {
        let val = h.key in row ? row[h.key] : (row.raw ? row.raw[h.key] : '');
        const keyLower = h.key.toLowerCase();
        if (keyLower === 'tanggal' || keyLower === 'tgl' || keyLower === 'date' || keyLower.includes('tanggal') || keyLower.includes('tgl')) {
          val = row.dateStr && row.dateStr !== '-' ? row.dateStr : val;
        }
        val = String(val ?? '').replace(/"/g, '""'); // Escape double quotes
        return `"${val}"`;
      });
      csvContent += rowData.join(';') + '\n';
    });

    // Create a blob and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const formattedTabName = {
      ijin: 'Ijin_Keluar_Kantor',
      agenda: 'Agenda_dan_Ruangan',
      sapras: 'Sarana_Prasarana',
    }[tabType];

    link.setAttribute('href', url);
    link.setAttribute('download', `Data_${formattedTabName}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export dynamically to PDF report
  const handleExportToPdf = () => {
    exportServiceToPdf({
      tabType,
      records: filteredData,
      startDate,
      endDate,
      selectedCategory,
      selectedName,
      searchQuery: search,
      syncSource
    });
  };

  const getStatusBadge = (statusStr: string) => {
    const status = statusStr || 'Disetujui';
    const sLower = status.toLowerCase();
    
    if (sLower === 'arsip') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black bg-slate-50 text-slate-700 border border-slate-200 uppercase tracking-wider">
          <Database className="w-3 h-3 text-slate-500" />
          <span>{status}</span>
        </span>
      );
    } else if (sLower === 'pengajuan') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black bg-orange-50 text-amber-950 border border-orange-200 uppercase tracking-wider" style={{ backgroundColor: '#fdf6e2', color: '#78350f', borderColor: '#f3e1b7' }}>
          <PenTool className="w-3 h-3 text-[#78350f]" />
          <span>{status}</span>
        </span>
      );
    } else if (sLower === 'disetujui' || sLower === 'tersedia' || sLower === 'sehat' || sLower === 'baik' || sLower === 'selesai' || sLower === 'ok') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-100 uppercase tracking-wider">
          <CheckCircle2 className="w-3 h-3" />
          <span>{status}</span>
        </span>
      );
    } else if (sLower === 'menunggu' || sLower === 'pending' || sLower === 'proses' || sLower === 'diagendakan') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-100 uppercase tracking-wider">
          <Clock className="w-3 h-3" />
          <span>{status}</span>
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-100 uppercase tracking-wider">
          <XCircle className="w-3 h-3" />
          <span>{status}</span>
        </span>
      );
    }
  };

  const getRowCells = (row: any) => {
    if (row.raw) {
      return headers.map(h => {
        const key = h.key;
        let val = row.raw ? row.raw[key] : row[key];
        const keyLower = String(key).toLowerCase();

        // 1. Render Status Column
        if (keyLower === 'status' || keyLower === 'persetujuan' || keyLower === 'kondisi' || keyLower === 'keputusan') {
          return (
            <td key={key} className="px-6 py-3 whitespace-nowrap text-right text-xs">
              {getStatusBadge(val)}
            </td>
          );
        }

        // 2. Render Date Columns
        if (keyLower === 'tanggal' || keyLower === 'tgl' || keyLower === 'date' || keyLower.includes('tanggal') || keyLower.includes('tgl')) {
          const displayDate = row.dateStr && row.dateStr !== '-' ? row.dateStr : val;
          return (
            <td key={key} className="px-6 py-3 whitespace-nowrap text-xs font-semibold text-slate-700">
              {displayDate}
            </td>
          );
        }

        // 3. Render Name Column
        if (keyLower === 'nama' || keyLower === 'nama lengkap') {
          return (
            <td key={key} className="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-900 truncate max-w-[150px]">
              {val}
            </td>
          );
        }

        // 4. Render Numeric/Count Columns
        if (keyLower === 'jumlah' || keyLower === 'qty' || keyLower === 'volume') {
          return (
            <td key={key} className="px-6 py-3 whitespace-nowrap text-xs text-slate-600 font-mono text-center">
              <span className="bg-slate-100 px-2.5 py-0.5 rounded text-slate-700 font-black">
                {val}
              </span>
            </td>
          );
        }

        // 5. Default Column Rendering
        return (
          <td key={key} className="px-6 py-3 text-xs text-slate-600 font-medium truncate max-w-[185px]" title={val}>
            {val}
          </td>
        );
      });
    }

    if (tabType === 'ijin') {
      const rec = row as IjinRecord;
      return [
        <td key="date" className="px-6 py-3 whitespace-nowrap text-xs font-semibold text-slate-700">{rec.dateStr}</td>,
        <td key="categoryOut" className="px-6 py-3 whitespace-nowrap text-xs font-semibold text-slate-800">{rec.categoryOut}</td>,
        <td key="timeIn" className="px-6 py-3 whitespace-nowrap text-xs text-slate-500">{rec.timeIn}</td>,
        <td key="name" className="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-900 truncate max-w-[150px]">{rec.name}</td>,
        <td key="dept" className="px-6 py-3 whitespace-nowrap text-xs text-slate-600 font-medium">{rec.department}</td>,
        <td key="reason" className="px-6 py-3 text-xs text-slate-600 font-medium truncate max-w-[185px]" title={rec.reason}>{rec.reason}</td>,
        <td key="dest" className="px-6 py-3 text-xs text-slate-500 truncate max-w-[125px]">{rec.dest}</td>,
        <td key="status" className="px-6 py-3 whitespace-nowrap text-right">{getStatusBadge(rec.status)}</td>
      ];
    } else if (tabType === 'agenda') {
      const rec = row as AgendaRecord;
      return [
        <td key="date" className="px-6 py-3 whitespace-nowrap text-xs font-semibold text-slate-700">{rec.dateStr}</td>,
        <td key="timeStart" className="px-6 py-3 whitespace-nowrap text-xs text-slate-500">{rec.timeStart}</td>,
        <td key="timeEnd" className="px-6 py-3 whitespace-nowrap text-xs text-slate-500">{rec.timeEnd}</td>,
        <td key="event" className="px-6 py-3 text-xs font-bold text-slate-900 truncate max-w-[200px]" title={rec.event}>{rec.event}</td>,
        <td key="room" className="px-6 py-3 whitespace-nowrap text-xs text-slate-800 font-bold">{rec.room}</td>,
        <td key="org" className="px-6 py-3 whitespace-nowrap text-xs text-slate-600 font-medium truncate max-w-[155px]">{rec.organizer}</td>,
        <td key="status" className="px-6 py-3 whitespace-nowrap text-right">{getStatusBadge(rec.status)}</td>
      ];
    } else {
      const rec = row as SaprasRecord;
      return [
        <td key="date" className="px-6 py-3 whitespace-nowrap text-xs font-semibold text-slate-700">{rec.dateStr}</td>,
        <td key="itemName" className="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-900">{rec.itemName}</td>,
        <td key="quantity" className="px-6 py-3 whitespace-nowrap text-xs text-slate-600 font-mono text-center">
          <span className="bg-slate-100 px-2.5 py-0.5 rounded text-slate-700 font-black">
            {rec.quantity}
          </span>
        </td>,
        <td key="category" className="px-6 py-3 whitespace-nowrap text-xs text-slate-500 font-medium">{rec.category}</td>,
        <td key="req" className="px-6 py-3 whitespace-nowrap text-xs text-slate-600 font-medium truncate max-w-[180px]">{rec.requester}</td>,
        <td key="status" className="px-6 py-3 whitespace-nowrap text-right">{getStatusBadge(rec.status)}</td>
      ];
    }
  };

  return (
    <div id="data-table-container" className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col pt-5 shadow-sm">
      
      {/* Table Header Actions - Responsive Padding & Layout */}
      <div className="px-4 sm:px-5 pb-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200">
        <div>
          <h4 className="text-base font-bold text-slate-800 tracking-tight">Rincian Data Mentah</h4>
          <p className="text-xs text-slate-400 mt-1">Daftar lengkap record yang lolos kriteria penyaringan aktif</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {/* Search box */}
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kata kunci..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-60 pl-9 pr-4 py-1.5 border border-slate-350 bg-white rounded text-xs focus:ring-1 focus:ring-slate-450 focus:outline-none transition-all duration-150 text-slate-800 font-medium"
            />
          </div>

          {/* Export to excel */}
          <button
            onClick={handleExportToExcel}
            disabled={filteredData.length === 0}
            className="flex items-center justify-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded text-xs transition duration-150 shadow-sm whitespace-nowrap cursor-pointer active:scale-98 w-full sm:w-auto mt-1 sm:mt-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Excel</span>
          </button>

          {/* Export to PDF */}
          <button
            onClick={handleExportToPdf}
            disabled={filteredData.length === 0}
            className="flex items-center justify-center gap-1.5 px-4 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold rounded text-xs transition duration-150 shadow-sm whitespace-nowrap cursor-pointer active:scale-98 w-full sm:w-auto"
          >
            <FileText className="w-4 h-4" />
            <span>Ekspor PDF</span>
          </button>
        </div>

        {/* Mobile Sorting Selectors - Hidden on Desktop, Touch-Friendly on Mobile */}
        <div className="flex md:hidden flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 w-full">
          <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest">Urutan Data:</span>
          <div className="flex-1 min-w-[150px]">
            <select
              value={sortField}
              onChange={(e) => {
                setSortField(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full border border-slate-300 bg-white rounded px-2.5 py-1.5 text-xs text-slate-700 font-bold focus:ring-1 focus:ring-slate-450 outline-none"
            >
              {headers.map(h => (
                <option key={h.key} value={h.key}>Urutkan: {h.label}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-black rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-1 cursor-pointer active:scale-95 transition"
          >
            <span>{sortOrder === 'asc' ? 'ASC' : 'DESC'}</span>
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Main Grid View Switcher */}
      <div className="w-full">
        {paginatedData.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center text-slate-400">
            <HelpCircle className="w-12 h-12 mb-2 stroke-1" />
            <p className="text-sm">Tidak ada record data yang sesuai penyaringan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50">
                <tr>
                  {headers.map((h, index) => (
                    <th
                      key={h.key}
                      onClick={() => handleSort(h.key)}
                      className={`px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 select-none cursor-pointer hover:text-slate-800 transition-colors duration-150 ${
                        index === headers.length - 1 ? 'text-right' : ''
                      }`}
                    >
                      <div className={`flex items-center gap-1.5 ${index === headers.length - 1 ? 'justify-end' : ''}`}>
                        <span>{h.label}</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedData.map((row, idx) => (
                  <tr 
                    key={row.id || idx}
                    className="hover:bg-slate-50/50 transition-all duration-150"
                  >
                    {getRowCells(row)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      <div className="px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
          Daftar {filteredData.length > 0 ? (currentPage - 1) * rowsPerPage + 1 : 0} – {Math.min(currentPage * rowsPerPage, filteredData.length)} dari {filteredData.length} records
        </span>

        <div className="flex items-center gap-5">
          {/* Rows selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Baris:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-200 bg-white text-[10px] font-bold rounded px-1.5 py-0.5 focus:outline-none text-slate-700"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          {/* Navigation keys */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-2 py-1 text-[10px] font-bold rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer"
            >
              «
            </button>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-2 py-1 text-[10px] font-bold rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer flex items-center justify-center"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold text-slate-600 px-1 uppercase tracking-tight">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-2 py-1 text-[10px] font-bold rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer flex items-center justify-center"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="px-2 py-1 text-[10px] font-bold rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer"
            >
              »
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}

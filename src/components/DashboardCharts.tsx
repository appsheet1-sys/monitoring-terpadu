/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart
} from 'recharts';
import { INDON_MONTHS } from '../utils/dataMapper';
import { Calendar, BarChart3, TrendingUp, HelpCircle, Wrench } from 'lucide-react';
import { motion } from 'motion/react';

interface ChartDataPoint {
  month: string;
  monthIndex: number;
  total: number;
  disetujui: number;
  menunggu: number;
  ditolak: number;
  pribadi?: number;
  tugasLuar?: number;
}

interface BreakdownDataPoint {
  name: string;
  value: number;
}

interface DashboardChartsProps {
  data: any[];
  tabType: 'ijin' | 'agenda' | 'sapras';
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#8b5cf6'];

export default function DashboardCharts({ data, tabType }: DashboardChartsProps) {
  const [metricFilter, setMetricFilter] = useState<string>('all');
  const [chartView, setChartView] = useState<'trend' | 'distribution'>('distribution');
  const [teknisiChartView, setTeknisiChartView] = useState<'trend' | 'distribution'>('distribution');

  // Reset sub-filter when active tab changes
  React.useEffect(() => {
    setMetricFilter('all');
  }, [tabType]);

  // Compute monthly data from Jan to the max month present in the dataset
  const monthlyData = useMemo(() => {
    // Initialize points for all 12 months
    const monthPoints: ChartDataPoint[] = INDON_MONTHS.map((name, index) => ({
      month: name.substring(0, 3), // short name e.g. "Jan", "Feb"
      monthIndex: index,
      total: 0,
      disetujui: 0,
      menunggu: 0,
      ditolak: 0,
      pribadi: 0,
      tugasLuar: 0,
    }));

    // Fill data if months match
    data.forEach(item => {
      if (item.monthIndex !== undefined && item.monthIndex >= 0 && item.monthIndex < 12) {
        const point = monthPoints[item.monthIndex];
        point.total += 1;
        
        const status = (item.status || '').toLowerCase();
        if (status === 'disetujui') {
          point.disetujui += 1;
        } else if (status === 'menunggu') {
          point.menunggu += 1;
        } else if (status === 'ditolak') {
          point.ditolak += 1;
        }

        const catLower = (item.categoryOut || '').toLowerCase();
        if (catLower === 'pribadi') {
          point.pribadi += (point.pribadi || 0) + 1;
        } else if (catLower === 'tugas luar' || catLower === 'dinas') {
          point.tugasLuar += (point.tugasLuar || 0) + 1;
        }
      }
    });

    // Find the latest month with any data
    let lastWithData = 11; // default to dec
    for (let i = 11; i >= 0; i--) {
      if (monthPoints[i].total > 0) {
        lastWithData = i;
        break;
      }
    }

    // Return months from Jan (0) up to the latest running/recorded month
    return monthPoints.slice(0, lastWithData + 1);
  }, [data]);

  // Compute breakdown of categories/departments/locations based on active tab
  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    
    data.forEach(item => {
      let key = 'Lain-lain';
      if (tabType === 'ijin') {
        key = item.categoryOut || 'Pribadi';
      } else if (tabType === 'agenda') {
        key = item.room || 'Ruangan';
      } else if (tabType === 'sapras') {
        key = item.category || 'Sapras';
      }
      
      counts[key] = (counts[key] || 0) + 1;
    });

    const list: BreakdownDataPoint[] = Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));

    // Sort descending and take top 6, rest as "Lainnya"
    list.sort((a, b) => b.value - a.value);
    if (list.length > 6) {
      const top = list.slice(0, 5);
      const remaining = list.slice(5).reduce((acc, curr) => acc + curr.value, 0);
      top.push({ name: 'Lain-lain', value: remaining });
      return top;
    }
    
    return list;
  }, [data, tabType]);

  const teknisiBreakdown = useMemo(() => {
    if (tabType !== 'sapras') return [];
    const counts: Record<string, number> = {};
    
    data.forEach(item => {
      const key = item.teknisi || 'Tidak Ada';
      counts[key] = (counts[key] || 0) + 1;
    });

    const list: BreakdownDataPoint[] = Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));

    list.sort((a, b) => b.value - a.value);
    
    if (list.length > 6) {
      const top = list.slice(0, 5);
      const remaining = list.slice(5).reduce((acc, curr) => acc + curr.value, 0);
      top.push({ name: 'Lainnya', value: remaining });
      return top;
    }
    
    return list;
  }, [data, tabType]);

  const activeCategoryLabel = {
    ijin: 'Distribusi Kategori Keluar',
    agenda: 'Penggunaan Ruangan',
    sapras: 'Distribusi Kategori Sapras',
  }[tabType];

  return (
    <div className="flex flex-col gap-6">
      <div id="chart-section" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Monthly Trend Card */}
      <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-xl flex flex-col justify-between shadow-sm">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-700 bg-slate-100/95 px-2.5 py-1 rounded-full border border-slate-250">
                Januari s/d Bulan Berjalan
              </span>
              <h4 className="text-base font-bold text-slate-850 mt-2 flex items-center gap-2 tracking-tight">
                <BarChart3 className="w-4.5 h-4.5 text-slate-700" />
                Tren Performa Bulanan
              </h4>
            </div>
            
            {/* Metric Slicer Controls - Optimized Toggles for Mobile/Desktop Touch */}
            {tabType === 'ijin' && (
              <div className="flex flex-wrap items-center gap-1 w-full sm:w-auto">
                <button
                  onClick={() => setMetricFilter('all')}
                  className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 text-xs font-black rounded transition-all duration-150 cursor-pointer text-center ${
                    metricFilter === 'all'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  Semua
                </button>
                <button
                  onClick={() => setMetricFilter('pribadi')}
                  className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 text-xs font-black rounded transition-all duration-150 cursor-pointer text-center ${
                    metricFilter === 'pribadi'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  Pribadi
                </button>
                <button
                  onClick={() => setMetricFilter('tugasLuar')}
                  className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 text-xs font-black rounded transition-all duration-150 cursor-pointer text-center ${
                    metricFilter === 'tugasLuar'
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  Tugas Luar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Charts Body */}
        <div className="h-80 w-full">
          {monthlyData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <HelpCircle className="w-12 h-12 mb-2 stroke-1" />
              <p>Data tidak ditemukan untuk periode ini</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="totalColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#1e293b',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '11px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Legend 
                  verticalAlign="top"
                  height={36}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}
                />
                
                {/* Always draw Bar for volume background */}
                <Bar 
                  name="Volume Transaksi" 
                  dataKey="total" 
                  fill="#3182ce" 
                  radius={[6, 6, 0, 0]} 
                  maxBarSize={38} 
                  opacity={0.35} 
                />

                {/* Draw dynamic trend lines/bars based on user metric selection */}
                {metricFilter === 'all' && (
                  <Line 
                    name={tabType === 'ijin' ? "Tren Seluruh Ijin" : "Tren Kegiatan"} 
                    type="monotone" 
                    dataKey="total" 
                    stroke="#2563eb" 
                    strokeWidth={3} 
                    dot={{ r: 5, strokeWidth: 2 }}
                    activeDot={{ r: 7 }}
                  />
                )}
                {tabType === 'ijin' && (
                  <>
                    {metricFilter === 'pribadi' && (
                      <Line 
                        name="Tren Pribadi" 
                        type="monotone" 
                        dataKey="pribadi" 
                        stroke="#6366f1" 
                        strokeWidth={3} 
                        dot={{ r: 5, fill: '#6366f1', strokeWidth: 2 }}
                      />
                    )}
                    {metricFilter === 'tugasLuar' && (
                      <Line 
                        name="Tren Tugas Luar" 
                        type="monotone" 
                        dataKey="tugasLuar" 
                        stroke="#ec4899" 
                        strokeWidth={3} 
                        dot={{ r: 5, fill: '#ec4899', strokeWidth: 2 }}
                      />
                    )}
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Category Breakdown Card */}
      <div className="bg-white border border-slate-200 p-5 rounded-xl flex flex-col justify-between shadow-sm">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
                Proporsi Layanan
              </span>
              <h4 className="text-base font-bold text-slate-800 mt-1.5 flex items-center gap-2 tracking-tight">
                <TrendingUp className="w-4.5 h-4.5 text-emerald-600" />
                {activeCategoryLabel}
              </h4>
            </div>
            
            <div className="flex gap-1 bg-slate-50 border border-slate-200 p-1 rounded-xl shadow-inner">
              <button
                onClick={() => setChartView('trend')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${chartView === 'trend' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
                title="Bar Chart"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setChartView('distribution')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${chartView === 'distribution' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
                title="Pie Chart"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Charts Body */}
        <div className="h-56 w-full flex items-center justify-center mt-4">
          {categoryBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-slate-400">
              <HelpCircle className="w-10 h-10 mb-2 stroke-1" />
              <p className="text-sm">Data kosong</p>
            </div>
          ) : chartView === 'trend' ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown}
                layout="vertical"
                margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#1e293b',
                    fontSize: '11px'
                  }}
                />
                <Bar 
                  dataKey="value" 
                  name="Jumlah"
                  radius={[0, 4, 4, 0]}
                  barSize={12}
                >
                  {categoryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      color: '#1e293b',
                      fontSize: '11px'
                    }}
                  />
                  <Pie
                    data={categoryBreakdown}
                    cx="50%"
                    cy="45%"
                    innerRadius={48}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    labelLine={false}
                    label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                      const RADIAN = Math.PI / 180;
                      const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                      const x = cx + radius * Math.cos(-midAngle * RADIAN);
                      const y = cy + radius * Math.sin(-midAngle * RADIAN);
                      if (percent < 0.05) return null; // hide for tiny slices to avoid overlap
                      return (
                        <text
                          x={x}
                          y={y}
                          fill="#ffffff"
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="text-[10px] font-black drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)] font-mono"
                        >
                          {`${(percent * 100).toFixed(0)}%`}
                        </text>
                      );
                    }}
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              {/* Overlaid total inside the donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-[-10px]">
                <span className="text-2xl font-black text-slate-800 tracking-tight">
                  {data.length}
                </span>
                <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">TOTAL DATA</span>
              </div>
            </div>
          )}
        </div>

        {/* Legend labels with elegant card-badges showing count & percentages */}
        <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-600">
          {(() => {
            const totalVal = categoryBreakdown.reduce((sum, item) => sum + item.value, 0);
            return categoryBreakdown.map((entry, index) => {
              const pct = totalVal ? ((entry.value / totalVal) * 100).toFixed(1) : '0';
              return (
                <div 
                  key={entry.name} 
                  className="flex items-center justify-between gap-1.5 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 p-2 rounded-lg transition-all duration-200 select-none shadow-sm"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div 
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-white shadow-sm" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }} 
                    />
                    <span className="font-bold text-slate-700 truncate" title={entry.name}>
                      {entry.name}
                    </span>
                  </div>
                  <div className="font-mono flex items-center gap-1 flex-shrink-0">
                    <span className="text-slate-800 font-black">{entry.value}</span>
                    <span className="text-[9px] bg-white border border-slate-200 text-slate-600 font-bold px-1 rounded">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>
    </div>

      {/* Only for sapras tab: Teknisi Breakdown Card */}
      {tabType === 'sapras' && (
        <div id="teknisi-chart-section" className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded">
                Distribusi Pekerjaan
              </span>
              <h4 className="text-base font-bold text-slate-800 mt-1.5 flex items-center gap-2 tracking-tight">
                <Wrench className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
                Distribusi Berdasarkan Kolom Teknisi
              </h4>
            </div>
            
            <div className="flex gap-1 bg-slate-50 border border-slate-200 p-1 rounded-xl shadow-inner self-start sm:self-auto">
              <button
                onClick={() => setTeknisiChartView('trend')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${teknisiChartView === 'trend' ? 'bg-white shadow-sm text-slate-800 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
                title="Bar Chart"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTeknisiChartView('distribution')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${teknisiChartView === 'distribution' ? 'bg-white shadow-sm text-slate-800 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
                title="Pie Chart"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Chart Column */}
            <div className="h-64 w-full flex items-center justify-center relative">
              {teknisiBreakdown.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <HelpCircle className="w-10 h-10 mb-2 stroke-1" />
                  <p className="text-sm">Data kosong</p>
                </div>
              ) : teknisiChartView === 'trend' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={teknisiBreakdown}
                    layout="vertical"
                    margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      tick={{ fill: '#64748b', fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      width={90}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        color: '#1e293b',
                        fontSize: '11px'
                      }}
                    />
                    <Bar 
                      dataKey="value" 
                      name="Jumlah Laporan"
                      radius={[0, 4, 4, 0]}
                      barSize={14}
                    >
                      {teknisiBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          color: '#1e293b',
                          fontSize: '11px'
                        }}
                      />
                      <Pie
                        data={teknisiBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        labelLine={false}
                        label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                          const RADIAN = Math.PI / 180;
                          const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                          const x = cx + radius * Math.cos(-midAngle * RADIAN);
                          const y = cy + radius * Math.sin(-midAngle * RADIAN);
                          if (percent < 0.05) return null;
                          return (
                            <text
                              x={x}
                              y={y}
                              fill="#ffffff"
                              textAnchor="middle"
                              dominantBaseline="central"
                              className="text-[10px] font-black drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)] font-mono"
                            >
                              {`${(percent * 100).toFixed(0)}%`}
                            </text>
                          );
                        }}
                      >
                        {teknisiBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Overlaid total inside the donut */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-black text-slate-800 tracking-tight">
                      {data.length}
                    </span>
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">TOTAL PEKERJAAN</span>
                  </div>
                </div>
              )}
            </div>

            {/* List and Workload Progress Column */}
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Beban Kerja Teknisi (Jumlah Laporan)
              </span>
              <div className="max-h-[220px] overflow-y-auto pr-1 flex flex-col gap-2">
                {(() => {
                  const totalVal = teknisiBreakdown.reduce((sum, item) => sum + item.value, 0);
                  return teknisiBreakdown.map((entry, index) => {
                    const pctNum = totalVal ? (entry.value / totalVal) * 100 : 0;
                    const pct = pctNum.toFixed(1);
                    const color = COLORS[index % COLORS.length];
                    return (
                      <div 
                        key={entry.name} 
                        className="bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 p-2.5 rounded-xl transition-all duration-200 shadow-sm flex flex-col justify-center"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <div 
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-white shadow-sm" 
                              style={{ backgroundColor: color }} 
                            />
                            <span className="font-bold text-slate-700 truncate text-xs">
                              {entry.name}
                            </span>
                          </div>
                          <div className="font-mono flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-800 font-extrabold">{entry.value} Tiket</span>
                            <span className="text-[9px] bg-white border border-slate-200 text-slate-600 font-bold px-1 rounded">
                              {pct}%
                            </span>
                          </div>
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500 ease-out"
                            style={{ 
                              width: `${pctNum}%`,
                              backgroundColor: color
                            }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

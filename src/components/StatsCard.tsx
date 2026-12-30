/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description: string;
  colorScheme: 'emerald' | 'blue' | 'amber' | 'rose' | 'indigo';
}

export default function StatsCard({
  title,
  value,
  icon: Icon,
  description,
  colorScheme
}: StatsCardProps) {
  const schemeClasses = {
    emerald: {
      leftPill: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.35)]',
      text: 'text-emerald-700',
      iconContainer: 'bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-[2px_2px_12px_rgba(16,185,129,0.06)]',
      gradient: 'from-white via-white to-emerald-50/15',
    },
    blue: {
      leftPill: 'bg-slate-700 shadow-[0_0_8px_rgba(71,85,105,0.35)]',
      text: 'text-slate-800',
      iconContainer: 'bg-slate-100/80 text-slate-705 border border-slate-200/85 shadow-[2px_2px_12px_rgba(71,85,105,0.06)]',
      gradient: 'from-white via-white to-slate-50/20',
    },
    amber: {
      leftPill: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.35)]',
      text: 'text-amber-700',
      iconContainer: 'bg-amber-50 text-amber-600 border border-amber-100 shadow-[2px_2px_12px_rgba(217,119,6,0.06)]',
      gradient: 'from-white via-white to-amber-50/15',
    },
    rose: {
      leftPill: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.35)]',
      text: 'text-rose-700',
      iconContainer: 'bg-rose-50 text-rose-600 border border-rose-100 shadow-[2px_2px_12px_rgba(225,29,72,0.06)]',
      gradient: 'from-white via-white to-rose-50/15',
    },
    indigo: {
      leftPill: 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.35)]',
      text: 'text-indigo-700',
      iconContainer: 'bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-[2px_2px_12px_rgba(79,70,229,0.06)]',
      gradient: 'from-white via-white to-indigo-50/15',
    },
  };

  const currentScheme = schemeClasses[colorScheme] || schemeClasses.indigo;

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      id={`stats-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
      className={`relative pl-7 pr-5 py-5 bg-gradient-to-br ${currentScheme.gradient} rounded-2xl border border-slate-200/85 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-300`}
    >
      <div className={`absolute left-2.5 top-4 bottom-4 w-1.2 rounded-full ${currentScheme.leftPill}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{title}</p>
          <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none font-sans">
            {value}
          </h3>
        </div>
        <div className={`p-2.5 rounded-xl transition-colors duration-200 shrink-0 ${currentScheme.iconContainer}`}>
          <Icon className="w-5.5 h-5.5 stroke-[2]" />
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
        <span>{description}</span>
      </div>
    </motion.div>
  );
}

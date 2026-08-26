import React from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Calendar,
  Pill,
  FileText,
  CreditCard,
  Settings,
  Lock,
} from 'lucide-react';
import { NavItem } from '../types';

const navItems: NavItem[] = [
  { label: 'Overview Shell', href: '#', iconName: 'Dashboard' },
  { label: 'Patient Management', href: '#', iconName: 'Patients', badge: 'Phase 02' },
  { label: 'Doctor Roster', href: '#', iconName: 'Doctors', badge: 'Phase 03' },
  { label: 'Appointments', href: '#', iconName: 'Appointments', badge: 'Phase 04' },
  { label: 'Pharmacy & Stock', href: '#', iconName: 'Pharmacy', badge: 'Phase 05' },
  { label: 'Laboratory', href: '#', iconName: 'Laboratory', badge: 'Phase 06' },
  { label: 'Billing & Invoices', href: '#', iconName: 'Billing', badge: 'Phase 07' },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-4rem)] sticky top-16">
      <div className="p-4 border-b border-slate-100">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">ERP Navigation</h2>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item, idx) => {
          const isCurrentPhase = idx === 0;
          return (
            <a
              key={item.label}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                isCurrentPhase
                  ? 'bg-sky-50 text-sky-700 font-semibold border border-sky-100'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                {idx === 0 && <LayoutDashboard className="h-4 w-4 text-sky-600" />}
                {idx === 1 && <Users className="h-4 w-4" />}
                {idx === 2 && <UserCheck className="h-4 w-4" />}
                {idx === 3 && <Calendar className="h-4 w-4" />}
                {idx === 4 && <Pill className="h-4 w-4" />}
                {idx === 5 && <FileText className="h-4 w-4" />}
                {idx === 6 && <CreditCard className="h-4 w-4" />}
                <span>{item.label}</span>
              </div>
              {item.badge ? (
                <span className="inline-flex items-center gap-1 text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                  <Lock className="h-2.5 w-2.5" />
                  {item.badge}
                </span>
              ) : null}
            </a>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <a
          href="#"
          className="flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-50"
        >
          <Settings className="h-4 w-4 text-slate-400" />
          <span>System Settings</span>
        </a>
      </div>
    </aside>
  );
};

import React from 'react';
import { Activity, Bell, User } from 'lucide-react';
import { useHealthCheck } from '../hooks/useHealthCheck';

export interface HeaderProps {
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ title = 'Sanjeevni Hospital ERP' }) => {
  const { status, loading, error } = useHealthCheck();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="px-6 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-lg bg-sky-600 flex items-center justify-center text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-none">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">Enterprise Hospital Management</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full text-xs font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                loading ? 'bg-amber-400 animate-pulse' : error ? 'bg-red-500' : 'bg-emerald-500'
              }`}
            />
            <span className="text-slate-700">
              API Status:{' '}
              <strong className={error ? 'text-red-600' : 'text-emerald-700'}>
                {loading ? 'Connecting...' : error ? 'Offline' : status?.message || 'Online'}
              </strong>
            </span>
          </div>

          <button className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
            <Bell className="h-5 w-5" />
          </button>
          <div className="h-8 w-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-600">
            <User className="h-4 w-4" />
          </div>
        </div>
      </div>
    </header>
  );
};

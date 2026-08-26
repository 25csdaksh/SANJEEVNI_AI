import React from 'react';
import { Activity } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-md shadow-sky-200">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-lg leading-tight">Sanjeevni ERP</h1>
            <p className="text-xs text-sky-600 font-medium">Hospital Management Platform</p>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
            Phase 01: Foundation
          </span>
        </div>
      </div>
    </header>
  );
};

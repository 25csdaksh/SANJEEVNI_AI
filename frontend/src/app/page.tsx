'use client';

import React from 'react';
import { AppLayout } from '../layouts/AppLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/Card';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { ErrorMessage } from '../components/ErrorMessage';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { TestForm } from '../features/demo/TestForm';
import { Server, ShieldCheck, Layers, Cpu, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function Home() {
  const { status, loading, error, checkHealth } = useHealthCheck();

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-sky-900 via-sky-800 to-indigo-900 rounded-2xl p-8 text-white shadow-xl">
          <div className="max-w-3xl">
            <span className="bg-sky-400/20 text-sky-200 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
              Phase 01 — Frontend Foundation
            </span>
            <h2 className="text-3xl font-extrabold mt-3 tracking-tight">
              Hospital ERP System Interface Shell
            </h2>
            <p className="text-sky-100 mt-2 text-sm leading-relaxed">
              Modular frontend application shell constructed with Next.js 14 App Router, TypeScript strict mode, Tailwind CSS, Axios, React Hook Form, and Zod validation.
            </p>
          </div>
        </div>

        {/* System Health Check Component */}
        <Card className="border-sky-100">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-sky-600" />
                  API Service Connectivity Monitor
                </CardTitle>
                <CardDescription>
                  Centralized Axios client connecting to <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-sky-700 text-xs">NEXT_PUBLIC_API_URL</code>
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={checkHealth} disabled={loading} className="gap-2">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh Status
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loading message="Checking connection to backend health endpoint..." size="sm" />
            ) : error ? (
              <ErrorMessage
                title="Backend API Connection Offline"
                message={error}
                onRetry={checkHealth}
              />
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start space-x-3 text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm">{status?.message || 'API Health Verified'}</h4>
                  <p className="text-xs text-emerald-700 mt-1">
                    Backend service is responding cleanly at <code className="font-mono bg-emerald-100 px-1 rounded">/api/v1/health</code>.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Foundation Verification Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Tech Stack Matrix */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Layers className="h-4 w-4 text-sky-600" />
                  Frontend Architecture Modules
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600">
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="font-medium text-slate-700">Next.js 14 App Router</span>
                  <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded">Active</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="font-medium text-slate-700">TypeScript Strict Mode</span>
                  <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded">No Any</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="font-medium text-slate-700">Tailwind CSS Styling</span>
                  <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded">Configured</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="font-medium text-slate-700">Axios API Client</span>
                  <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded">Interceptor Ready</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="font-medium text-slate-700">React Hook Form + Zod</span>
                  <span className="text-emerald-600 font-semibold bg-emerald-100 px-2 py-0.5 rounded">Validated</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  Reusable Component Inventory
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Button</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Card</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Input</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Header</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Sidebar</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">Loading</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">ErrorMessage</div>
                <div className="p-2 border rounded-lg bg-slate-50 text-slate-700 font-mono text-center">AppLayout</div>
              </CardContent>
            </Card>
          </div>

          {/* Test Form Component */}
          <div>
            <TestForm />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

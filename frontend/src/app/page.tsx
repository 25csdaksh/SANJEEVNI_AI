'use client';

import React from 'react';
import { MainLayout } from '../layouts/main-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { useHealthCheck } from '../hooks/use-health-check';
import { Server, Database, Layers, ShieldCheck, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Home() {
  const { data, loading, error, refetch } = useHealthCheck();

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-sky-900 via-sky-800 to-indigo-900 rounded-2xl p-8 text-white shadow-xl">
          <div className="max-w-3xl">
            <span className="bg-sky-400/20 text-sky-200 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
              Phase 01 — Project Foundation
            </span>
            <h2 className="text-3xl font-extrabold mt-3 tracking-tight">
              Hospital ERP Management System Architecture
            </h2>
            <p className="text-sky-100 mt-2 text-sm leading-relaxed">
              Clean monorepo workspace initialized with Next.js 14, TypeScript, Express.js REST API v1, PostgreSQL with Prisma ORM, Redis caching, and BullMQ background queue infrastructure.
            </p>
          </div>
        </div>

        {/* API Health Monitor Section */}
        <Card className="border-sky-100 bg-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-sky-600" />
                  Backend Health Verification
                </CardTitle>
                <CardDescription>
                  Endpoints live at <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded font-mono text-sky-700">/api/v1/health</code>
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={refetch} disabled={loading} className="gap-2">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Check System Status
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center space-x-3 py-4 text-slate-500 text-sm">
                <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
                <span>Checking API connectivity to Express backend...</span>
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3 text-red-800">
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm">Connection Warning</h4>
                  <p className="text-xs text-red-600 mt-1">{error}</p>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start space-x-3 text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm">{data?.message || 'API is healthy'}</h4>
                  <p className="text-xs text-emerald-700 mt-1">
                    API Response Status: <span className="font-semibold text-emerald-800">200 OK</span> (Success flag: {data?.success ? 'true' : 'false'})
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Foundation Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-4 w-4 text-sky-600" />
                Database Engine
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-2">
              <p><strong>Primary Storage:</strong> PostgreSQL 16</p>
              <p><strong>ORM Layer:</strong> Prisma ORM</p>
              <p><strong>Host:</strong> localhost:5432</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-600" />
                Queue & Cache
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-2">
              <p><strong>Caching:</strong> Redis 7</p>
              <p><strong>Background Jobs:</strong> BullMQ</p>
              <p><strong>Host:</strong> localhost:6379</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sky-600" />
                Security Baseline
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 space-y-2">
              <p><strong>Headers:</strong> Helmet Security</p>
              <p><strong>Protection:</strong> CORS & Rate Limiter</p>
              <p><strong>Hashing:</strong> bcryptjs Foundation</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

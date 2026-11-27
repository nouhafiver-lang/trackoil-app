import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { AuthProvider } from '@/lib/AuthContext';
import { LanguageProvider } from '@/lib/LanguageContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import ScrollToTop from '@/components/ScrollToTop';
import { Toaster } from '@/components/ui/toaster';
import PageNotFound from '@/lib/PageNotFound';

import Landing from '@/pages/Landing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Pricing from '@/pages/Pricing';
import Mfa from '@/pages/Mfa';
import OAuthConsent from '@/pages/OAuthConsent';

import Dashboard from '@/pages/Dashboard';
import Producers from '@/pages/Producers';
import Parcels from '@/pages/Parcels';
import Harvests from '@/pages/Harvests';
import Creates from '@/pages/Creates';
import Transports from '@/pages/Transports';
import HarvestCalculator from '@/pages/HarvestCalculator';
import SuperCalculator from '@/pages/SuperCalculator';
import Batches from '@/pages/Batches';
import BatchDetail from '@/pages/BatchDetail';
import Analysis from '@/pages/Analysis';
import InventoryManagement from '@/pages/InventoryManagement';
import Shipments from '@/pages/Shipments';
import Logistics from '@/pages/Logistics';
import LogisticsMap from '@/pages/LogisticsMap';
import GpsIntegration from '@/pages/GpsIntegration';
import Sync from '@/pages/Sync';
import ErpIntegration from '@/pages/ErpIntegration';
import Alerts from '@/pages/Alerts';
import Reports from '@/pages/Reports';
import OfficialReports from '@/pages/OfficialReports';
import Assistant from '@/pages/Assistant';
import ImportExport from '@/pages/ImportExport';
import StaffDirectory from '@/pages/StaffDirectory';
import ArchiveCenter from '@/pages/ArchiveCenter';
import Scan from '@/pages/Scan';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClientInstance}>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Toaster />
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/mfa" element={<Mfa />} />
              <Route path="/oauth-consent" element={<OAuthConsent />} />

              <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
                <Route element={<Layout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/producers" element={<Producers />} />
                  <Route path="/parcels" element={<Parcels />} />
                  <Route path="/harvests" element={<Harvests />} />
                  <Route path="/crates" element={<Creates />} />
                  <Route path="/transports" element={<Transports />} />
                  <Route path="/harvest-calculator" element={<HarvestCalculator />} />
                  <Route path="/maturity" element={<HarvestCalculator />} />
                  <Route path="/super-calculator" element={<SuperCalculator />} />
                  <Route path="/blend" element={<SuperCalculator />} />
                  <Route path="/batches" element={<Batches />} />
                  <Route path="/batches/:id" element={<BatchDetail />} />
                  <Route path="/analysis" element={<Analysis />} />
                  <Route path="/inventory-management" element={<InventoryManagement />} />
                  <Route path="/shipments" element={<Shipments />} />
                  <Route path="/logistics" element={<Logistics />} />
                  <Route path="/logistics-map" element={<LogisticsMap />} />
                  <Route path="/gps" element={<GpsIntegration />} />
                  <Route path="/sync" element={<Sync />} />
                  <Route path="/erp" element={<ErpIntegration />} />
                  <Route path="/alerts" element={<Alerts />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/official-reports" element={<OfficialReports />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/io" element={<ImportExport />} />
                  <Route path="/import-export" element={<ImportExport />} />
                  <Route path="/staff-directory" element={<StaffDirectory />} />
                  <Route path="/archive-center" element={<ArchiveCenter />} />
                  <Route path="/scan" element={<Scan />} />
                </Route>
              </Route>

              <Route path="*" element={<PageNotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);

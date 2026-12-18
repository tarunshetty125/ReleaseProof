import { Route, Routes } from "react-router-dom";

import { AppLayout } from "@/layouts/AppLayout.js";
import { DashboardPage } from "@/pages/DashboardPage.js";
import { LoginPage } from "@/pages/auth/LoginPage.js";
import { RegisterPage } from "@/pages/auth/RegisterPage.js";
import { NotFoundPage } from "@/pages/NotFoundPage.js";
import { ReleaseCreatePage } from "@/pages/releases/ReleaseCreatePage.js";
import { ReleaseDetailPage } from "@/pages/releases/ReleaseDetailPage.js";
import { ReleaseEditPage } from "@/pages/releases/ReleaseEditPage.js";
import { ReleasesPage } from "@/pages/releases/ReleasesPage.js";
import { RunDetailPage } from "@/pages/runs/RunDetailPage.js";
import { ServiceCreatePage } from "@/pages/services/ServiceCreatePage.js";
import { ServiceDetailPage } from "@/pages/services/ServiceDetailPage.js";
import { ServiceEditPage } from "@/pages/services/ServiceEditPage.js";
import { ServicesPage } from "@/pages/services/ServicesPage.js";
import { ProtectedRoute, PublicOnlyRoute } from "./ProtectedRoute.js";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/new" element={<ServiceCreatePage />} />
          <Route path="/services/:serviceId" element={<ServiceDetailPage />} />
          <Route path="/services/:serviceId/edit" element={<ServiceEditPage />} />
          <Route path="/releases" element={<ReleasesPage />} />
          <Route path="/releases/new" element={<ReleaseCreatePage />} />
          <Route path="/releases/:releaseId" element={<ReleaseDetailPage />} />
          <Route path="/releases/:releaseId/edit" element={<ReleaseEditPage />} />
          <Route path="/runs/:runId" element={<RunDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

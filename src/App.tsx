import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import BlankDemo from "./pages/blank-demo";
import Studio23AdminPage from "./pages/studio23-admin";
import Studio23PublicPage from "./pages/studio23-public";

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/studio-23" replace />} />
          <Route path="/studio-23" element={<Studio23PublicPage />} />
          <Route path="/studio-23-admin" element={<Navigate to="/admin" replace />} />
          <Route path="/admin" element={<Studio23AdminPage />} />
          <Route path="/admin/requests" element={<Studio23AdminPage />} />
          <Route path="/admin/appointments" element={<Studio23AdminPage />} />
          <Route path="/admin/clients" element={<Studio23AdminPage />} />
          <Route path="/admin/calendar" element={<Studio23AdminPage />} />
          <Route path="/admin/services" element={<Studio23AdminPage />} />
          <Route path="/admin/reports" element={<Studio23AdminPage />} />
          <Route path="/admin/settings" element={<Studio23AdminPage />} />
          <Route path="/admin/integrations" element={<Studio23AdminPage />} />
          <Route path="/demo" element={<BlankDemo />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

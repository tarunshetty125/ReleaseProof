import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "@/context/AuthContext.js";

import { AppRoutes } from "@/routes/AppRoutes.js";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" closeButton richColors />
      </AuthProvider>
    </BrowserRouter>
  );
}

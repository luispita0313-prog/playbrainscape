import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Index from "./pages/Index";
import Orbit from "./pages/Orbit";
import Alibi from "./pages/Alibi";
import Leap from "./pages/Leap";
import { ProgressProvider } from "./lib/progress";
import { applyRouteSeo, type RouteSeo } from "./lib/seo";
import routeSeoConfig from "./lib/routeSeo.json";
import { AuthProvider } from "./hooks/useAuth";

const ROUTE_SEO: Record<string, RouteSeo> = routeSeoConfig;

function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const routePath = pathname === "/" ? pathname : pathname.replace(/\/+$/, "");
    applyRouteSeo(ROUTE_SEO[routePath] ?? ROUTE_SEO["/"]);
  }, [pathname]);

  return null;
}

export default function App() {
  const { search } = useLocation();

  return (
    <AuthProvider>
      <ProgressProvider>
        <div className="app-shell">
          <RouteMetadata />
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/orbit" element={<Orbit key={search} />} />
              <Route path="/alibi" element={<Alibi key={search} />} />
              <Route path="/leap" element={<Leap key={search} />} />
            </Routes>
          </main>
        </div>
      </ProgressProvider>
    </AuthProvider>
  );
}

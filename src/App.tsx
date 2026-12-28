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
import { ErrorBoundary } from "./components/ErrorBoundary";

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
    <ErrorBoundary scope="PlayBrainscape" accentColor="#16161A">
      <AuthProvider>
        <ProgressProvider>
          <div className="app-shell">
            <RouteMetadata />
            <ErrorBoundary scope="Navigation" accentColor="#16161A">
              <Header />
            </ErrorBoundary>
            <main>
              <Routes>
                <Route path="/" element={<ErrorBoundary scope="Hub"><Index /></ErrorBoundary>} />
                <Route path="/orbit" element={<ErrorBoundary scope="Orbit" accentColor="#E05A47"><Orbit key={search} /></ErrorBoundary>} />
                <Route path="/alibi" element={<ErrorBoundary scope="Alibi" accentColor="#2B6CB0"><Alibi key={search} /></ErrorBoundary>} />
                <Route path="/leap" element={<ErrorBoundary scope="Leap" accentColor="#4D7C0F"><Leap key={search} /></ErrorBoundary>} />
              </Routes>
            </main>
          </div>
        </ProgressProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

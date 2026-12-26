import { Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import Index from "./pages/Index";
import Orbit from "./pages/Orbit";
import Alibi from "./pages/Alibi";
import Leap from "./pages/Leap";
import { ProgressProvider } from "./lib/progress";

export default function App() {
  return (
    <ProgressProvider>
      <div className="app-shell">
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/orbit" element={<Orbit />} />
            <Route path="/alibi" element={<Alibi />} />
            <Route path="/leap" element={<Leap />} />
          </Routes>
        </main>
      </div>
    </ProgressProvider>
  );
}

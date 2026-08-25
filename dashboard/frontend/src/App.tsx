import { useCallback } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { usePoll } from "./hooks/usePoll";
import { api } from "./lib/api";
import { POLL_INTERVAL_MS } from "./lib/constants";
import { HomePage } from "./pages/Home";
import { MinersPage } from "./pages/MinersPage";
import { LearnPage } from "./pages/Learn";
import { PrivateEvalPage } from "./pages/PrivateEvalPage";
import { SecurityPage } from "./pages/SecurityPage";
import { ScoringPage } from "./pages/Scoring";
import { TournamentDetailPage } from "./pages/TournamentDetail";
import { TournamentsPage } from "./pages/Tournaments";

function AppShell() {
  const fetchHealth = useCallback(() => api.health(), []);
  const { data: health, refresh, fetchedAt, loading } = usePoll(
    fetchHealth,
    POLL_INTERVAL_MS,
  );

  return (
    <Layout
      healthStatus={health?.status}
      fetchedAt={fetchedAt}
      onRefresh={refresh}
      loading={loading}
    >
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="tournaments" element={<TournamentsPage />} />
        <Route path="tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="miners" element={<MinersPage />} />
        <Route path="private-eval" element={<PrivateEvalPage />} />
        <Route path="security" element={<SecurityPage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="scoring" element={<ScoringPage />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

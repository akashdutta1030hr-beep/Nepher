import type {
  GuideSection,
  HealthResponse,
  EvalPhasesResponse,
  SecurityResponse,
  LeaderboardResponse,
  MinersResponse,
  OverviewResponse,
  SubmissionsResponse,
  TournamentDetail,
  TournamentSummary,
  WalletStatus,
} from "./types";

const BASE = "/api";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => fetchJson<HealthResponse>("/health"),
  overview: () => fetchJson<OverviewResponse>("/overview"),
  tournaments: () => fetchJson<TournamentSummary[]>("/tournaments"),
  tournament: (id: string) => fetchJson<TournamentDetail>(`/tournaments/${id}`),
  leaderboard: (id: string, phase: string, limit = 20, offset = 0) =>
    fetchJson<LeaderboardResponse>(
      `/tournaments/${id}/leaderboard?phase=${phase}&limit=${limit}&offset=${offset}`,
    ),
  submissions: (
    id: string,
    phase: string,
    limit = 50,
    offset = 0,
    includeChain = true,
  ) =>
    fetchJson<SubmissionsResponse>(
      `/tournaments/${id}/submissions?phase=${phase}&limit=${limit}&offset=${offset}&include_chain=${includeChain}`,
    ),
  miners: (id: string, phase: string, includeChain = true) =>
    fetchJson<MinersResponse>(
      `/tournaments/${id}/miners?phase=${phase}&include_chain=${includeChain}`,
    ),
  wallet: () => fetchJson<WalletStatus>("/wallet"),
  guides: () => fetchJson<{ sections: GuideSection[] }>("/guides"),
  guide: (id: string) => fetchJson<GuideSection>(`/guides/${id}`),
  security: () => fetchJson<SecurityResponse>("/security"),
  evalPhases: (id: string) =>
    fetchJson<EvalPhasesResponse>(`/tournaments/${id}/eval-phases`),
};

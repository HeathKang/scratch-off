export interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Lightweight API route ready for future features (e.g., custom gift cards, leaderboard)
    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        app: 'scratch-off-sim',
        timestamp: new Date().toISOString(),
      });
    }

    // Serve static SPA assets built by Vite (./dist)
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

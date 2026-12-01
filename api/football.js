const responseCache = new Map();

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.API_SPORTS_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "API_SPORTS_KEY is missing from Vercel Environment Variables."
    });
  }

  const mode = typeof req.query.mode === "string" ? req.query.mode : "date";
  const params = new URLSearchParams();

  if (mode === "details") {
    const fixture = typeof req.query.fixture === "string" ? req.query.fixture : "";
    if (!/^\d+$/.test(fixture)) {
      return res.status(400).json({ error: "A valid fixture ID is required." });
    }
    params.set("fixture", fixture);
  } else if (mode === "live") {
    params.set("live", "all");
  } else if (mode === "date") {
    const date = typeof req.query.date === "string" ? req.query.date : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        error: "A valid date in YYYY-MM-DD format is required."
      });
    }
    params.set("date", date);
  } else if (mode === "upcoming") {
    const from = typeof req.query.from === "string" ? req.query.from : "";
    const to = typeof req.query.to === "string" ? req.query.to : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return res.status(400).json({ error: "Valid from and to dates are required." });
    }
    params.set("from", from);
    params.set("to", to);
    params.set("status", "NS");
    params.set("timezone", "Africa/Lagos");
  } else {
    return res.status(400).json({ error: "Unsupported mode." });
  }

  const cacheKey = mode === "details"
    ? `details:${params.toString()}:${req.query.homeTeam || ""}:${req.query.awayTeam || ""}`
    : `${mode}:${params.toString()}`;
  const cacheTtl = mode === "live" ? 15 * 60 * 1000
    : mode === "upcoming" ? 6 * 60 * 60 * 1000
    : mode === "details" ? 30 * 60 * 1000
    : 30 * 60 * 1000;
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader("Cache-Control", `s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}`);
    return res.status(200).json(cached.payload);
  }

  try {
    if (mode === "details") {
      const headers = { "x-apisports-key": apiKey };
      const fixture = params.get("fixture");
      const homeTeam = typeof req.query.homeTeam === "string" && /^\d+$/.test(req.query.homeTeam) ? req.query.homeTeam : "";
      const awayTeam = typeof req.query.awayTeam === "string" && /^\d+$/.test(req.query.awayTeam) ? req.query.awayTeam : "";
      const detailRequests = [
        fetch(`https://v3.football.api-sports.io/fixtures/events?fixture=${fixture}`, { headers }),
        fetch(`https://v3.football.api-sports.io/fixtures/statistics?fixture=${fixture}`, { headers }),
        fetch(`https://v3.football.api-sports.io/fixtures/lineups?fixture=${fixture}`, { headers })
      ];
      if (homeTeam && awayTeam) {
        detailRequests.push(
          fetch(`https://v3.football.api-sports.io/fixtures/headtohead?h2h=${homeTeam}-${awayTeam}&last=5`, { headers }),
          fetch(`https://v3.football.api-sports.io/fixtures?team=${homeTeam}&last=5`, { headers }),
          fetch(`https://v3.football.api-sports.io/fixtures?team=${awayTeam}&last=5`, { headers })
        );
      }
      const detailResponses = await Promise.all(detailRequests);
      const [eventsResponse, statsResponse, lineupsResponse] = detailResponses;
      const [eventsBody, statsBody, lineupsBody, h2hBody, homeFormBody, awayFormBody] = await Promise.all(
        detailResponses.map(response => response.json())
      );
      const providerErrors = [eventsBody.errors, statsBody.errors].filter(
        errors => errors && Object.keys(errors).length > 0
      );
      if (!eventsResponse.ok || !statsResponse.ok || providerErrors.length) {
        return res.status(502).json({
          error: "The provider could not load match details.",
          details: providerErrors
        });
      }
      const lineupsAvailable = lineupsResponse.ok &&
        !(lineupsBody.errors && Object.keys(lineupsBody.errors).length > 0);
      const payload = {
        events: eventsBody.response || [],
        statistics: statsBody.response || [],
        lineups: lineupsAvailable ? (lineupsBody.response || []) : [],
        lineupsAvailable,
        headToHead: h2hBody?.response || [],
        homeRecent: homeFormBody?.response || [],
        awayRecent: awayFormBody?.response || []
      };
      responseCache.set(cacheKey, { payload, expiresAt: Date.now() + cacheTtl });
      res.setHeader("Cache-Control", `s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}`);
      return res.status(200).json(payload);
    }

    const upstream = await fetch(
      `https://v3.football.api-sports.io/fixtures?${params.toString()}`,
      {
        method: "GET",
        headers: { "x-apisports-key": apiKey }
      }
    );

    const body = await upstream.json();

    if (!upstream.ok || (body.errors && Object.keys(body.errors).length > 0)) {
      return res.status(502).json({
        error: "The sports data provider returned an error.",
        providerStatus: upstream.status,
        details: body.errors || body.message || upstream.statusText,
        requestMode: mode
      });
    }

    res.setHeader(
      "Cache-Control",
      mode === "live"
        ? "s-maxage=20, stale-while-revalidate=40"
        : "s-maxage=300, stale-while-revalidate=600"
    );

    const payload = {
      results: body.results || 0,
      response: body.response || []
    };
    responseCache.set(cacheKey, { payload, expiresAt: Date.now() + cacheTtl });
    return res.status(200).json(payload);
  } catch (error) {
    return res.status(502).json({
      error: "Unable to contact the sports data provider."
    });
  }
}
// Vercel may reuse an instance, but the CDN cache headers below are the
// primary protection against spending provider requests on every visitor.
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
    // The Free plan supports date-based requests. Limit the range to seven
    // days so one page load cannot consume an excessive number of API calls.
    const from = typeof req.query.from === "string" ? req.query.from : "";
    const to = typeof req.query.to === "string" ? req.query.to : from;
    const validDate = value => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };
    if (!validDate(from) || !validDate(to)) {
      return res.status(400).json({
        error: "Valid from and to dates in YYYY-MM-DD format are required."
      });
    }
    const start = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);
    const dayCount = Math.floor((end - start) / 86400000) + 1;
    if (dayCount < 1 || dayCount > 7) {
      return res.status(400).json({
        error: "Fixtures can be requested for a maximum of seven days at a time."
      });
    }
    params.set("date", from);
  } else {
    return res.status(400).json({ error: "Unsupported mode." });
  }

  const cacheKey = mode === "details"
    ? `details:${params.toString()}:${req.query.homeTeam || ""}:${req.query.awayTeam || ""}`
    : mode === "upcoming"
      ? `upcoming:${req.query.from || ""}:${req.query.to || req.query.from || ""}`
      : `${mode}:${params.toString()}`;
  const cacheTtl = mode === "live" ? 15 * 60 * 1000
    : mode === "upcoming" ? 6 * 60 * 60 * 1000
    : mode === "details" ? 30 * 60 * 1000
    : 30 * 60 * 1000;
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader("Cache-Control", `public, s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}, stale-if-error=86400`);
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
        const providerText = JSON.stringify(providerErrors).toLowerCase();
        const rateLimited = /limit|quota|requests/.test(providerText);
        res.setHeader("Cache-Control", "no-store");
        if (rateLimited) res.setHeader("Retry-After", "3600");
        return res.status(rateLimited ? 429 : 502).json({
          error: rateLimited
            ? "The sports data provider daily request limit has been reached."
            : "The provider could not load match details.",
          details: providerErrors,
          requestMode: mode,
          retryAfterSeconds: rateLimited ? 3600 : null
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
      res.setHeader("Cache-Control", `public, s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}, stale-if-error=86400`);
      return res.status(200).json(payload);
    }

    if (mode === "upcoming") {
      const from = req.query.from;
      const to = typeof req.query.to === "string" ? req.query.to : from;
      const start = new Date(`${from}T00:00:00Z`);
      const end = new Date(`${to}T00:00:00Z`);
      const headers = { "x-apisports-key": apiKey };
      const fixtures = [];

      // Fetch one date at a time using the provider's supported Free-plan filter.
      for (let day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
        const date = day.toISOString().slice(0, 10);
        const dailyResponse = await fetch(
          `https://v3.football.api-sports.io/fixtures?date=${date}`,
          { method: "GET", headers }
        );
        const dailyBody = await dailyResponse.json();
        if (!dailyResponse.ok || (dailyBody.errors && Object.keys(dailyBody.errors).length > 0)) {
          const providerDetail = dailyBody.errors || dailyBody.message || dailyResponse.statusText;
          const providerText = JSON.stringify(providerDetail).toLowerCase();
          const rateLimited = dailyResponse.status === 429 || /limit|quota|requests/.test(providerText);
          res.setHeader("Cache-Control", "no-store");
          if (rateLimited) res.setHeader("Retry-After", "3600");
          return res.status(rateLimited ? 429 : 502).json({
            error: rateLimited
              ? "The sports data provider daily request limit has been reached."
              : "The sports data provider returned an error.",
            providerStatus: dailyResponse.status,
            details: providerDetail,
            requestMode: mode,
            failedDate: date,
            retryAfterSeconds: rateLimited ? 3600 : null
          });
        }
        fixtures.push(...(dailyBody.response || []));
      }

      const payload = { results: fixtures.length, response: fixtures };
      res.setHeader(
        "Cache-Control",
        `public, s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}, stale-if-error=86400`
      );
      responseCache.set(cacheKey, { payload, expiresAt: Date.now() + cacheTtl });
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
      const providerDetail = body.errors || body.message || upstream.statusText;
      const providerText = JSON.stringify(providerDetail).toLowerCase();
      const rateLimited = upstream.status === 429 || /limit|quota|requests/.test(providerText);
      res.setHeader("Cache-Control", "no-store");
      if (rateLimited) res.setHeader("Retry-After", "3600");
      return res.status(rateLimited ? 429 : 502).json({
        error: rateLimited
          ? "The sports data provider daily request limit has been reached."
          : "The sports data provider returned an error.",
        providerStatus: upstream.status,
        details: providerDetail,
        requestMode: mode,
        retryAfterSeconds: rateLimited ? 3600 : null
      });
    }

    res.setHeader(
      "Cache-Control",
      `public, s-maxage=${Math.floor(cacheTtl / 1000)}, stale-while-revalidate=${Math.floor(cacheTtl / 1000)}, stale-if-error=86400`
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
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
  } else {
    return res.status(400).json({ error: "Unsupported mode." });
  }

  try {
    if (mode === "details") {
      const headers = { "x-apisports-key": apiKey };
      const fixture = params.get("fixture");
      const [eventsResponse, statsResponse, lineupsResponse] = await Promise.all([
        fetch(`https://v3.football.api-sports.io/fixtures/events?fixture=${fixture}`, { headers }),
        fetch(`https://v3.football.api-sports.io/fixtures/statistics?fixture=${fixture}`, { headers }),
        fetch(`https://v3.football.api-sports.io/fixtures/lineups?fixture=${fixture}`, { headers })
      ]);
      const [eventsBody, statsBody, lineupsBody] = await Promise.all([
        eventsResponse.json(), statsResponse.json(), lineupsResponse.json()
      ]);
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
      res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=30");
      return res.status(200).json({
        events: eventsBody.response || [],
        statistics: statsBody.response || [],
        lineups: lineupsAvailable ? (lineupsBody.response || []) : [],
        lineupsAvailable
      });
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
        details: body.errors || upstream.statusText
      });
    }

    res.setHeader(
      "Cache-Control",
      mode === "live"
        ? "s-maxage=20, stale-while-revalidate=40"
        : "s-maxage=300, stale-while-revalidate=600"
    );

    return res.status(200).json({
      results: body.results || 0,
      response: body.response || []
    });
  } catch (error) {
    return res.status(502).json({
      error: "Unable to contact the sports data provider."
    });
  }
}
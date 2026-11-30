export default async function handler(req, res)
const mode =
    typeof req.query.mode === "string"
      ? req.query.mode
      : "date";

  const params = new URLSearchParams();

if (mode === "live")  else if (mode === "date")
  res.setHeader(
      "Cache-Control",
      mode === "live"
        ? "s-maxage=20, stale-while-revalidate=40"
        : "s-maxage=300, stale-while-revalidate=600"
    );

    return res.status(200).json(

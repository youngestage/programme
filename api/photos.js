// Vercel Serverless Function: GET /api/photos
// Returns the live wedding album from Supabase `wedding_memories` table.

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(200).json({ configured: false, photos: [] });
  }

  try {
    const dbRes = await fetch(
      `${supabaseUrl}/rest/v1/wedding_memories?select=id,guest_name,wish,image_url,created_at&order=created_at.desc&limit=80`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!dbRes.ok) {
      const errText = await dbRes.text();
      return res.status(502).json({ error: `Supabase fetch error: ${errText}` });
    }

    const photos = await dbRes.json();
    res.setHeader("Cache-Control", "s-maxage=5, stale-while-revalidate=15");
    return res.status(200).json({ configured: true, photos });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load photos." });
  }
}

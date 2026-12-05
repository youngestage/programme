// Vercel Serverless Function: POST /api/upload
// Uploads compressed guest photo to Supabase Storage + saves metadata in Supabase DB
// AND automatically mirrors a backup copy to Google Drive (via Apps Script Webhook).

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "6mb",
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BUCKET || "wedding-photos";
  const driveWebhook = process.env.GOOGLE_DRIVE_WEBHOOK_URL;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(200).json({
      configured: false,
      message: "Supabase environment variables are not configured yet.",
    });
  }

  try {
    const { image, guestName = "Wedding Guest", wish = "" } = req.body || {};
    if (!image || typeof image !== "string" || !image.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid image payload." });
    }

    const matches = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ error: "Malformed image data URL." });
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, "base64");

    const ext = mimeType.includes("png") ? "png" : "jpg";
    const safeName = String(guestName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24) || "guest";
    const fileName = `ok26-${Date.now()}-${safeName}.${ext}`;

    // 1. Upload image binary to Supabase Storage
    const uploadRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${bucket}/${fileName}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": mimeType,
          "x-upsert": "false",
        },
        body: buffer,
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return res.status(502).json({ error: `Supabase Storage error: ${errText}` });
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${fileName}`;

    // 2. Insert record into Supabase Postgres table `wedding_memories`
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/wedding_memories`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        guest_name: String(guestName).slice(0, 60),
        wish: String(wish).slice(0, 200),
        image_url: publicUrl,
        storage_path: fileName,
      }),
    });

    if (!dbRes.ok) {
      const errText = await dbRes.text();
      return res.status(502).json({ error: `Supabase DB error: ${errText}` });
    }

    const [savedRow] = await dbRes.json();

    // 3. Mirror backup copy to Google Drive (non-blocking if Drive fails)
    let driveBackedUp = false;
    if (driveWebhook) {
      try {
        const driveRes = await fetch(driveWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName,
            mimeType,
            base64: base64Data,
            guestName: String(guestName).slice(0, 60),
            wish: String(wish).slice(0, 200),
          }),
        });
        driveBackedUp = driveRes.ok;
      } catch {
        driveBackedUp = false;
      }
    }

    return res.status(200).json({
      configured: true,
      driveBackedUp,
      memory: savedRow,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected upload error." });
  }
}

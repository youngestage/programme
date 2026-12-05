# #OKtillforever'26 — Deployment & Setup Guide

Everything in this project is pure HTML/CSS/JS + two lightweight Vercel serverless functions (`/api/upload` and `/api/photos`). No build step is required.

---

## 1. Set Up Supabase (Live Wedding Cam Album)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Storage** → click **New bucket**:
   - Name: `wedding-photos`
   - Toggle **Public bucket** → **ON**
3. In **SQL Editor** → run this once to create the memories table:

```sql
create table if not exists public.wedding_memories (
  id bigint generated always as identity primary key,
  guest_name text not null default 'Wedding Guest',
  wish text default '',
  image_url text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);
```

4. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **`service_role` secret key** (`SUPABASE_SERVICE_ROLE_KEY`)

---

## 2. Set Up Google Drive Auto-Backup (2 Minutes)

Every photo uploaded by a guest is saved to Supabase **and** automatically mirrored to a Google Drive folder for the couple:

1. Create a folder in Google Drive (e.g. `OKtillforever26 Wedding Photos`) and copy its **Folder ID** from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
2. Go to [script.google.com](https://script.google.com) → **New Project** and paste:

```javascript
const FOLDER_ID = "PASTE_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const bytes = Utilities.base64Decode(data.base64);
    const blob = Utilities.newBlob(bytes, data.mimeType || "image/jpeg", data.fileName);
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const file = folder.createFile(blob);
    if (data.wish || data.guestName) {
      file.setDescription(`From: ${data.guestName || "Guest"}\nWish: ${data.wish || ""}`);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, id: file.getId() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

3. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy the generated **Web app URL** (`GOOGLE_DRIVE_WEBHOOK_URL`).

---

## 3. Deploy to Vercel

1. Push `oktillforever26` to GitHub (or run `npx vercel` inside `C:\Users\Y\oktillforever26`).
2. In **Vercel Project Settings → Environment Variables**, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_BUCKET` = `wedding-photos`
   - `GOOGLE_DRIVE_WEBHOOK_URL`
3. Redeploy so the environment variables take effect.

---

## 4. Download Your Print-Ready Heart QR Code

1. Open `https://your-vercel-domain.vercel.app/qr` in your browser.
2. Confirm your live Vercel URL is in the input box.
3. Click **Download Vector SVG** (for printers / welcome boards / table cards) or **Download Print PNG (2000px)**.
4. Test scanning it with both iOS and Android cameras before sending to print!

// server.js
import express from "express";
import cors from "cors";
import fetch from "node-fetch";       // npm install node-fetch
import * as cheerio from "cheerio";      // npm install cheerio
import lyricsFinder from "lyrics-finder"; // npm install lyrics-finder

const app = express();
const PORT = 3001;

app.use(cors({ origin: "http://localhost:5173" }));

// ⚠️ Replace with your own token or keep it empty for fallback use
const GENIUS_API_TOKEN = "FiIw6XGVUyJ8Cx_7aOkgB_lBrdhHmeRFxpFAIwDHsZ7aBkH4QX-eC22DD4KVlY7K";

// 🧹 Helper – clean song title
function cleanTitle(title = "") {
  return title
    .replace(/\(.*?\)|\[.*?\]/g, "") // remove parentheses/brackets
    .replace(/(feat\.|ft\.).*/gi, "") // remove ft./feat.
    .replace(/official\s*video|lyrics|hd|4k/gi, "") // remove extras
    .replace(/[-_]+/g, " ") // remove repeated dashes/underscores
    .trim();
}

// 🎵 Main Lyrics Endpoint
app.get("/api/lyrics", async (req, res) => {
  const { artist, title } = req.query;
  if (!artist || !title)
    return res.status(400).json({ error: "Missing artist or title" });

  const cleanedArtist = artist.replace(/VEVO|Topic|Official/gi, "").trim();
  const cleanedTitle = cleanTitle(title);

  console.log(`🎶 Searching lyrics for: ${cleanedArtist} - ${cleanedTitle}`);

  try {
    // 1️⃣ Search Genius for the song
    const searchUrl = `https://api.genius.com/search?q=${encodeURIComponent(`${cleanedArtist} ${cleanedTitle}`)}`;
    const searchResponse = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${GENIUS_API_TOKEN}` },
    });
    const searchData = await searchResponse.json();

    // 2️⃣ If a song is found, scrape the page for lyrics
    if (searchData?.response?.hits?.length > 0) {
      const songPath = searchData.response.hits[0].result.path;
      const pageUrl = `https://genius.com${songPath}`;

      console.log("🔗 Genius page:", pageUrl);

// 🧠 Scrape and clean only the true lyrics content
const html = await fetch(pageUrl).then((r) => r.text());
const $ = cheerio.load(html);

// Combine all visible lyrics lines
let lyrics = $('[data-lyrics-container="true"]')
  .map((_, el) => $(el).text().trim())
  .get()
  .join("\n\n");

// 🔹 Clean up junk text and metadata
lyrics = lyrics
  // Remove "Translations" and language list (like Galego, Français, etc.)
  .replace(
    /(?:\d+\s+)?(Contributors|Translations|Galego|Nederlands|Italiano|Français|Deutsch|Türkçe|Español|Polski|Português|日本語|العربية|עברית|Tiếng Việt|ไทย|Беларуская|Українська|Česky|Norsk)[\s\S]*?(?=\[Verse|\[Chorus|\[Bridge|$)/gi,
    ""
  )
  // Remove the song description before first [Verse] or [Chorus]
  .replace(/^[\s\S]*?(?=\[Verse|\[Chorus|\[Bridge|\[Intro|\[Outro)/, "")
  // Remove leftover “Lyrics” word at the top
  .replace(/^[^\n]*Lyrics\s*/i, "")
  // Collapse 3+ newlines into just 2
  .replace(/\n{3,}/g, "\n\n")
  .trim();
lyrics = lyrics.replace(/\[(.*?)\]/g, "\n[$1]\n");

if (lyrics.length > 0) {
  console.log("✅ Clean lyrics extracted successfully.");
  return res.json({ lyrics });
}


      // fallback if no text found
      console.log("⚠️ No lyrics text found on page; falling back.");
    }

    // 3️⃣ Fallback: use lyrics-finder
    const fallbackLyrics = await lyricsFinder(cleanedArtist, cleanedTitle);
    if (fallbackLyrics) {
      console.log("✅ Lyrics found via lyrics-finder.");
      return res.json({ lyrics: fallbackLyrics });
    }

    console.log("❌ No lyrics found from any source.");
    return res.status(404).json({ error: "Lyrics not found" });

  } catch (error) {
    console.error("💥 Lyrics fetch error:", error);
    res.status(500).json({ error: "Failed to fetch lyrics" });
  }
});

// Root route
app.get("/", (_, res) => res.send("🎧 MelodyHub Lyrics API is running"));

app.listen(PORT, () => {
  console.log(`🚀 Lyrics API running at http://localhost:${PORT}`);
});
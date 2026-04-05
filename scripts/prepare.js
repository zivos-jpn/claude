#!/usr/bin/env node
/**
 * prepare.js - Instagram Reel Preparation Script
 *
 * Usage:
 *   node scripts/prepare.js "/path/to/videos/folder"
 *
 * Requirements:
 *   - ffmpeg installed (https://ffmpeg.org/download.html)
 *   - OPENAI_API_KEY environment variable set
 *   - npm install (run once in the project folder)
 *
 * What this script does:
 *   1. Scans input folder for video files
 *   2. Extracts audio and transcribes with OpenAI Whisper
 *   3. Translates transcription to Hebrew with GPT-4
 *   4. Selects best clips to fill 60-120 seconds
 *   5. Converts clips to vertical 1080x1920 format
 *   6. Writes src/videoData.json for Remotion
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const https = require("https");
const { createReadStream } = require("fs");

// ─── Config ──────────────────────────────────────────────────────────────────
const MIN_TOTAL_SEC = 60;
const MAX_TOTAL_SEC = 120;
const TARGET_TOTAL_SEC = 90;
const FPS = 30;
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"];
const MAX_CLIP_SEC = 30; // max seconds to take from a single video

const INPUT_FOLDER = process.argv[2];
const OUTPUT_CLIPS = path.resolve(__dirname, "..", "public", "clips");
const OUTPUT_DATA = path.resolve(__dirname, "..", "src", "videoData.json");
const TEMP_DIR = path.resolve(__dirname, "..", ".tmp");

// ─── Validation ───────────────────────────────────────────────────────────────
if (!INPUT_FOLDER) {
  console.error(
    '❌ Usage: node scripts/prepare.js "/path/to/videos"'
  );
  process.exit(1);
}

if (!fs.existsSync(INPUT_FOLDER)) {
  console.error(`❌ Folder not found: ${INPUT_FOLDER}`);
  process.exit(1);
}

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  console.error(
    "❌ Missing OPENAI_API_KEY environment variable.\n" +
    "   Set it with: set OPENAI_API_KEY=your-key-here  (Windows)\n" +
    "               export OPENAI_API_KEY=your-key-here  (Mac/Linux)"
  );
  process.exit(1);
}

// Check ffmpeg
try {
  execSync("ffmpeg -version", { stdio: "pipe" });
} catch {
  console.error(
    "❌ ffmpeg not found. Install from https://ffmpeg.org/download.html"
  );
  process.exit(1);
}

// ─── Setup directories ─────────────────────────────────────────────────────────
[OUTPUT_CLIPS, TEMP_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function run(cmd, silent = false) {
  try {
    return execSync(cmd, { stdio: silent ? "pipe" : "inherit", encoding: "utf8" });
  } catch (e) {
    if (!silent) throw e;
    return null;
  }
}

function getVideoDuration(filePath) {
  const result = run(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`,
    true
  );
  return result ? parseFloat(result.trim()) : 0;
}

function getVideoResolution(filePath) {
  const result = run(
    `ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "${filePath}"`,
    true
  );
  if (!result) return { width: 1920, height: 1080 };
  const [w, h] = result.trim().split(",").map(Number);
  return { width: w || 1920, height: h || 1080 };
}

/**
 * POST multipart/form-data to OpenAI API using Node.js built-in https
 */
function whisperTranscribe(audioPath) {
  return new Promise((resolve, reject) => {
    const boundary = "----FormBoundary" + Math.random().toString(36).slice(2);
    const audioData = fs.readFileSync(audioPath);
    const filename = path.basename(audioPath);

    const bodyParts = [
      `--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-1`,
      `--${boundary}\r\nContent-Disposition: form-data; name="response_format"\r\n\r\nverbose_json`,
      `--${boundary}\r\nContent-Disposition: form-data; name="language"\r\n\r\nen`,
      `--${boundary}\r\nContent-Disposition: form-data; name="timestamp_granularities[]"\r\n\r\nsegment`,
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: audio/mpeg\r\n\r\n`,
    ];

    const ending = `\r\n--${boundary}--\r\n`;
    const header = bodyParts.join("\r\n");

    const bodyBuffer = Buffer.concat([
      Buffer.from(header + "\r\n"),
      audioData,
      Buffer.from(ending),
    ]);

    const options = {
      hostname: "api.openai.com",
      path: "/v1/audio/transcriptions",
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        "Content-Length": bodyBuffer.length,
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message));
          } else {
            resolve(parsed);
          }
        } catch (e) {
          reject(new Error("Failed to parse Whisper response: " + data));
        }
      });
    });

    req.on("error", reject);
    req.write(bodyBuffer);
    req.end();
  });
}

/**
 * Translate segments to Hebrew using GPT-4o-mini
 */
function translateToHebrew(segments) {
  return new Promise((resolve, reject) => {
    const texts = segments.map((s) => s.text.trim()).filter(Boolean);
    if (texts.length === 0) {
      resolve([]);
      return;
    }

    const prompt =
      "Translate the following English sentences to natural, spoken Hebrew. " +
      "Return ONLY a JSON array of translated strings, in the same order. " +
      "Keep translations short and natural for subtitles.\n\n" +
      JSON.stringify(texts);

    const body = JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const options = {
      hostname: "api.openai.com",
      path: "/v1/chat/completions",
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message));
            return;
          }
          const content = parsed.choices[0].message.content.trim();
          // Extract JSON array from response
          const match = content.match(/\[[\s\S]*\]/);
          if (!match) {
            reject(new Error("GPT did not return a JSON array: " + content));
            return;
          }
          const translated = JSON.parse(match[0]);
          resolve(translated);
        } catch (e) {
          reject(new Error("Failed to parse GPT response: " + data));
        }
      });
    });

    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log("\n🎬 Instagram Reel Preparation\n");
  console.log(`📂 Input folder: ${INPUT_FOLDER}`);
  console.log(`📁 Output clips: ${OUTPUT_CLIPS}\n`);

  // 1. Find all video files
  const allFiles = fs.readdirSync(INPUT_FOLDER).filter((f) =>
    VIDEO_EXTENSIONS.includes(path.extname(f).toLowerCase())
  );

  if (allFiles.length === 0) {
    console.error("❌ No video files found in the folder.");
    process.exit(1);
  }

  console.log(`📹 Found ${allFiles.length} video(s): ${allFiles.join(", ")}\n`);

  // 2. Get durations
  const videoInfos = allFiles.map((file) => {
    const fullPath = path.join(INPUT_FOLDER, file);
    const duration = getVideoDuration(fullPath);
    console.log(`  ⏱  ${file}: ${duration.toFixed(1)}s`);
    return { file, fullPath, duration };
  });

  // 3. Select clips (greedy: spread evenly across videos)
  const totalAvailable = videoInfos.reduce((s, v) => s + v.duration, 0);
  console.log(`\n📊 Total available: ${totalAvailable.toFixed(0)}s`);
  console.log(`🎯 Target: ${MIN_TOTAL_SEC}–${MAX_TOTAL_SEC}s\n`);

  // Calculate how much to take from each video
  const perVideo = Math.min(
    MAX_CLIP_SEC,
    TARGET_TOTAL_SEC / videoInfos.length
  );

  const selectedClips = videoInfos.map((v) => ({
    ...v,
    startSec: 0,
    clipDuration: Math.min(v.duration, perVideo),
  }));

  // Trim total to MAX_TOTAL_SEC
  let runningTotal = 0;
  const finalClips = [];
  for (const clip of selectedClips) {
    if (runningTotal >= MAX_TOTAL_SEC) break;
    const available = MAX_TOTAL_SEC - runningTotal;
    const take = Math.min(clip.clipDuration, available);
    if (take < 1) continue;
    finalClips.push({ ...clip, clipDuration: take });
    runningTotal += take;
  }

  const finalTotal = finalClips.reduce((s, c) => s + c.clipDuration, 0);
  console.log(
    `✂️  Selected ${finalClips.length} clip(s), total: ${finalTotal.toFixed(1)}s\n`
  );

  // 4. Process each clip
  const processedClips = [];

  for (let i = 0; i < finalClips.length; i++) {
    const clip = finalClips[i];
    const outputName = `clip_${i + 1}.mp4`;
    const outputPath = path.join(OUTPUT_CLIPS, outputName);
    const audioPath = path.join(TEMP_DIR, `audio_${i + 1}.mp3`);

    console.log(`\n🔧 Processing clip ${i + 1}/${finalClips.length}: ${clip.file}`);

    // Convert to vertical 1080x1920 + trim
    console.log("   📐 Converting to vertical format...");
    const { width, height } = getVideoResolution(clip.fullPath);

    // Crop strategy: if landscape (w > h), crop center column
    // If portrait (h > w), letterbox with black bars
    let vfFilter;
    const targetRatio = 9 / 16;
    const srcRatio = width / height;

    if (Math.abs(srcRatio - targetRatio) < 0.05) {
      // Already ~9:16
      vfFilter = "scale=1080:1920";
    } else if (srcRatio > targetRatio) {
      // Landscape → crop sides
      vfFilter = `crop=ih*9/16:ih,scale=1080:1920`;
    } else {
      // Portrait or square → pad with blur background
      vfFilter = [
        `[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black[fg]`,
        `[0:v]scale=1080:1920,gblur=sigma=40[bg]`,
        `[bg][fg]overlay=(W-w)/2:(H-h)/2`,
      ].join(";");
    }

    const isComplex = vfFilter.includes(";");
    const filterFlag = isComplex ? `-filter_complex "${vfFilter}"` : `-vf "${vfFilter}"`;

    run(
      `ffmpeg -y -ss ${clip.startSec} -t ${clip.clipDuration} -i "${clip.fullPath}" ` +
      `${filterFlag} -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k ` +
      `-movflags +faststart "${outputPath}"`,
      false
    );

    // Extract audio for transcription
    console.log("   🎵 Extracting audio...");
    run(
      `ffmpeg -y -i "${outputPath}" -ar 16000 -ac 1 -b:a 64k "${audioPath}"`,
      false
    );

    // Transcribe with Whisper
    console.log("   📝 Transcribing with Whisper...");
    let segments = [];
    try {
      const transcription = await whisperTranscribe(audioPath);
      segments = (transcription.segments || []).map((s) => ({
        start: parseFloat(s.start.toFixed(2)),
        end: parseFloat(s.end.toFixed(2)),
        text: s.text.trim(),
      }));
      console.log(`   ✅ Got ${segments.length} segments`);
    } catch (e) {
      console.warn(`   ⚠️  Transcription failed: ${e.message}`);
    }

    // Translate to Hebrew
    let hebrewSubtitles = [];
    if (segments.length > 0) {
      console.log("   🇮🇱 Translating to Hebrew...");
      try {
        const translations = await translateToHebrew(segments);
        hebrewSubtitles = segments.map((s, idx) => ({
          start: s.start,
          end: s.end,
          text: translations[idx] || s.text,
        }));
        console.log(`   ✅ Translated ${hebrewSubtitles.length} subtitles`);
      } catch (e) {
        console.warn(`   ⚠️  Translation failed: ${e.message}`);
        // Fallback: use original English
        hebrewSubtitles = segments;
      }
    }

    // Get actual clip duration
    const actualDuration = getVideoDuration(outputPath);

    processedClips.push({
      file: outputName,
      duration: parseFloat(actualDuration.toFixed(3)),
      subtitles: hebrewSubtitles,
    });
  }

  // 5. Write videoData.json
  const videoData = { clips: processedClips, fps: FPS };
  fs.writeFileSync(OUTPUT_DATA, JSON.stringify(videoData, null, 2), "utf8");

  // Cleanup temp
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log("\n✅ Done!");
  console.log(`📄 Video data written to: src/videoData.json`);
  console.log(`🎞  Clips saved to: public/clips/`);
  console.log("\nNext steps:");
  console.log("  1. npm install");
  console.log("  2. npm run start    ← preview in browser");
  console.log("  3. npm run build    ← render final video to out/reel.mp4");
}

main().catch((e) => {
  console.error("\n❌ Error:", e.message);
  process.exit(1);
});

import fs from "fs";
import path from "path";

const AZURE_KEY = process.env.AZURE_SPEECH_KEY || "";
const AZURE_REGION = process.env.AZURE_SPEECH_REGION || "";
const AZURE_ENDPOINT = process.env.AZURE_SPEECH_ENDPOINT || "";

const SAMPLE_RATE = 24000;
export const AUDIO_DIR = path.join(process.cwd(), "generated-audio");
if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

// Azure Neural voices used to stand in for the requested "Alloy" voice
// (Alloy is actually an OpenAI TTS voice name; Azure Speech uses its own
// neural voice catalogue, so we use natural-sounding equivalents here).
const SINGLE_VOICE = "en-US-AndrewNeural";
const HOST_VOICE = "en-US-AndrewNeural";
const GUEST_VOICE = "en-US-EmmaNeural";

function getTtsUrl(): string {
  if (AZURE_REGION) {
    return `https://${AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
  }
  if (AZURE_ENDPOINT) {
    return `${AZURE_ENDPOINT.replace(/\/$/, "")}/cognitiveservices/v1`;
  }
  throw new Error("Azure Speech region or endpoint is not configured");
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSsml(text: string, voice: string): string {
  return `<speak version='1.0' xml:lang='en-US'><voice xml:lang='en-US' name='${voice}'>${escapeXml(text)}</voice></speak>`;
}

async function synthesizeChunk(text: string, voice: string): Promise<Buffer> {
  if (!AZURE_KEY) {
    throw new Error("Azure Speech key is not configured");
  }
  const ssml = buildSsml(text, voice);
  const response = await fetch(getTtsUrl(), {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": AZURE_KEY,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "riff-24khz-16bit-mono-pcm",
      "User-Agent": "LivingBookPodcast",
    },
    body: ssml,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Azure Speech API error: ${response.status} ${response.statusText} ${errText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function extractPcm(wavBuffer: Buffer): Buffer {
  // Azure's riff-24khz-16bit-mono-pcm output uses a standard 44-byte WAV header
  return wavBuffer.subarray(44);
}

function splitIntoChunks(text: string, maxChars = 1800): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + sentence).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }
  if (current.trim().length > 0) {
    chunks.push(current.trim());
  }
  return chunks;
}

async function synthesizeLongText(text: string, voice: string): Promise<Buffer> {
  const chunks = splitIntoChunks(text);
  const pcmBuffers: Buffer[] = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    const wav = await synthesizeChunk(chunk, voice);
    pcmBuffers.push(extractPcm(wav));
  }
  return Buffer.concat(pcmBuffers);
}

function silence(ms: number): Buffer {
  const numSamples = Math.floor((SAMPLE_RATE * ms) / 1000);
  return Buffer.alloc(numSamples * 2); // 16-bit mono => 2 bytes per sample
}

function buildWavFile(pcmData: Buffer): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = SAMPLE_RATE * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmData.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}

export interface DialogueSegment {
  speaker: "HOST" | "GUEST";
  text: string;
}

export function parseDialogueScript(script: string): DialogueSegment[] {
  const lines = script.split(/\n+/);
  const segments: DialogueSegment[] = [];
  for (const line of lines) {
    const match = line.match(/^\s*(HOST|GUEST)\s*:\s*(.+)$/i);
    if (match) {
      segments.push({
        speaker: match[1].toUpperCase() as "HOST" | "GUEST",
        text: match[2].trim(),
      });
    }
  }
  return segments;
}

export async function generatePodcastAudio(script: string, mode: "single" | "two"): Promise<Buffer> {
  if (mode === "two") {
    const segments = parseDialogueScript(script);
    if (segments.length === 0) {
      // Fallback: no speaker labels found, treat whole script as single narration
      const pcm = await synthesizeLongText(script, SINGLE_VOICE);
      return buildWavFile(pcm);
    }
    const pcmParts: Buffer[] = [];
    for (const segment of segments) {
      if (!segment.text.trim()) continue;
      const voice = segment.speaker === "HOST" ? HOST_VOICE : GUEST_VOICE;
      const pcm = await synthesizeLongText(segment.text, voice);
      pcmParts.push(pcm);
      pcmParts.push(silence(400));
    }
    return buildWavFile(Buffer.concat(pcmParts));
  } else {
    const pcm = await synthesizeLongText(script, SINGLE_VOICE);
    return buildWavFile(pcm);
  }
}

export function savePodcastAudio(buffer: Buffer): string {
  const filename = `podcast_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.wav`;
  const filepath = path.join(AUDIO_DIR, filename);
  fs.writeFileSync(filepath, buffer);
  return `/generated-audio/${filename}`;
}

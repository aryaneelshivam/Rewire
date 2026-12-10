/**
 * Export for audio editors: Rewire's notes as markers, in the file each editor reads.
 * - Audacity: a label file (tab-separated start, end, text), imported as a label track under the audio.
 * - Adobe Audition: a marker list (tab-separated, with a .csv name, as Audition writes them), imported from File > Import.
 * - Any editor: a WAV copy of the sound with the notes inside it as cue markers (cue chunk, with labl / note / ltxt
 *   entries for the names, the notes and the ranges). Reaper, Audition, Sound Forge, WaveLab and others read these.
 * Markers come from premiere.js's markersFor(): [{ name, comment, from, to?, color }], times in seconds.
 */

const KEEP_AS_IS = new Set(['mp3', 'wav', 'flac', 'ogg', 'aiff', 'aif']);   // Audacity opens these without extra libraries
const oneLine = s => String(s ?? '').replace(/[\t\r\n]+/g, ' ').trim();

/** Decodes any sound the browser can play (MP3, AAC in an MP4 or MOV, WAV...) at the given sample rate. */
async function decode(blob, sampleRate) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(2, 1, sampleRate || 48000);
  return ctx.decodeAudioData(await blob.arrayBuffer());
}

/** A RIFF chunk: 4-letter id, little-endian size, the bytes, and a pad byte when the size is odd. */
function chunk(id, bytes) {
  const out = new Uint8Array(8 + bytes.length + (bytes.length & 1));
  const dv = new DataView(out.buffer);
  for (let i = 0; i < 4; i++) out[i] = id.charCodeAt(i);
  dv.setUint32(4, bytes.length, true);
  out.set(bytes, 8);
  return out;
}

const join = parts => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const u32 = (...xs) => { const b = new Uint8Array(xs.length * 4); const dv = new DataView(b.buffer); xs.forEach((x, i) => dv.setUint32(i * 4, x >>> 0, true)); return b; };
const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0));
const text = s => join([new TextEncoder().encode(oneLine(s)), new Uint8Array(1)]);   // null-terminated

/** 16-bit PCM WAV of an AudioBuffer (first two channels), with the markers as cue points. */
function wavWithMarkers(buffer, markers) {
  const ch = Math.min(2, buffer.numberOfChannels); const rate = buffer.sampleRate; const n = buffer.length;
  const pcm = new Uint8Array(n * ch * 2); const dv = new DataView(pcm.buffer);
  const data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  for (let i = 0, o = 0; i < n; i++) for (let c = 0; c < ch; c++, o += 2) {
    const s = Math.max(-1, Math.min(1, data[c][i]));
    dv.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const fmt = new Uint8Array(16); const f = new DataView(fmt.buffer);
  f.setUint16(0, 1, true); f.setUint16(2, ch, true); f.setUint32(4, rate, true);
  f.setUint32(8, rate * ch * 2, true); f.setUint16(12, ch * 2, true); f.setUint16(14, 16, true);
  const at = s => Math.max(0, Math.min(n - 1, Math.round(s * rate)));
  const cues = markers.map((m, i) => ({ id: i + 1, pos: at(m.from), len: m.to != null ? Math.max(1, at(m.to) - at(m.from)) : 0, m }));
  const cue = chunk('cue ', join([u32(cues.length), ...cues.map(c => u32(c.id, c.pos, 0x61746164 /* 'data' */, 0, 0, c.pos))]));
  const adtl = cues.flatMap(c => [
    chunk('labl', join([u32(c.id), text(c.m.name)])),
    chunk('note', join([u32(c.id), text(c.m.comment)])),
    ...(c.len ? [chunk('ltxt', join([u32(c.id, c.len), ascii('rgn '), new Uint8Array(8)]))] : []),
  ]);
  const list = chunk('LIST', join([ascii('adtl'), ...adtl]));
  const body = join([ascii('WAVE'), chunk('fmt ', fmt)]);
  const dataHead = join([ascii('data'), u32(pcm.length)]);
  const riffSize = body.length + dataHead.length + pcm.length + (pcm.length & 1) + cue.length + list.length;
  return new Blob([ascii('RIFF'), u32(riffSize), body, dataHead, pcm, new Uint8Array(pcm.length & 1), cue, list], { type: 'audio/wav' });
}

/** Audacity labels: start, end and text per line, tab-separated, times in seconds. */
export function audacityLabels(markers) {
  return markers.map(m => `${m.from.toFixed(6)}\t${(m.to ?? m.from).toFixed(6)}\t${oneLine(`${m.name}: ${m.comment}`)}`).join('\n') + '\n';
}

/** Audition's marker list: tab-separated with a header, decimal times (m:ss.mmm), every marker a Cue. */
export function auditionMarkers(markers) {
  const t = s => {
    const ms = Math.round(Math.max(0, s) * 1000); const h = Math.floor(ms / 3_600_000); const m = Math.floor(ms / 60_000) % 60;
    const sec = ((ms % 60_000) / 1000).toFixed(3).padStart(6, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  };
  const rows = markers.map(m => [`"${oneLine(m.name).replace(/"/g, "'")}"`, t(m.from), t(m.to != null ? m.to - m.from : 0), 'decimal', 'Cue', oneLine(m.comment)].join('\t'));
  return ['Name\tStart\tDuration\tTime Format\tType\tDescription', ...rows].join('\r\n') + '\r\n';
}

/**
 * The files for one version in an audio editor's export. item: { name, blob?, ext, meta, markers }.
 * Returns { files: [{ name, data }], audio: name of the sound file or null, extra: name of the marker file or null }.
 */
export async function audioFilesFor(editorKey, item, onStep) {
  const { name, blob, ext, meta, markers } = item;
  const toWav = async () => {
    onStep(`Making a WAV of ${name}…`);
    try { return wavWithMarkers(await decode(blob, meta?.sampleRate), markers); } catch { return null; }
  };
  if (editorKey === 'audacity') {
    const labels = `${name} - Rewire labels.txt`;
    const files = [{ name: labels, data: audacityLabels(markers) }];
    if (!blob) return { files, audio: null, extra: labels };
    if (KEEP_AS_IS.has(ext)) { files.push({ name: `${name}.${ext}`, data: blob }); return { files, audio: `${name}.${ext}`, extra: labels }; }
    const wav = await toWav();
    if (wav) { files.push({ name: `${name}.wav`, data: wav }); return { files, audio: `${name}.wav`, extra: labels }; }
    files.push({ name: `${name}.${ext}`, data: blob });
    return { files, audio: `${name}.${ext}`, extra: labels };
  }
  if (editorKey === 'audition') {
    const csv = `${name} - Rewire markers.csv`;
    const files = [{ name: csv, data: auditionMarkers(markers) }];
    if (blob) files.push({ name: `${name}.${ext}`, data: blob });
    return { files, audio: blob ? `${name}.${ext}` : null, extra: csv };
  }
  // Any editor: the WAV carries the markers. Without the sound, fall back to the two marker lists.
  const wav = blob ? await toWav() : null;
  if (wav) return { files: [{ name: `${name} - with Rewire markers.wav`, data: wav }], audio: `${name} - with Rewire markers.wav`, extra: null };
  const labels = `${name} - Rewire labels.txt`; const csv = `${name} - Rewire markers.csv`;
  return { files: [{ name: labels, data: audacityLabels(markers) }, { name: csv, data: auditionMarkers(markers) }], audio: null, extra: labels };
}

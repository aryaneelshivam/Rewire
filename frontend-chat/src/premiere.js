/**
 * Export for video editors: a ZIP with the analysed video(s), a sequence file Premiere Pro imports (Final Cut Pro 7 XML,
 * which Premiere and DaVinci Resolve both read), the report, and a short how-to. Importing the XML opens a sequence
 * per version with the video on the timeline and Rewire's findings as timeline markers: the verdict, the opening,
 * the best moment, the dips (as ranges, with what to change), and where each driver takes over.
 *
 * Times are what's on screen: the response trails the picture by a couple of seconds, so markers sit at contentTime().
 */
import * as api from './api';
import { clock, contentTime } from './insights';
import { analysisFacts, fileSafe } from './facts';
import { MIX, runs } from './detail';
import { buildReport } from './report';
import { makeZip } from './zip';
import { audioFilesFor } from './audioExport';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

/**
 * The timeline rate for a frame rate. Editors only link a clip whose rate matches the file's (DaVinci Resolve links
 * the sound but not the picture otherwise), so the sequence uses the media's own rate. 29.97 and friends are written
 * as NTSC (timebase 30, ntsc TRUE).
 */
function rateFor(fps) {
  const known = [[23.976, 24, true], [24, 24, false], [25, 25, false], [29.97, 30, true], [30, 30, false],
    [48, 48, false], [50, 50, false], [59.94, 60, true], [60, 60, false]];
  const hit = fps && known.find(([f]) => Math.abs(f - fps) < 0.02);
  const [, timebase, ntsc] = hit ?? [0, Math.round(fps) || 30, false];
  return { timebase, ntsc, fps: ntsc ? timebase * 1000 / 1001 : timebase,
    xml: `<rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>` };
}

/**
 * Frame rate, sample rate and channel count from an MP4 / MOV / M4V / M4A file's header (the moov box), or {} for
 * anything else. The browser doesn't expose these, and the timeline has to match them for the clip to link.
 */
async function readTracks(blob) {
  const out = {};
  let buf;
  try { buf = new DataView(await blob.arrayBuffer()); } catch { return out; }
  const type = o => String.fromCharCode(buf.getUint8(o + 4), buf.getUint8(o + 5), buf.getUint8(o + 6), buf.getUint8(o + 7));
  // Walks the boxes in [from, to), calling visit(type, start of contents, end).
  const walk = (from, to, visit) => {
    for (let o = from; o + 8 <= to;) {
      let size = buf.getUint32(o); let head = 8;
      if (size === 1) { size = Number(buf.getBigUint64(o + 8)); head = 16; } else if (size === 0) size = to - o;
      if (size < head || o + size > to) break;
      visit(type(o), o + head, o + size);
      o += size;
    }
  };
  try {
    walk(0, buf.byteLength, (t, a, b) => { if (t === 'moov') walk(a, b, (t2, a2, b2) => {
      if (t2 !== 'trak') return;
      const trak = {};
      const dig = (x, y) => walk(x, y, (t3, a3, b3) => {
        if (t3 === 'mdia' || t3 === 'minf' || t3 === 'stbl') dig(a3, b3);
        else if (t3 === 'hdlr') trak.kind = type(a3 + 4);
        else if (t3 === 'mdhd') trak.scale = buf.getUint32(a3 + (buf.getUint8(a3) === 1 ? 20 : 12));
        else if (t3 === 'stts') {
          let n = 0; let d = 0;
          for (let i = 0, e = buf.getUint32(a3 + 4); i < e; i++) { const c = buf.getUint32(a3 + 8 + i * 8); n += c; d += c * buf.getUint32(a3 + 12 + i * 8); }
          trak.samples = n; trak.ticks = d;
        } else if (t3 === 'stsd') trak.channels = buf.getUint16(a3 + 8 + 24);
      });
      dig(a2, b2);
      if (trak.kind === 'vide' && trak.ticks && !out.fps) { out.fps = trak.scale * trak.samples / trak.ticks; out.frames = trak.samples; }
      if (trak.kind === 'soun' && !out.sampleRate) { out.sampleRate = trak.scale; out.channels = trak.channels; }
    }); });
  } catch { /* not an MP4-family file, or a damaged one: fall back to the defaults */ }
  return out;
}

const EXT = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-matroska': 'mkv', 'video/x-m4v': 'm4v',
  'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/flac': 'flac', 'audio/ogg': 'ogg' };

/** Length and frame size of a media file, read in the browser. */
function probe(blob, audio) {
  return new Promise(resolve => {
    const el = document.createElement(audio ? 'audio' : 'video');
    const url = URL.createObjectURL(blob);
    const done = v => { URL.revokeObjectURL(url); resolve(v); };
    el.preload = 'metadata';
    el.onloadedmetadata = () => done({ seconds: el.duration, width: el.videoWidth || 1920, height: el.videoHeight || 1080 });
    el.onerror = () => done(null);
    el.src = url;
  }).then(async meta => meta && ({ ...meta, ...(await readTracks(blob)) }));
}

/** Rewire's findings for one version, as markers: [{ name, comment, from, to?, color }], times in seconds. */
export function markersFor(ins, v) {
  const f = analysisFacts(ins);
  const compare = ins.mode === 'compare';
  const out = [];
  // The verdict, at the start.
  const won = compare ? (f.winner ? (f.winner.key === v.key ? `Wins, ${f.lead}% stronger` : `Loses to ${f.winner.name}`) : 'Too close to call') : null;
  out.push({ name: compare ? `Rewire: ${won}` : 'Rewire verdict', comment: [ins.verdict.headline, ins.verdict.sub].filter(Boolean).join(' '), from: 0, color: 'purple' });
  // The opening.
  const opening = { strong: 'Strong opening', steady: 'Steady opening', slow: 'Slow start' }[v.hookTag];
  const openNote = { strong: 'The first seconds hold attention better than the rest.', steady: 'The first seconds hold about as well as the rest.',
    slow: `The first seconds land softer than the rest${v.peakContent > 3 ? `. Try opening on what's at ${clock(v.peakContent)}, the best moment` : ''}.` }[v.hookTag];
  if (opening) out.push({ name: opening, comment: openNote, from: 0, to: Math.min(3, v.seconds), color: v.hookTag === 'slow' ? 'orange' : 'green' });
  // The best moment.
  out.push({ name: 'Best moment', comment: `Attention peaks here (${clock(v.peakContent)}).${v.audienceClear && v.cohorts[0] ? ` ${v.cohorts[0].label} respond best overall.` : ''}`, from: v.peakContent, color: 'green' });
  // The dips, as ranges, each with what to do.
  for (const d of v.dips) {
    const from = contentTime(d.from); const to = contentTime(d.to) + 1;
    out.push({ name: 'Attention dips', comment: `Attention sags from ${clock(from)} to ${clock(to)}. Tighten this stretch: trim it, add a cut or change of shot, or move a stronger moment here.`, from, to, color: 'red' });
  }
  // Where each driver takes over, for stretches of 3 seconds or more (at most eight).
  const det = v.detail;
  if (det?.rising) {
    runs(det.rising).map(r => ({ ...r, from: contentTime(r.from), to: contentTime(r.to) })).filter(r => r.to - r.from >= 3).slice(0, 8).forEach(({ value, from, to }) => {
      const r = { value };
      out.push({ name: `${MIX[r.value]} leads`, comment: `${MIX[r.value]} is what's rising most from ${clock(from)} to ${clock(to)}.`, from, to, color: 'blue' });
    });
  }
  // What to change, on the version the suggestions are for.
  const fixesFor = compare ? (f.fixesFor === v.name) : true;
  if (fixesFor && f.fixes.length) out.push({ name: 'What to change', comment: f.fixes.map((x, i) => `${i + 1}. ${x}`).join(' '), from: 0, color: 'yellow' });
  return out.sort((a, b) => a.from - b.from);
}

function markerXml(m, total, frames) {
  const inF = Math.min(frames(m.from), Math.max(0, total - 1));
  const outF = m.to != null ? Math.min(total, Math.max(inF + 1, frames(m.to))) : -1;
  return `<marker><name>${esc(m.name)}</name><comment>${esc(m.comment)}</comment><in>${inF}</in><out>${outF}</out></marker>`;
}

function sequenceXml({ key, title, file, meta, audioOnly, markers }) {
  const rate = rateFor(meta.fps ?? 30);
  const RATE = rate.xml;
  const frames = s => Math.max(0, Math.round(s * rate.fps));
  // The clip's length in frames: the video track's own count where it's known (the file can run a little longer, in sound).
  const n = meta.frames && Math.abs(rate.fps - meta.fps) < 0.02 ? meta.frames : frames(meta.seconds);
  const channels = meta.channels || 2;
  const TC = `<timecode>${RATE}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>`;
  const fileXml = `<file id="file-${key}"><name>${esc(file)}</name><pathurl>${esc(encodeURI(file))}</pathurl>${RATE}<duration>${n}</duration>${TC}`
    + `<media>${audioOnly ? '' : `<video><samplecharacteristics>${RATE}<width>${meta.width}</width><height>${meta.height}</height></samplecharacteristics></video>`}`
    + `<audio><samplecharacteristics><depth>16</depth><samplerate>${meta.sampleRate || 48000}</samplerate></samplecharacteristics><channelcount>${channels}</channelcount></audio></media></file>`;
  const clip = (id, fileTag, extra = '') => `<clipitem id="${id}"><name>${esc(file)}</name><enabled>TRUE</enabled><duration>${n}</duration>${RATE}`
    + `<start>0</start><end>${n}</end><in>0</in><out>${n}</out>${fileTag}${extra}</clipitem>`;
  let fileUsed = false;
  const fileTag = () => { if (fileUsed) return `<file id="file-${key}"/>`; fileUsed = true; return fileXml; };
  const video = audioOnly ? '' : `<video><format><samplecharacteristics>${RATE}<width>${meta.width}</width><height>${meta.height}</height>`
    + `<pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics></format>`
    + `<track>${clip(`clip-${key}-v`, fileTag(), '<sourcetrack><mediatype>video</mediatype></sourcetrack>')}</track></video>`;
  const audioTracks = (channels === 1 ? [1] : [1, 2]).map(ch => `<track>${clip(`clip-${key}-a${ch}`, fileTag(), `<sourcetrack><mediatype>audio</mediatype><trackindex>${ch}</trackindex></sourcetrack>`)}</track>`).join('');
  return `<sequence id="seq-${key}"><name>${esc(title)}</name><duration>${n}</duration>${RATE}`
    + `<timecode>${RATE}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>`
    + `<media>${video}<audio>${audioTracks}</audio></media>`
    + markers.map(m => markerXml(m, n, frames)).join('') + '</sequence>';
}

const MARKERS_NOTE = `Markers
- "Rewire verdict" (or win/lose, for a comparison), at the start
- The opening: "Strong opening", "Steady opening" or "Slow start", over the first seconds
- "Best moment": where attention peaks
- "Attention dips": a range where attention sags, with what to change
- "<Driver> leads": which driver is rising most over each stretch (Payoff, Sound, Story...)
- "What to change": Rewire's suggestions`;

/** Each version's sound and marker file, one per line, for the audio editors' steps. */
const pairs = list => list.map(x => `   ${x.audio ? `"${x.audio}"` : `your own copy of ${x.title}`}  ->  "${x.extra}"`).join('\n');

/**
 * The editors this export opens in. All read the same file (Final Cut Pro 7 XML); each gets its own steps and file
 * names. After Effects can't read the XML itself, so it goes through Premiere Pro.
 */
export const EDITORS = {
  premiere: {
    name: 'Adobe Premiere Pro', short: 'Premiere', group: 'video',
    steps: xml => `1. Unzip this folder somewhere you'll keep it.
2. In Premiere Pro: File > Import, and choose "${xml}".
3. If Premiere asks where the media is, point it at this folder.
4. Open the sequence in the new bin. Rewire's notes are the markers along the timeline:
   hover a marker, or open Window > Markers to read them all.`,
  },
  resolve: {
    name: 'DaVinci Resolve', short: 'Resolve', group: 'video',
    steps: xml => `1. Unzip this folder somewhere you'll keep it.
2. In DaVinci Resolve, open a project, then File > Import > Media..., and choose the video file(s) in this folder.
   (If Resolve offers to change the project frame rate to match, say yes.)
3. File > Import > Timeline..., and choose "${xml}".
4. In the import window, UNTICK "Automatically import source clips into media pool", then click Ok.
   Resolve links the timeline to the clips you added in step 2.
   If a clip still shows red (offline): right-click it in the Media Pool > Relink Selected Clips, and choose this folder.
5. Open the new timeline. Rewire's notes are the timeline markers: double-click one to read its note,
   or open the Index (Edit page) > Markers to see them all.`,
  },
  aftereffects: {
    name: 'Adobe After Effects', short: 'After Effects', via: 'Premiere Pro', group: 'video',
    steps: xml => `After Effects can't open this file directly; it comes in through Premiere Pro.
1. Unzip this folder somewhere you'll keep it.
2. In Premiere Pro: File > Import, and choose "${xml}". Save the Premiere project.
3. In After Effects: File > Import > File, choose that Premiere project (.prproj), and import the Rewire
   sequence. It opens as a composition with the video, and Rewire's notes as composition markers.
   (Or, with both apps open, right-click the sequence in Premiere and use Replace with After Effects Composition.)`,
  },
  // Audio editors (audioExport.js). Their steps get the list of files per version: [{ title, audio, extra }].
  audacity: {
    name: 'Audacity', short: 'Audacity', group: 'audio', sub: 'Label track',
    steps: list => `1. Unzip this folder somewhere you'll keep it.
2. In Audacity: File > Open, and choose the sound${list.length > 1 ? ' for one version (each opens in its own window)' : ''}.
3. Then File > Import > Labels..., and choose its label file:
${pairs(list)}
4. Rewire's notes are on the label track under the sound. Notes about a stretch (a dip, a driver) span it;
   click a label to jump there.`,
  },
  audition: {
    name: 'Adobe Audition', short: 'Audition', group: 'audio', sub: 'Markers',
    steps: list => `1. Unzip this folder somewhere you'll keep it.
2. In Audition: File > Open, and choose the sound${list.length > 1 ? ' for one version' : ''}.
3. With it open, File > Import > Markers from File, and choose its marker file:
${pairs(list)}
4. Open Window > Markers to see Rewire's notes. Each note is in the Description column; notes about
   a stretch are range markers.`,
  },
  wav: {
    name: 'Any audio editor', short: 'WAV', group: 'audio', sub: 'WAV with markers inside', icon: 'wav',
    steps: list => `1. Unzip this folder somewhere you'll keep it.
2. Open ${list.map(x => `"${x.audio ?? x.extra}"`).join(' and ')} in your editor (Reaper, Audition, Sound Forge, WaveLab and others).
   Rewire's notes are already inside the file, as markers: each has a short name and the full note, and notes about
   a stretch are regions.
   In Reaper, if no markers show: Preferences > Media > tick "Import embedded cues/markers", then open the file again.`,
  },

};

const HOW_TO = (title, editor, arg) => `Rewire export: ${title}

Open in ${editor.name}
${editor.steps(arg)}

${MARKERS_NOTE}

Also in this folder: the full report (Rewire report.html).
${editor.group === 'video' ? `The same XML also opens in ${Object.values(EDITORS).filter(e => e !== editor && !e.via && e.group === 'video').map(e => e.name).join(' and ')}.\n` : ''}Rewire's scores are predictions from a simulated audience, not measurements of real viewers.
`;

/** Builds the ZIP for one editor (a key of EDITORS) and downloads it. onStep(text) reports progress. */
export async function exportForEditor(ins, editorKey = 'premiere', onStep = () => {}) {
  const editor = EDITORS[editorKey] ?? EDITORS.premiere;
  const f = analysisFacts(ins);
  const audioOnly = ins.medium === 'audio';
  const files = []; const seqs = []; const audioList = [];
  const audioEditor = editor.group === 'audio';
  for (const v of ins.videos) {
    const link = ins.media?.[v.key]?.video;
    let file = null; let meta = null; let blob = null; let ext = null;
    if (link) {
      onStep(`Fetching ${v.name}…`);
      const res = await fetch(api.mediaUrl(link));
      if (res.ok) {
        blob = await res.blob();
        ext = EXT[blob.type.split(';')[0]] ?? (audioOnly ? 'mp3' : 'mp4');
        file = `${fileSafe(v.name)}.${ext}`;
        meta = await probe(blob, audioOnly);
        if (!audioEditor) files.push({ name: file, data: blob });
      }
    }
    // No kept file: still give the markers, with the length from the analysis, to link to the person's own copy.
    if (!meta) meta = { seconds: v.seconds, width: 1920, height: 1080 };
    if (!file) file = `${fileSafe(v.name)}.${audioOnly ? 'mp3' : 'mp4'}`;
    if (audioEditor) {
      const out = await audioFilesFor(editorKey, { name: fileSafe(v.name), blob, ext, meta, markers: markersFor(ins, v) }, onStep);
      files.push(...out.files);
      audioList.push({ title: v.name, audio: out.audio, extra: out.extra });
      continue;
    }
    seqs.push(sequenceXml({ key: v.key, title: `Rewire · ${v.name}`, file, meta, audioOnly, markers: markersFor(ins, v) }));
  }
  onStep('Packing…');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="4"><project><name>${esc(`Rewire · ${f.title}`)}</name><children>${seqs.join('')}</children></project></xmeml>\n`;
  const base = fileSafe(f.title);
  const xmlName = `${base} - ${editor.via ?? editor.short}.xml`;
  const zip = await makeZip([
    ...(audioEditor ? [] : [{ name: `${base}/${xmlName}`, data: xml }]),
    ...files.map(x => ({ name: `${base}/${x.name}`, data: x.data })),
    { name: `${base}/Rewire report.html`, data: buildReport(ins) },
    { name: `${base}/How to open.txt`, data: HOW_TO(f.title, editor, audioEditor ? audioList : xmlName) },
  ]);
  const url = URL.createObjectURL(zip);
  const a = document.createElement('a');
  a.href = url; a.download = `${base} · Rewire for ${editor.short}.zip`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { kept: audioEditor ? audioList.filter(x => x.audio).length : files.length, total: ins.videos.length };
}

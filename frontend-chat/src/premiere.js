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

const FPS = 30;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const frames = s => Math.max(0, Math.round(s * FPS));
const RATE = `<rate><timebase>${FPS}</timebase><ntsc>FALSE</ntsc></rate>`;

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
  });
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

function markerXml(m, total) {
  const inF = Math.min(frames(m.from), Math.max(0, total - 1));
  const outF = m.to != null ? Math.min(total, Math.max(inF + 1, frames(m.to))) : -1;
  return `<marker><name>${esc(m.name)}</name><comment>${esc(m.comment)}</comment><in>${inF}</in><out>${outF}</out></marker>`;
}

function sequenceXml({ key, title, file, meta, audioOnly, markers }) {
  const n = frames(meta.seconds);
  const fileXml = `<file id="file-${key}"><name>${esc(file)}</name><pathurl>${esc(encodeURI(file))}</pathurl>${RATE}<duration>${n}</duration>`
    + `<media>${audioOnly ? '' : `<video><samplecharacteristics>${RATE}<width>${meta.width}</width><height>${meta.height}</height></samplecharacteristics></video>`}`
    + `<audio><samplecharacteristics><depth>16</depth><samplerate>48000</samplerate></samplecharacteristics><channelcount>2</channelcount></audio></media></file>`;
  const clip = (id, kind, fileTag, extra = '') => `<clipitem id="${id}"><name>${esc(file)}</name><enabled>TRUE</enabled><duration>${n}</duration>${RATE}`
    + `<start>0</start><end>${n}</end><in>0</in><out>${n}</out>${fileTag}${extra}</clipitem>`;
  let fileUsed = false;
  const fileTag = () => { if (fileUsed) return `<file id="file-${key}"/>`; fileUsed = true; return fileXml; };
  const video = audioOnly ? '' : `<video><format><samplecharacteristics>${RATE}<width>${meta.width}</width><height>${meta.height}</height>`
    + `<pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics></format>`
    + `<track>${clip(`clip-${key}-v`, 'video', fileTag())}</track></video>`;
  const audioTracks = [1, 2].map(ch => `<track>${clip(`clip-${key}-a${ch}`, 'audio', fileTag(), `<sourcetrack><mediatype>audio</mediatype><trackindex>${ch}</trackindex></sourcetrack>`)}</track>`).join('');
  return `<sequence id="seq-${key}"><name>${esc(title)}</name><duration>${n}</duration>${RATE}`
    + `<timecode>${RATE}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>`
    + `<media>${video}<audio>${audioTracks}</audio></media>`
    + markers.map(m => markerXml(m, n)).join('') + '</sequence>';
}

const MARKERS_NOTE = `Markers
- "Rewire verdict" (or win/lose, for a comparison), at the start
- The opening: "Strong opening", "Steady opening" or "Slow start", over the first seconds
- "Best moment": where attention peaks
- "Attention dips": a range where attention sags, with what to change
- "<Driver> leads": which driver is rising most over each stretch (Payoff, Sound, Story...)
- "What to change": Rewire's suggestions`;

/**
 * The editors this export opens in. All read the same file (Final Cut Pro 7 XML); each gets its own steps and file
 * names. After Effects can't read the XML itself, so it goes through Premiere Pro.
 */
export const EDITORS = {
  premiere: {
    name: 'Adobe Premiere Pro', short: 'Premiere',
    steps: xml => `1. Unzip this folder somewhere you'll keep it.
2. In Premiere Pro: File > Import, and choose "${xml}".
3. If Premiere asks where the media is, point it at this folder.
4. Open the sequence in the new bin. Rewire's notes are the markers along the timeline:
   hover a marker, or open Window > Markers to read them all.`,
  },
  resolve: {
    name: 'DaVinci Resolve', short: 'Resolve',
    steps: xml => `1. Unzip this folder somewhere you'll keep it.
2. In DaVinci Resolve, open a project, then File > Import > Timeline..., and choose "${xml}".
3. In the import window, keep "Automatically import source clips into media pool" ticked.
   If Resolve asks where the media is, point it at this folder.
4. Open the new timeline. Rewire's notes are the timeline markers: double-click one to read its note,
   or open the Index (Edit page) > Markers to see them all.`,
  },
  aftereffects: {
    name: 'Adobe After Effects', short: 'After Effects', via: 'Premiere Pro',
    steps: xml => `After Effects can't open this file directly; it comes in through Premiere Pro.
1. Unzip this folder somewhere you'll keep it.
2. In Premiere Pro: File > Import, and choose "${xml}". Save the Premiere project.
3. In After Effects: File > Import > File, choose that Premiere project (.prproj), and import the Rewire
   sequence. It opens as a composition with the video, and Rewire's notes as composition markers.
   (Or, with both apps open, right-click the sequence in Premiere and use Replace with After Effects Composition.)`,
  },
};

const HOW_TO = (title, editor, xml) => `Rewire export: ${title}

Open in ${editor.name}
${editor.steps(xml)}

${MARKERS_NOTE}

Also in this folder: the full report (Rewire report.html).
The same XML also opens in ${Object.values(EDITORS).filter(e => e !== editor && !e.via).map(e => e.name).join(' and ')}.
Rewire's scores are predictions from a simulated audience, not measurements of real viewers.
`;

/** Builds the ZIP for one editor (a key of EDITORS) and downloads it. onStep(text) reports progress. */
export async function exportForEditor(ins, editorKey = 'premiere', onStep = () => {}) {
  const editor = EDITORS[editorKey] ?? EDITORS.premiere;
  const f = analysisFacts(ins);
  const audioOnly = ins.medium === 'audio';
  const files = []; const seqs = [];
  for (const v of ins.videos) {
    const link = ins.media?.[v.key]?.video;
    let file = null; let meta = null;
    if (link) {
      onStep(`Fetching ${v.name}…`);
      const res = await fetch(api.mediaUrl(link));
      if (res.ok) {
        const blob = await res.blob();
        const ext = EXT[blob.type.split(';')[0]] ?? (audioOnly ? 'mp3' : 'mp4');
        file = `${fileSafe(v.name)}.${ext}`;
        meta = await probe(blob, audioOnly);
        files.push({ name: file, data: blob });
      }
    }
    // No kept file: still give the markers, with the length from the analysis, to link to the person's own copy.
    if (!meta) meta = { seconds: v.seconds, width: 1920, height: 1080 };
    if (!file) file = `${fileSafe(v.name)}.${audioOnly ? 'mp3' : 'mp4'}`;
    seqs.push(sequenceXml({ key: v.key, title: `Rewire · ${v.name}`, file, meta, audioOnly, markers: markersFor(ins, v) }));
  }
  onStep('Packing…');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="4"><project><name>${esc(`Rewire · ${f.title}`)}</name><children>${seqs.join('')}</children></project></xmeml>\n`;
  const base = fileSafe(f.title);
  const xmlName = `${base} - ${editor.via ?? editor.short}.xml`;
  const zip = await makeZip([
    { name: `${base}/${xmlName}`, data: xml },
    ...files.map(x => ({ name: `${base}/${x.name}`, data: x.data })),
    { name: `${base}/Rewire report.html`, data: buildReport(ins) },
    { name: `${base}/How to open.txt`, data: HOW_TO(f.title, editor, xmlName) },
  ]);
  const url = URL.createObjectURL(zip);
  const a = document.createElement('a');
  a.href = url; a.download = `${base} · Rewire for ${editor.short}.zip`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { kept: files.length, total: ins.videos.length };
}

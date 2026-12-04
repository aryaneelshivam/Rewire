import React from 'react';

/**
 * The demo's guided tour: every part of a finished analysis, in order down the page and then through the chat.
 * Targets are found when the step opens; see Tour.jsx for the step format.
 */
const q = sel => () => document.querySelector(sel);
const lastOf = sel => () => [...document.querySelectorAll(sel)].at(-1);
const lane = cls => () => document.querySelector(`.tl-track .tl-row:has(.${cls})`);
const extra = n => () => document.querySelectorAll('.tl-track .tl-row:has(.tl-extra)')[n];
const verdict = sel => () => document.querySelector(`.answer:has(.verdict-kicker) ${sel}`);

export const TOUR_STEPS = [
  {
    title: 'Hi, I’m Peek!',
    mood: 'celebrating',
    body: 'I’ll show you around a real Rewire result. Two versions of a snack ad, vidA and vidB, were each shown to the same 200 simulated viewers. Rewire predicted how strongly they responded, second by second, and which version works better. Use the buttons or your arrow keys; Esc ends the tour.',
  },

  // The page around the result
  {
    target: q('.chat-title'), title: 'This analysis', mood: 'listening', chat: 'closed',
    body: 'Every analysis gets a page like this one, named after what was compared: here, vidA vs vidB.',
  },
  {
    target: q('.demo-tag'), title: 'You’re in the demo', mood: 'idle',
    body: 'Everything here works, except starting a new analysis. Rewire is invite-only during the beta: sign in to analyse your own videos or audio.',
  },

  // The player
  {
    target: q('.player-switch'), title: 'Pick a version', mood: 'listening',
    body: 'Switch between the two videos. The crown marks the winner. The player, the live readout and the timeline all follow the version you pick.',
    try: 'Try it: tap vidB, then back to vidA.',
  },
  {
    target: q('.player-head'), title: 'Which one is playing', mood: 'idle',
    body: 'The version in the player, and whether it’s the winning creative.',
  },
  {
    target: q('.player-stage'), title: 'The video', mood: 'listening',
    body: 'The creative itself. Click it to play or pause. Everything else on the page follows wherever the video is.',
  },
  {
    target: q('.player-controls'), title: 'Player controls', mood: 'idle',
    body: 'Play and pause, sound on or off, playback speed (1×, 1.5×, 2× or 0.5×) and the scrubber to move through the video. The mark on the scrubber is the peak: the strongest moment.',
  },

  // The live readout
  {
    target: q('aside.now'), title: 'At the playhead', mood: 'surprised',
    body: 'A live readout of the moment the video is at. Press play and watch it change. I react too: I cheer at the best moment, light up at strong ones and droop at the weakest.',
  },
  {
    target: q('.now-gauge'), title: 'Attention here', mood: 'listening',
    body: 'How strongly this second lands, against the rest of the same video. 90% means it’s stronger than 90% of its seconds; low numbers flag the weakest moments.',
  },
  {
    target: q('.now-aud-block'), title: 'Audiences now', mood: 'idle',
    body: 'How each age group (Kids, Gen Z, Adults and 55+) is responding at this second, and which one leads right now.',
  },
  {
    target: q('.now-pair .now-block:first-child'), title: 'Rising now', mood: 'idle',
    body: 'The driver climbing fastest at this moment. Drivers are the reasons people respond: payoff, sound, focus, memorability, story, relatability and urge to act.',
  },
  {
    target: q('.now-pair .now-block:last-child'), title: 'Best moment', mood: 'celebrating',
    body: 'The single strongest second of this version. A response builds for about two seconds, so times point at what was on screen just before.',
  },
  {
    target: q('.now-line-block'), title: 'Being said', mood: 'listening',
    body: 'The line of speech at the playhead, from the video’s transcript, so you can see what was said as the response moved.',
  },

  // The timeline
  {
    target: q('.tl-title'), title: 'The timeline', mood: 'listening',
    body: 'The whole video on one time axis. Click anywhere on it to jump the video there, or drag across it to select a stretch to replay on a loop. Both versions are stacked here to compare; these chips show one or both.',
  },
  {
    target: q('.tl-tools'), title: 'Filters and notes', mood: 'idle',
    body: 'The filters show or hide each kind of marker. Bookmark saves the current second with a note; Product reveal flags the moment the product appears. Notes stay in your browser.',
  },
  {
    target: lane('tl-sections'), title: 'Sections', mood: 'idle',
    body: 'The video split into its opening hook, development and close. Select a section to compare that stretch across both versions.',
  },
  {
    target: lane('tl-film'), title: 'Filmstrip', mood: 'listening',
    body: 'Frames from the video, with a line wherever a scene cuts. The label counts the scenes. Audio files show their waveform here instead.',
  },
  {
    target: lane('tl-dialogue'), title: 'Dialogue', mood: 'idle',
    body: 'Every spoken line, placed where it’s said. Click one to jump there.',
  },
  {
    target: lane('tl-markers'), title: 'Markers', mood: 'surprised',
    body: 'Key moments: scene cuts, sound changes, brand mentions and calls to action, plus where the response rises, drops or peaks. Click a marker for what it is and how it was found.',
  },
  {
    target: extra(0), title: 'Attention, second by second', mood: 'listening',
    body: 'The overall response each second. The shaded start is the hook, the opening seconds that decide whether people stay. Grey bands are dips where attention sags, and the dot marks the best moment.',
  },
  {
    target: extra(1), title: 'Audiences', mood: 'idle',
    body: 'One row per age group and one square per second. Darker squares mean a stronger response, so you can see who’s with the video at each moment, and who drifts.',
  },
  {
    target: extra(2), title: 'Rising', mood: 'idle',
    body: 'Which driver is climbing most each second, in its colour. Long runs show what carries each stretch of the video.',
  },
  {
    target: q('.drv-legend'), title: 'The key', mood: 'idle',
    body: 'What each driver’s colour means, and the shading for audiences, from weaker to stronger.',
  },

  // The conversation
  {
    target: ({ wide }) => document.querySelector(wide ? '[aria-controls="ai-side"]' : '.composer'),
    title: 'Ask Rewire', mood: 'listening',
    body: 'The conversation about the result lives here. It opens when a result arrives, and you can close it or bring it back any time.',
  },
  {
    target: verdict('.verdict-head'), title: 'The verdict', mood: 'celebrating', chat: 'open',
    body: 'In plain words: which version wins, by how much, and why. Here vidA lands 48% stronger, with every audience, thanks to memorability and visuals.',
  },
  {
    target: verdict('.metrics'), title: 'Headline numbers', mood: 'idle', chat: 'open',
    body: 'How much stronger the winner is overall, and how many of the four age groups it wins.',
  },
  {
    target: verdict('figure'), title: 'Attention compared', mood: 'listening', chat: 'open',
    body: 'Both versions’ attention over time on one scale. Hover for any second, or tap a name in the legend to hide that line.',
  },
  {
    target: verdict('.versus-table'), title: 'Side by side', mood: 'idle', chat: 'open',
    body: 'How each opening lands against the rest of its video, each one’s best moment, and the share of seconds that land strongly.',
  },
  {
    target: lastOf('.chips'), title: 'Follow-up questions', mood: 'listening', chat: 'open',
    body: 'Each answers with its own chart: how the opening lands, where people drift, what’s working, who likes it most, how it shifts over time, and what to change. A question disappears once it’s asked.',
    try: 'Try one now, then press Next.',
  },
  {
    target: lastOf('.composer'), title: 'Ask your own question', mood: 'thinking', chat: 'open',
    body: 'Type anything about the result. In the full app an AI assistant answers from every number in the analysis; in this demo I match your question to one of the answers above.',
  },

  // Sharing, and the workspace
  {
    target: q('[aria-label="Share the result"]'), title: 'Share', mood: 'celebrating',
    body: 'Turns the result into an image card, ready to download, copy or send from your phone.',
  },
  {
    target: q('[aria-label="Open the report"]'), title: 'Report', mood: 'idle',
    body: 'A one-page report with the verdict, charts and suggested fixes, to print or save as a PDF.',
  },
  {
    target: q('.side-item'), title: 'Your analyses', mood: 'idle', menu: true,
    body: 'Every analysis is saved in this list to reopen later, with its chat and charts. Here it’s just this one.',
  },
  {
    target: q('.side-links'), title: 'How Rewire works', mood: 'listening', menu: true,
    body: 'A plain-words explanation of how Rewire builds its simulated audience and measures the response.',
  },

  {
    title: 'That’s Rewire!', mood: 'celebrating',
    body: 'Explore the result on your own: play the videos, tap around the timeline and ask questions. You can restart this tour any time with the Tour button at the top.',
    action: <a className="tour-btn primary" href="/">Sign in</a>,
  },
];

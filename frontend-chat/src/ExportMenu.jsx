import React from 'react';
import { Menu } from '@base-ui/react/menu';
import { Download, ChevronDown, Loader2 } from 'lucide-react';
import { EDITORS } from './premiere';

// Each editor's own app icon (public/logos).
const LOGO = {
  premiere: '/logos/premiere-pro.svg',
  resolve: '/logos/davinci-resolve.png',
  aftereffects: '/logos/after-effects.svg',
};

/**
 * The Export button: a dropdown of the video editors the export opens in. Picking one downloads a ZIP with the
 * video(s), the timeline file with Rewire's notes as markers, the report and steps for that editor.
 * busy: progress text while an export is being made (the button shows it and is disabled).
 */
export default function ExportMenu({ onPick, busy }) {
  return (
    <Menu.Root>
      <Menu.Trigger className="head-btn" disabled={!!busy} aria-label="Export to a video editor">
        {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
        <span>{busy ?? 'Export'}</span>
        {!busy && <ChevronDown size={14} aria-hidden="true" className="export-caret" />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={8} collisionPadding={10} className="export-positioner">
          <Menu.Popup className="export-menu">
            <p className="export-head">Open in your editor, with Rewire’s notes as timeline markers</p>
            {Object.entries(EDITORS).map(([key, e]) => (
              <Menu.Item key={key} className="export-item" onClick={() => onPick(key)}>
                <img className="export-badge" src={LOGO[key]} alt="" width="34" height="34" />
                <span className="export-text">
                  <strong>{e.name}</strong>
                  <span>{e.via ? `Through ${e.via}` : 'Timeline with markers'}</span>
                </span>
              </Menu.Item>
            ))}
            <p className="export-foot">Each download has the video, the timeline file, the report and steps to open it.</p>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

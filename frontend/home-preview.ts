import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import type { HomeLayout, LogicalDevice, HAState } from '../shared/models';
import { buildingPlan, type SpatialPlan } from '../shared/spatial';
import { roomEntityIds } from '../shared/spatial-state';
import { layoutName } from './home-picker';
import { tr } from './i18n';
import { mpIcon } from './icons';

/** Read-only layout sketch. Never mount a second dashboard, listen for voice or issue commands. */
export function homePreview(layout: HomeLayout, name: string, spatial: SpatialPlan | undefined, equipment: LogicalDevice[], states?: Record<string, HAState>) {
  const { style } = layout;
  const immersion = style === 'immersion', activity = style === 'activite', maison = style === 'maison';
  const floor = immersion ? spatial?.floors.find(f => f.rooms.some(r => r.id === layout.roomId)) : undefined;
  const plan = spatial?.enabled ? buildingPlan(spatial, floor?.buildingId ?? '') : undefined;
  const rooms = plan?.floors.flatMap(f => f.rooms) ?? [];
  const room = immersion ? rooms.find(r => r.id === layout.roomId) ?? rooms.find(r => roomEntityIds(r).length) ?? rooms[0] : undefined;
  const visible = equipment.filter(d => !d.hidden && !d.disabled);
  const items = room ? visible.filter(d => roomEntityIds(room).includes(d.entityId) || (room.areaId && d.areaId === room.areaId)) : visible;
  const tiles = items.slice(0, 4).map(d => html`<span>${mpIcon(d.category === 'light' ? 'bulb' : 'tune', 16)}${d.name}</span>`);
  return html`<div class="hs-preview" inert>
    <div class="hp-caption"><span>${tr('Aperçu')} · ${name}</span><b>${layoutName(style)}</b></div>
    <div class="hp-panels" data-preview=${style}>
      <div class="hp-plan preview-card">
        <h3>${room?.name ?? (activity ? tr('Activité') : tr('Maison'))}</h3>
        ${plan && rooms.length ? keyed(style, html`<mp-spatial-viewer bare quiet .plan=${plan} .hass=${{ states: states ?? {} }}
          .focusRoom=${room?.id ?? ''} .layer=${activity ? 'media' : 'lights'}></mp-spatial-viewer>`)
          : html`<div class="hp-empty">${mpIcon('plan', 48)}${tr('Plan 3D (optionnel)')}</div>`}
        <div class="hp-layers">${mpIcon('bulb', 17)}${mpIcon('thermo', 17)}${mpIcon('shutter', 17)}${mpIcon('music', 17)}</div>
      </div>
      <div class="hp-side preview-card">
        <h3>${activity ? tr('Multimédia') : room?.name ?? tr('En ce moment')}</h3>
        ${activity ? html`<div class="hp-album">${mpIcon('music', 42)}</div><div class="hp-layers">${mpIcon('play', 23)}</div>`
          : immersion && tiles.length ? tiles : html`<span>${mpIcon('rooms', 17)}${tr('{n} pièce|{n} pièces', { n: rooms.length })}</span>
            <span>${mpIcon('bulb', 17)}${tr('{n} lumière|{n} lumières', { n: visible.filter(d => d.category === 'light').length })}</span>`}
      </div>
      ${maison ? html`<div class="hp-shelf"><h3>${tr('Raccourcis')}</h3>${tiles}</div>` : nothing}
    </div>
  </div>`;
}

export const homePreviewStyles = css`
  .hs-preview{container-type:inline-size}
  .hp-caption,.hp-layers,.hp-panels span,.hp-shelf{display:flex;align-items:center;gap:8px}
  .hp-caption{padding:18px 4px;justify-content:space-between;font-size:13px}
  .hp-caption span,.hp-panels h3{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hp-caption b{color:var(--mp-accent)}
  .hp-panels{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr);gap:10px}
  .hp-panels .preview-card{padding:12px;min-width:0;overflow:hidden}
  .hp-panels h3{font:19px var(--preview-font);margin:0}
  .hp-plan{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:8px;height:392px}
  .hp-plan mp-spatial-viewer{min-height:0;pointer-events:none}
  .hp-presence{height:min(60dvh,520px);padding:10px;overflow:hidden}.hp-presence mp-spatial-viewer{pointer-events:none}.hp-presence .hp-empty{height:100%}
  .hp-empty{display:grid;align-content:center;justify-items:center;gap:10px}
  .hp-layers{justify-content:space-around;border-radius:12px;padding:10px;background:#edf6ff17}
  .hp-side,.hp-shelf{display:flex;flex-direction:column;gap:12px}
  .hp-panels span{min-width:0;padding:12px 9px;border-radius:12px;background:#113656a8;border:1px solid #cae7ff42;overflow-wrap:anywhere;font-size:12px}
  .hp-panels span svg{flex-shrink:0}
  .hp-album{display:grid;place-items:center;aspect-ratio:1;border-radius:16px;background:radial-gradient(circle at 27% 32%,#fbad59,transparent 58%),linear-gradient(135deg,#d65778,#16395c)}
  .hp-panels[data-preview=maison] .hp-plan{height:320px;background:transparent;backdrop-filter:none;border-color:transparent;box-shadow:none}
  .hp-panels[data-preview=maison] .hp-side{align-self:center}
  .hp-shelf{grid-column:1/-1;flex-direction:row;flex-wrap:wrap}
  .hp-shelf h3{width:100%}
  .hp-shelf span{flex:1}
  @container(max-width:480px){.hp-panels{grid-template-columns:minmax(0,1fr)}.hp-plan{height:290px}.hp-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.hp-side h3{grid-column:1/-1}.hp-album{max-width:95px}.hp-shelf span{flex:1 1 36%}}
`;

import { html, nothing, type LitElement, type TemplateResult } from 'lit';
import type { HouseVoice } from '../shared/models';
import type { Hass } from './ha/client';
import { language, locale, tr } from './i18n';
import type { MessageKey } from './locales';
import { toggle, valueOf } from './studio-controls';
import { addFact, factsOf, loadFacts, removeFact, setPersona, TOPICS, type FactsListing, type FactTopic } from './v2/facts';
import { engineVoices, followsHouse, mediaVoiceEngine, readVoicePrefs, speakOnDevice, speakWithHomeAssistant, speechEngines, unlockAudio, writeVoicePrefs, type Speech } from './v2/voice';

export const TOPIC_NAMES: Record<FactTopic, MessageKey> = { maison: 'Maison', pieces: 'Pièces', appareils: 'Appareils', habitudes: 'Habitudes', ambiances: 'Ambiances', style: 'Style', autre: 'Autre' };
interface Host { hass?: Hass; /** The voice of the house, in the project being edited. */ voice?: HouseVoice; change: (voice: HouseVoice | undefined) => void }

/** How Nexus speaks in the whole house, and what it knows of it. */
export class VoiceDesk {
  private facts?: FactsListing | 'error';
  private asked = false; private busy = false; private failure?: string;
  private engines: { id: string; name: string }[] = [];
  private voices: { engine: string; list: { id: string; name: string }[] } = { engine: '', list: [] };
  private speech?: Speech;
  constructor(private element: LitElement, private host: Host) {}
  private update() { this.element.requestUpdate(); }
  private engineName(id: string) { const friendly = this.host.hass?.states[id]?.attributes.friendly_name; return typeof friendly === 'string' && friendly ? friendly : this.engines.find(e => e.id === id)?.name ?? id; }

  private load() {
    const { hass } = this.host;
    if (this.asked || !hass) return;
    this.asked = true;
    void loadFacts(hass).then(facts => { this.facts = facts; }, () => { this.facts = 'error'; }).then(() => this.update());
    void speechEngines(hass, language()).then(list => { this.engines = list; this.update(); });
  }
  /** What was learned meanwhile, by voice or from a proposal, is read again. */
  refresh() { this.asked = false; }
  leave() { this.speech?.stop(); this.speech = undefined; }
  private async act(work: (hass: Hass) => Promise<FactsListing>, failure: string) {
    const { hass } = this.host;
    if (!hass || this.busy) return false;
    this.busy = true; this.failure = undefined; this.update();
    try { this.facts = await work(hass); return true; } catch { this.failure = failure; return false; }
    finally { this.busy = false; this.update(); }
  }
  private listen = async () => {
    const { hass, voice = { speak: 'device' } } = this.host;
    unlockAudio(); this.speech?.stop();
    const butler = typeof this.facts === 'object' && this.facts.persona === 'majordome';
    const text = butler ? tr('Bonjour Monsieur. Tout est en ordre dans la maison, à l’exception peut-être de la pile de linge.') : tr('Bonjour ! Je suis Nexus. Voici ma voix.');
    this.failure = undefined;
    const engine = hass && mediaVoiceEngine(hass, voice);
    try { this.speech = hass && engine ? await speakWithHomeAssistant(hass, text, language(), engine, voice.voice, voice.effect) : speakOnDevice(text, locale()); }
    catch { this.failure = tr('Cette voix ne répond pas. Vérifiez-la dans Home Assistant, ou choisissez-en une autre.'); }
    this.update();
  };

  page(): TemplateResult {
    this.load();
    const { hass, voice, change } = this.host, facts = this.facts, listing = typeof facts === 'object' ? facts : undefined, butler = listing?.persona === 'majordome';
    const now = !voice ? '' : voice.speak === 'ha' ? voice.engine ?? '' : voice.speak, set = (part: Partial<HouseVoice>) => { const next = { ...voice!, ...part }; for (const key of ['voice', 'effect'] as const) if (!next[key]) delete next[key]; change(next); };
    if (hass && voice?.speak === 'ha' && voice.engine && this.voices.engine !== voice.engine) { const engine = voice.engine; this.voices = { engine, list: [] }; void engineVoices(hass, engine, language()).then(list => { if (this.voices.engine === engine) { this.voices = { engine, list }; this.update(); } }); }
    const persona = (next: string) => this.act(h => setPersona(h, next), tr('La réponse n’a pas pu être enregistrée. Réessayez.')), own = !!voice && !followsHouse(readVoicePrefs());
    const known = [...new Set([...this.engines.map(e => e.id), ...(voice?.engine ? [voice.engine] : [])])];
    return html`<div class="panel-head"><h2>${tr('Voix de Nexus')}</h2><p>${tr('Comment Nexus parle, et ce qu’il sait de la maison')}</p></div>
      ${this.failure ? html`<p class="error" role="alert">${this.failure}</p>` : nothing}
      <div class="pick-words"><h3>${tr('Personnalité')}</h3><div class="words" role="group" aria-label=${tr('Personnalité')}><button ?disabled=${this.busy || !listing} aria-pressed=${!butler} @click=${() => void persona('standard')}>${tr('Standard')}</button><button ?disabled=${this.busy || !listing} aria-pressed=${butler} @click=${() => void persona('majordome')}>${tr('Majordome')}</button></div>
        <small>${butler ? tr('Majordome : « Monsieur », flegme et humour pince-sans-rire') : tr('Des réponses courtes et simples')}</small></div>
      <div class="controls"><label>${tr('Voix de la maison')}<select aria-label=${tr('Voix de la maison')} @change=${(e: Event) => { const v = valueOf(e); change(v === '' ? undefined : v === 'device' || v === 'off' ? { speak: v } : { speak: 'ha', engine: v, ...(voice?.effect ? { effect: voice.effect } : {}) }); }}>
          <option value="" .selected=${!voice}>${tr('Au choix de chaque écran')}</option><option value="device" .selected=${now === 'device'}>${tr('Voix de l’appareil')}</option>
          ${known.map(id => html`<option value=${id} .selected=${now === id}>${this.engineName(id)}</option>`)}<option value="off" .selected=${now === 'off'}>${tr('Muette')}</option></select></label>
        ${voice?.speak === 'ha' ? html`${this.voices.list.length > 1 ? html`<label>${tr('Timbre')}<select aria-label=${tr('Timbre')} @change=${(e: Event) => set({ voice: valueOf(e) || undefined })}><option value="" .selected=${!voice.voice}>${tr('Automatique')}</option>${this.voices.list.map(v => html`<option value=${v.id} .selected=${voice.voice === v.id}>${v.name}</option>`)}</select></label>` : nothing}
          ${toggle(tr('Effet hologramme'), voice.effect === 'holo', on => set({ effect: on ? 'holo' : undefined }))}` : nothing}
        <p class="hint">${tr('Pour tous les écrans qui n’ont pas choisi leur propre voix. Le mot d’éveil se choisit sur chaque écran, car il demande son micro : Plus → Sur cet écran.')}</p></div>
      <div class="words">${voice?.speak === 'off' ? nothing : html`<button @click=${() => void this.listen()}>${tr('Écouter la voix')}</button>`}
        ${own ? html`<button @click=${() => { const prefs = readVoicePrefs(); delete prefs.own; delete prefs.engine; delete prefs.voice; delete prefs.effect; writeVoicePrefs({ ...prefs, speak: 'device' }); this.update(); }}>${tr('Cet écran a sa propre voix : suivre la maison')}</button>` : nothing}</div>
      <h3>${tr('Ce que Nexus sait')}</h3>
      ${facts === undefined ? html`<p role="status">${tr('Chargement…')}</p>` : !listing ? html`<p class="hint">${tr('Nexus ne répond pas. Mettez MP Nexus à jour puis redémarrez Home Assistant.')}</p>`
        : html`<p class="hint">${tr('Nexus s’en sert pour mieux vous répondre. Retenu aussitôt, dans votre maison.')}</p>
          <form class="add fact" @submit=${(e: Event) => { e.preventDefault(); const form = e.currentTarget as HTMLFormElement, data = new FormData(form), text = String(data.get('fact') ?? '').trim(); if (text) void this.act(h => addFact(h, text, data.get('topic') as FactTopic), tr('Nexus ne garde pas les mots de passe ni les codes.')).then(done => { if (done) form.reset(); }); }}>
            <input name="fact" required maxlength="200" aria-label=${tr('Ajouter un fait')} placeholder=${tr('Ex. : le salon, c’est la pièce Living')}><select name="topic" aria-label=${tr('Sujet')}>${TOPICS.map(topic => html`<option value=${topic} .selected=${topic === 'autre'}>${tr(TOPIC_NAMES[topic])}</option>`)}</select><button type="submit" ?disabled=${this.busy}>${tr('Retenir')}</button></form>
          ${TOPICS.map(topic => { const list = factsOf(listing, topic); return list.length ? html`<div class="topic"><small>${tr(TOPIC_NAMES[topic])}</small><div class="lines">${list.map(f => html`<div class="line"><span>${f.text}</span><button ?disabled=${this.busy} aria-label=${`${tr('Oublier')} · ${f.text}`} @click=${() => void this.act(h => removeFact(h, f), tr('La réponse n’a pas pu être enregistrée. Réessayez.'))}>${tr('Oublier')}</button></div>`)}</div></div>` : nothing; })}`}`;
  }
}

import { HomeScreen } from './home-layout';
import { presenceEditor } from './presence-editor';
import { screensPage, shownLayout } from './studio-screens';
import { GuestDesk } from './studio-guests';
import { VoiceDesk } from './studio-voice';
import { lit } from './studio-scenes';
import { MPSceneEditor } from './v2/scene-editor';
import type { SceneTarget } from './v2/scenes';
import { defaultUntil } from './v2/guests';
import { trackedDevices } from '../shared/nearby';
import { applyAppearance } from './appearance';
import { isSection, revealSetting, settingSearch, studioRail, studioSize, studioSubs, type StudioSection, type StudioSize } from './studio-nav';
import { studioControls, studioStyles } from './studio-styles';
import { planPalette, type PlanPalette } from '../shared/spatial-state';
import { StudioPreview } from './studio-preview';
import { ProposalDesk } from './studio-proposals';
import { contentPage, housePage, layoutPage, lookName, photoPage, stylePage, type Look } from './studio-look';
import { fillRanges, followRange } from './range-fill';
import './spatial/editor';
import { defaultSpatialPlan, type SpatialPlan } from '../shared/spatial';
import { LitElement, html, nothing, type TemplateResult } from 'lit';
import type { AppearanceConfig, HouseVoice, InterfaceConfig, InterfaceVersion, MPHomeGraph, NavigationItem, Override, ProjectConfig, Snapshot } from '../shared/models';
import { MPDiscoveryEngine } from '../shared/discovery';
import { ensureDashboard, HARegistryReader, readProject, saveProject, setDeployed, type Hass, type ProjectResponse } from './ha/client';
import { screenFeed } from './ha/screen-feed';
import { glassStyles } from './styles';
import { LanguageController, tr, trDefault, trPlan } from './i18n';
import { accentOf, cssImage, DEFAULT_WALLPAPER, deleteWallpaper, listWallpapers, prepareWallpaper, readScreenLook, uploadWallpaper, WALLPAPERS, wallpaperSource, writeScreenLook, type ImportedWallpaper } from './wallpapers';
import { mpIcon } from './icons';
import { capabilityLabel, explainEvidence } from './evidence';
import { completeProject, interfaceVersion, migrateProject, projectChanges, projectLogoMark, type ProjectChange } from '../shared/project';

type Device = MPHomeGraph['devices'][number];
export class MPGlassSettings extends LitElement {
  static styles = [glassStyles, studioControls,studioStyles];

  static properties = { hass:{attribute:false}, response:{state:true}, graph:{state:true}, busy:{state:true}, failure:{state:true}, saved:{state:true}, activeSection:{state:true}, inventoryOpen:{state:true}, inventoryPage:{state:true}, query:{state:true}, dashboard:{state:true}, installed:{state:true}, selected:{state:true}, history:{state:true}, domainFilter:{state:true}, reviewQuery:{state:true}, notice:{state:true}, deployed:{state:true}, conflict:{state:true}, size:{reflect:true}, settingQuery:{state:true}, listQuery:{state:true}, listPage:{state:true}, nightPhoto:{state:true} };
  connectedCallback(){super.connectedCallback();this.addEventListener('spatial-persist',this.persistSpatial);addEventListener('beforeunload',this.warnUnsaved);addEventListener('pointerdown',this.closeMenu);this.measure.observe(this);}
  disconnectedCallback(){this.realHouse.hide();this.desk.finish();this.guests.leave();this.voice.leave();this.scenes?.release();this.removeEventListener('spatial-persist',this.persistSpatial);removeEventListener('beforeunload',this.warnUnsaved);removeEventListener('pointerdown',this.closeMenu);this.measure.disconnect();super.disconnectedCallback();}
  hass?: Hass;
  private response?: ProjectResponse;
  private graph?: MPHomeGraph;
  /** Registries of the last scan: the graph is rebuilt from it when a room or visibility changes. */
  private snapshot?: Snapshot;
  private busy=false; private failure=false; private saved=false; private started=false;
  /** URL path of the MP Nexus dashboard, "created" the first time the Studio adds it, "missing" when it could not. */
  private dashboard?:{urlPath:string;created:boolean}|'missing';
  /** Installed integration version: an update (HACS) keeps the old interface in memory until the page reloads. */
  private installed?:string;
  private activeSection:StudioSection='overview';
  /** Room really left by Home Assistant, sidebar deducted. */
  private size:StudioSize='desktop';
  private measure=new ResizeObserver(()=>{if(!this.clientWidth)return;this.size=studioSize(this.clientWidth);});
  private settingQuery='';
  private realHouse=new StudioPreview();
  /** The photo being chosen: that of the day or of the night. */
  private nightPhoto=false;
  private listQuery=''; private listPage=0;
  /** The settings this screen keeps for itself were taken for the whole house: they go once the project is saved. */
  private adopted=false;
  private inventoryOpen=false; private inventoryPage=0; private query='';
  private selected=new Set<string>(); private domainFilter=''; private reviewQuery='';
  /** Previous projects of this session, one per change: `undo` restores the last one until the project is saved. */
  private history:ProjectConfig[]=[]; private lastMutation?:{key:string;at:number};
  private notice?:string;
  /** False while the dashboard is a draft: hidden from users until deployed from here. Integrations older than 0.62.0 say nothing: deployed. */
  private deployed=true;
  /** The project saved elsewhere since this page loaded, with what differs from the edits here. */
  private conflict?:{remote:ProjectResponse;changes:ProjectChange[]};
  private fallback?:{source?:Snapshot;plan?:SpatialPlan};
  /** Wallpapers imported into Home Assistant, listed once the background section opens. */
  private imported?:ImportedWallpaper[]; private wallpaperNote?:string; private wallpaperBusy=false;
  private language=new LanguageController(this);
  private homeScreen = new HomeScreen(this);
  /** What an assistant proposes, seen before and after, accepted or refused here. */
  private desk=new ProposalDesk(this,((studio:MPGlassSettings)=>({
    get hass(){return studio.hass;},get response(){return studio.response;},get areas(){return studio.graph?.areas??[];},
    deviceName:(key:string)=>studio.graph?.devices.find(d=>d.entityKey===key)?.name??key,
    settle:async()=>{if(!studio.history.length)return true;await studio.save();return studio.saved;},
    take:async(saved:ProjectResponse)=>{studio.response={...studio.response,...saved,project:completeProject(saved.project)};screenFeed(studio.hass!.connection).accept({revision:saved.revision,screens:saved.project.interface?.screens??{}});studio.history=[];studio.lastMutation=undefined;studio.saved=true;HARegistryReader.invalidate(studio.hass!);await studio.scanInternal();},
    reload:async()=>{try{const now=await readProject(studio.hass!);studio.response={...studio.response,...now,project:completeProject(now.project)};if(studio.snapshot)studio.graph=MPDiscoveryEngine.discover(studio.snapshot,studio.response.project);}catch{studio.failure=true;}},
    invite:guest=>{studio.go('guests');studio.guests.prefill({...guest,until:guest.kind==='temporary'?guest.until??defaultUntil():null});},
  }))(this));
  private guests=new GuestDesk(this,((studio:MPGlassSettings)=>({get hass(){return studio.hass;},get landing(){return typeof studio.dashboard==='object'?`/${studio.dashboard.urlPath}/home`:undefined;}}))(this));
  private voice=new VoiceDesk(this,((studio:MPGlassSettings)=>({get hass(){return studio.hass;},get voice(){return studio.response?.project.interface?.voice;},change:(voice:HouseVoice|undefined)=>studio.changeInterface({voice},'voice')}))(this));
  /** Kept from page to page, with the draft in hand; what its scene would do is seen on the house, and nothing is commanded. */
  private scenes?:MPSceneEditor;
  private sceneTargets:SceneTarget[]=[];
  private renderScenes(){
    if(!this.scenes){this.scenes=new MPSceneEditor();this.scenes.embedded=true;this.scenes.addEventListener('mp-scene-shown',e=>{this.sceneTargets=(e as CustomEvent<SceneTarget[]>).detail;this.requestUpdate();});}
    this.scenes.hass=this.hass!;
    return html`${this.scenes}`;
  }
  private namedSection?:string;
  private proposed?:{project:ProjectConfig;graph:MPHomeGraph};
  /** The project on show: the one being edited, or what a proposal would make of it. */
  private onShow(){const shown=this.activeSection==='proposals'?this.desk.shown:undefined,project=shown??this.response?.project;if(!shown||!this.snapshot||!project)return{project,graph:this.graph};if(this.proposed?.project!==project)this.proposed={project,graph:MPDiscoveryEngine.discover(this.snapshot,project)};return this.proposed;}

  protected updated(){
    if(this.hass&&!this.started){this.started=true;const section=new URLSearchParams(location.search).get('section');if(isSection(section))this.activeSection=section;void this.load();}
    fillRanges(this.renderRoot);
    this.desk.start();
    // On a small phone, the page that is open shows its whole name among its neighbours.
    const subs=this.renderRoot.querySelector('.subs'),active=subs?.querySelector('.active');
    const named=`${this.activeSection} ${subs?.scrollWidth}/${subs?.clientWidth}`;
    if(named!==this.namedSection&&subs&&active){this.namedSection=named;subs.scrollLeft+=Math.max(0,active.getBoundingClientRect().right-subs.getBoundingClientRect().right);}
    const box=this.renderRoot.querySelector('.nexus'),{project,graph}=this.onShow();
    if(box&&project&&graph&&this.hass)this.realHouse.show(box,graph,project,this.activeSection==='scenes'?lit(this.hass,this.sceneTargets):this.activeSection==='proposals'?lit(this.hass,this.desk.targets):this.hass,this.activeSection==='background'?this.nightPhoto?'night':'day':undefined,shownLayout(this.activeSection==='interface'?this.opened:'',this.homeScreen,project.interface?.screens??{}));else this.realHouse.hide();
  }
  protected firstUpdated(){this.renderRoot.addEventListener('input',followRange);}
  /** Every way in goes through here: rail, cards, search. The address keeps the section, so a reload or a shared link comes back to it. */
  private go=(section:StudioSection,setting?:string)=>{
    if(section!==this.activeSection){this.opened='';this.guests.leave();this.voice.leave();if(section==='voice')this.voice.refresh();}this.activeSection=section;this.settingQuery='';this.keepAddress(section);
    void this.updateComplete.then(()=>{const panel=this.renderRoot.querySelector('.form-panel');if(!(setting&&panel&&revealSetting(panel,setting)))panel?.scrollTo({top:0});});
  };
  private keepAddress(section:StudioSection){const url=new URL(location.href);url.searchParams.set('section',section);history.replaceState(history.state,'',url);}
  private closeMenu=(e?:Event)=>{for(const menu of this.renderRoot.querySelectorAll<HTMLDetailsElement>('.more[open]'))if(!(e&&e.composedPath().includes(menu)))menu.open=false;};
  /** Schematic plan of the current HA areas, shown until a plan is saved. Only a new scan changes it: moving equipment keeps the level being edited. */
  private get defaultPlan(){if(!this.graph)return undefined;if(!this.fallback||this.fallback.source!==this.snapshot){const plan=defaultSpatialPlan(this.graph);this.fallback={source:this.snapshot,plan:plan&&trPlan(plan)};}return this.fallback.plan;}
  private async load(){
    if(!this.hass||this.busy)return;this.busy=true;this.failure=false;
    try{const response=await readProject(this.hass);this.installed=response.version;this.deployed=response.deployed!==false;this.response={...response,project:completeProject(response.project)};void this.linkDashboard();await this.scanInternal();}
    catch{this.failure=true;}finally{this.busy=false;}
  }
  /** Installing the integration only adds the Studio: the dashboard itself is added on its first opening. */
  private async linkDashboard(){
    if(!this.hass?.user?.is_admin||(this.dashboard&&this.dashboard!=='missing'))return;
    try{this.dashboard=await ensureDashboard(this.hass);}catch{this.dashboard='missing';}
  }
  private async scanInternal(){this.snapshot=await HARegistryReader.read(this.hass!,true);this.graph=MPDiscoveryEngine.discover(this.snapshot,this.response!.project);}
  private async scan(){if(!this.hass||!this.response||this.busy)return;this.busy=true;this.failure=false;try{await this.scanInternal();}catch{this.failure=true;}finally{this.busy=false;}}
  /** Every edit goes through here: the previous project is kept for `undo`, and the preview shows the new one at once. Sliders coalesce their successive values. */
  private mutate(project:ProjectConfig,coalesce?:string){
    if(!this.response)return;
    const now=Date.now();
    if(!(coalesce&&this.lastMutation?.key===coalesce&&now-this.lastMutation.at<1500))this.history=[...this.history.slice(-29),this.response.project];
    this.lastMutation=coalesce?{key:coalesce,at:now}:undefined;
    this.apply(project);
  }
  private apply(project:ProjectConfig){if(!this.response)return;const overridesChanged=project.overrides!==this.response.project.overrides;this.response={...this.response,project};this.saved=false;if(overridesChanged&&this.snapshot)this.graph=MPDiscoveryEngine.discover(this.snapshot,project);}
  private undo(){const previous=this.history.at(-1);if(!previous)return;this.history=this.history.slice(0,-1);this.lastMutation=undefined;this.apply(previous);}
  /** Applied at once to the preview: the plan and the Équipements list show the new room before saving. */
  private override(key:string,patch:Override){this.overrideMany([key],patch);}
  private overrideMany(keys:Iterable<string>,patch:Override){if(!this.response)return;const project=this.response.project;const overrides={...project.overrides};for(const key of keys)overrides[key]={...overrides[key],...patch};this.mutate({...project,overrides});}
  /** One way for every setting of the look; a value left undefined is taken out of the project. */
  private look=(change:Look,key='look')=>{
    if(!this.response)return;
    const appearance={...this.response.project.appearance,...change};
    for(const name of Object.keys(change) as (keyof Look)[])if(change[name]===undefined)delete appearance[name];
    this.mutate({...this.response.project,appearance},`appearance:${key}`);
  };
  private projectName(value:string){if(!this.response)return;this.mutate({...this.response.project,project:{...this.response.project.project,name:value}},'name');}
  private navEnabled(item:NavigationItem,enabled:boolean){if(!this.response)return;const current=this.response.project.navigation.items;const items=enabled?[...current,item]:current.filter(value=>value!==item);if(!items.length)return;this.mutate({...this.response.project,navigation:{...this.response.project.navigation,items}});}
  private moveNav(item:NavigationItem,direction:-1|1){if(!this.response)return;const items=[...this.response.project.navigation.items];const from=items.indexOf(item),to=from+direction;if(from<0||to<0||to>=items.length)return;[items[from],items[to]]=[items[to]!,items[from]!];this.mutate({...this.response.project,navigation:{...this.response.project.navigation,items}});}
  /** MP Nexus v2 or the first interface: v1 keeps no setting of its own, so a project that never chose stays as it was. */
  private setInterface(version:InterfaceVersion){if(!this.response||interfaceVersion(this.response.project)===version)return;const project={...this.response.project};if(version===2 || project.interface?.screens || project.interface?.voice)project.interface={...project.interface,version};else delete project.interface;this.mutate(project);}
  /** The line open on the page: a screen, a person or a device. */
  private opened = '';
  private show = (id: string) => { this.opened = id; this.requestUpdate(); };
  /** The plan as the house shows presence: read only, with the devices heard right now. */
  private previewPresence(project: ProjectConfig) {
    const plan = project.spatial ?? this.defaultPlan, states = this.hass?.states ?? {};
    return html`<div class="hp-level" inert>${plan?.enabled && plan.floors.length ? html`<mp-spatial-viewer bare sketch ?hologram=${project.appearance.planStyle === 'hologram'} .palette=${this.planColours(project.appearance)} .plan=${plan} .hass=${{ ...this.hass, states }} .presence=${project.presence ?? {}}></mp-spatial-viewer>`
        : html`<div class="hp-empty">${mpIcon('plan', 48)}${tr('Plan 3D (optionnel)')}</div>`}</div>`;
  }
  /** The level a proposal changes, from the same angle before and after. */
  private previewLevel(project:ProjectConfig){
    const level=this.desk.level(project);if(!level)return undefined;
    return html`<div class="hp-level">${level.plan?html`<mp-spatial-viewer bare sketch ?hologram=${project.appearance.planStyle==='hologram'} .palette=${this.planColours(project.appearance)} .plan=${level.plan} .hass=${this.hass} .focusRoom=${level.room}></mp-spatial-viewer>`:html`<div class="hp-empty">${mpIcon('plan',48)}${tr(this.desk.view==='after'?'{name} n’existera plus':'{name} n’existe pas encore',{name:level.name})}</div>`}</div>`;
  }
  private renderInterface(project: ProjectConfig) {
    return screensPage({ version: interfaceVersion(project), screens: project.interface?.screens ?? {}, screen: this.homeScreen, plan: project.spatial ?? this.defaultPlan, houseSize: project.presence?.size ?? 1, open: this.opened, show: this.show,
      change: this.changeInterface, choose: v => this.setInterface(v) });
  }
  /** Always from the project as it is now; a part left undefined goes. */
  private changeInterface = (part: Partial<InterfaceConfig>, key?: string) => {
    const project = this.response?.project;
    if (!project) return;
    const next = { version: interfaceVersion(project), ...project.interface, ...part };
    for (const name of ['screens', 'voice'] as const) if (next[name] === undefined) delete next[name];
    this.mutate({ ...project, interface: next }, key);
  };
  private showNavLabels(value:boolean){if(!this.response)return;this.mutate({...this.response.project,navigation:{...this.response.project.navigation,showLabels:value}});}
  /** Deploying keeps what is saved: unsaved edits are saved first, so users never see an older state than the Studio shows. */
  private async setDeployment(value:boolean){
    if(!this.hass||this.busy)return;
    if(value&&this.history.length){await this.save();if(!this.saved)return;}
    this.busy=true;this.failure=false;
    try{await setDeployed(this.hass,value);this.deployed=value;this.notice=value?tr('Le dashboard est déployé : tous les utilisateurs y ont accès.'):tr('Le dashboard est de nouveau masqué aux utilisateurs.');}
    catch{this.failure=true;}finally{this.busy=false;}
  }
  private states(){
    return html`<div class="states">${this.history.length?html`<span class="dirty" role="status">${tr('Modifications non enregistrées')}</span>`:nothing}
      ${this.deployed?nothing:html`<span class="dirty" role="status" title=${tr('Le dashboard est masqué aux utilisateurs tant qu’il n’est pas déployé.')}>${tr('Brouillon : dashboard masqué')}</span>`}</div>`;
  }
  private topActions(){
    const admin=!!this.hass?.user?.is_admin,run=(action:()=>void)=>()=>{this.closeMenu();action();};
    const link=this.dashboard==='missing'?html`<a class="word dashboard-link" href="/config/lovelace/dashboards">${tr('Créer le dashboard')}</a>`
      :this.dashboard?html`<a class="word dashboard-link" href=${`/${this.dashboard.urlPath}/home`}>${tr('Voir le dashboard')}</a>`:nothing;
    const deploy=this.deployed?nothing:html`<button class="deploy" ?disabled=${this.busy||!admin} @click=${run(()=>void this.setDeployment(true))}>${tr('Déployer')}</button>`,roomy=this.size==='desktop'&&this.clientWidth>=1240;
    return html`<div class="top-actions">${roomy?link:nothing}${this.size==='phone'?nothing:deploy}
      <button class="square" aria-label=${tr('Annuler la dernière modification')} title=${tr('Annuler la dernière modification')} ?disabled=${!this.history.length} @click=${this.undo}>↶</button>
      <details class="more" @keydown=${(e:KeyboardEvent)=>{if(e.key==='Escape'){this.closeMenu();(e.currentTarget as HTMLElement).querySelector('summary')!.focus();}}}><summary aria-label=${tr('Autres actions')} title=${tr('Autres actions')}>${mpIcon('dots',20)}</summary><div class="more-menu">
        ${roomy?nothing:link}
        <button @click=${run(()=>this.exportProject())}>${tr('Exporter')}</button>
        <label class="file"><input type="file" accept="application/json,.json" aria-label=${tr('Importer un projet')} @change=${(e:Event)=>{this.closeMenu();this.importProject(e);}}><span>${tr('Importer')}</span></label>
        ${this.deployed&&admin?html`<button ?disabled=${this.busy} @click=${run(()=>void this.setDeployment(false))}>${tr('Masquer le dashboard')}</button>`:nothing}
      </div></details>
      <button class="primary" ?disabled=${this.busy||!admin} @click=${this.save}>${tr('Enregistrer')}</button></div>${this.size==='phone'&&!this.deployed?html`<div class="states">${deploy}</div>`:nothing}`;
  }
  private async save(){
    if(!this.response||!this.hass||this.busy)return;this.busy=true;this.failure=false;this.saved=false;this.notice=undefined;
    const hass = this.hass;
    try{this.response=await saveProject(hass,this.response);
      this.saved=true;this.history=[];this.conflict=undefined;this.dropAdopted();await this.scanInternal();}
    catch(error){
      // Saved elsewhere since this page loaded: say what differs, let the user choose, never lose their edits silently.
      if((error as {code?:string}|undefined)?.code==='conflict'){try{const remote=await readProject(this.hass);this.conflict={remote,changes:projectChanges(this.response.project,remote.project)};}catch{this.failure=true;}}
      else this.failure=true;
    }
    finally{this.busy=false;}
  }
  /** What this screen kept for itself and the house now shares is forgotten here: a later change of the house reaches this screen again. */
  private dropAdopted(){
    if(!this.adopted||!this.response)return;
    this.adopted=false;const house=this.response.project.appearance,own=readScreenLook();
    writeScreenLook(Object.fromEntries(Object.entries(own).filter(([key,value])=>JSON.stringify(house[key as keyof Look])!==JSON.stringify(value))));
  }
  private takeRemote(){if(!this.conflict)return;this.response=this.conflict.remote;this.history=[];this.conflict=undefined;this.saved=false;this.notice=tr('La version enregistrée a été reprise : vos modifications locales ont été remplacées.');if(this.snapshot)this.graph=MPDiscoveryEngine.discover(this.snapshot,this.response.project);}
  private async keepMine(){if(!this.conflict||!this.response)return;this.response={...this.response,revision:this.conflict.remote.revision};this.conflict=undefined;await this.save();if(this.saved)this.notice=tr('Vos modifications ont été conservées et enregistrées.');}
  private persistSpatial=()=>{void this.save();};
  /** Leaving the page with edits not saved yet asks for confirmation rather than losing them silently. */
  private warnUnsaved=(e:BeforeUnloadEvent)=>{if(this.history.length||this.scenes?.pending){e.preventDefault();e.returnValue='';}};
  private exportProject(){const url=URL.createObjectURL(new Blob([JSON.stringify(this.response?.project,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='mp-glass-project.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  private importProject(e:Event){
    const input=e.target as HTMLInputElement;const file=input.files?.[0];input.value='';if(!file||!this.response)return;
    void file.text().then(text=>{
      if(!this.response)return;
      try{const project=migrateProject(JSON.parse(text));const changes=projectChanges(this.response.project,project);this.mutate(project);this.notice=changes.length?tr('Projet importé : {changes}. Vérifiez l’aperçu puis enregistrez.',{changes:this.describe(changes)}):tr('Projet importé : identique à la configuration actuelle.');}
      catch{this.notice=tr('Fichier de projet invalide : rien n’a été modifié.');}
    });
  }
  private describe(changes:ProjectChange[]){return changes.map(c=>c.field==='name'?tr('le nom de la maison'):c.field==='appearance'?tr('{n} réglage d’apparence|{n} réglages d’apparence',{n:c.count??0}):c.field==='navigation'?tr('la navigation'):c.field==='interface'?tr('Interface'):c.field==='presence'?tr('la présence'):c.field==='overrides'?tr('{n} équipement (pièce, nom ou visibilité)|{n} équipements (pièce, nom ou visibilité)',{n:c.count??0}):c.field==='spatial'?tr('le plan 3D'):tr('les rôles')).join(', ');}

  private head(title:string,description:string){return html`<div class="panel-head"><h2>${title}</h2><p>${description}</p></div>`;}
  private renderIdentity(project:NonNullable<typeof this.response>['project']){const a=project.appearance;return html`${this.head(tr('Identité'),tr('Le nom et la signature visuelle de cette installation'))}<div class="controls"><label class="wide">${tr('Nom de la maison')}<input maxlength="100" .value=${project.project.name} @input=${(e:Event)=>this.projectName((e.target as HTMLInputElement).value)}></label><label class="wide">${tr('Monogramme du logo')}<input maxlength="4" .value=${a.logoMark??projectLogoMark(project.project.name)} placeholder="SJ" @input=${(e:Event)=>this.look({logoMark:(e.target as HTMLInputElement).value.slice(0,4)},'logoMark')}><small>${tr('Quelques lettres s’affichent dans l’emblème du dashboard.')}</small></label><p class="hint wide">${tr('Ces informations sont propres au chantier. Elles restent intactes lors d’une nouvelle détection des équipements.')}</p></div>`;}
  /** This screen may keep a look of its own over that of the house: said where the look of the house is chosen, with both ways out. */
  private ownLook(){
    const own=readScreenLook();
    if(!Object.keys(own).length||this.adopted)return nothing;
    return html`<p class="notice update own-look">${tr('Cet écran garde ses propres réglages par-dessus ceux de la maison.')}
      <button @click=${()=>{this.look(own,'own');this.adopted=true;}}>${tr('Les prendre pour toute la maison')}</button>
      <button @click=${()=>{writeScreenLook({});this.requestUpdate();}}>${tr('Les retirer')}</button></p>`;
  }
  private async matchAccent(){
    const a=this.response?.project.appearance;if(!a)return;
    const known=WALLPAPERS.find(w=>w.id===(a.wallpaper??(a.backgroundUrl?undefined:DEFAULT_WALLPAPER)));
    if(known){this.look({accent:known.accent,glassTint:known.tint});return;}
    const accent=await accentOf(wallpaperSource(a,this.hass,false,()=>this.requestUpdate()));
    if(accent)this.look({accent});
  }
  private renderLook(project:ProjectConfig){
    const page={a:project.appearance,v2:interfaceVersion(project)===2,hass:this.hass,set:this.look};
    if(this.activeSection==='material')return html`${this.head(tr('Style et matière'),lookName(page.a,page.v2))}${this.ownLook()}${stylePage(page,()=>void this.matchAccent())}`;
    if(this.activeSection==='hologram')return html`${this.head(tr('Maison 3D'),tr('Le dessin de la maison, ses couleurs et ses calques'))}${this.ownLook()}${housePage(page)}`;
    if(this.activeSection==='layout')return html`${this.head(tr('Disposition'),tr('Grille, densité, dimensions et contrôles'))}${layoutPage(page)}`;
    if(this.activeSection==='content')return html`${this.head(tr('Contenu de l’accueil'),tr('Choisissez les textes et les sections visibles'))}${contentPage(page)}`;
    this.loadImported();
    return html`${this.head(tr('Arrière-plan'),tr('Image, cadrage et traitement photographique'))}${this.ownLook()}${photoPage({...page,night:page.v2&&this.nightPhoto,slot:night=>{this.nightPhoto=night;},imported:this.imported??[],busy:this.wallpaperBusy,note:this.wallpaperNote,
      pick:id=>this.pickWallpaper(id),upload:e=>void this.importWallpaper(e),remove:id=>void this.removeImported(id),path:value=>this.backgroundPath(value),ready:()=>this.requestUpdate()})}`;
  }
  private loadImported(){const hass=this.hass;if(!hass||this.imported)return;this.imported=[];listWallpapers(hass).then(({wallpapers})=>{this.imported=Array.isArray(wallpapers)?wallpapers:[];this.requestUpdate();}).catch(()=>{/* An older integration: the library alone. */});}
  private pickWallpaper(id:string|undefined){
    if(this.nightPhoto){this.look({nightWallpaper:id},'nightWallpaper');return;}
    this.look({wallpaper:id,backgroundUrl:undefined,backgroundPosition:WALLPAPERS.find(w=>w.id===id)?.position??'center'},'wallpaper');
  }
  private backgroundPath(value:string){if(!this.response)return;const appearance={...this.response.project.appearance};if(value){appearance.backgroundUrl=value;delete appearance.wallpaper;delete appearance.nightWallpaper;}else delete appearance.backgroundUrl;this.mutate({...this.response.project,appearance},'appearance:backgroundUrl');}
  private async importWallpaper(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0],hass=this.hass;input.value='';if(!file||!hass)return;this.wallpaperBusy=true;this.wallpaperNote=tr('Préparation de la photo…');this.requestUpdate();try{const id=await uploadWallpaper(hass,await prepareWallpaper(file));this.imported=[{id,size:0,modified:Date.now()/1000},...(this.imported??[])];this.pickWallpaper(id);this.wallpaperNote=undefined;}catch(error){const code=error instanceof Error?error.message:'';this.wallpaperNote=code==='too_many'?tr('{n} photos au plus : supprimez-en une avant d’en importer une autre.',{n:24}):code==='invalid_file'?tr('Ce fichier n’est pas une image lisible.'):tr('La photo n’a pas pu être importée.');}finally{this.wallpaperBusy=false;this.requestUpdate();}}
  private async removeImported(id:string){const hass=this.hass;if(!hass)return;try{await deleteWallpaper(hass,id);this.imported=(this.imported??[]).filter(w=>w.id!==id);this.wallpaperNote=tr('Photo supprimée.');}catch{this.wallpaperNote=tr('La photo n’a pas pu être supprimée.');}this.requestUpdate();}
  private renderNavigation(project:NonNullable<typeof this.response>['project']){const all:[NavigationItem,string][]=[['home',tr('Accueil')],['lights',tr('Lumières')],['rooms',tr('Pièces')]];const items=project.navigation.items;return html`${this.head(tr('Navigation'),tr('Affichez et ordonnez les destinations principales'))}<label class="switch"><span>${tr('Afficher les libellés')}</span><input type="checkbox" .checked=${project.navigation.showLabels} @change=${(e:Event)=>this.showNavLabels((e.target as HTMLInputElement).checked)}></label><div>${all.map(([item,label])=>{const enabled=items.includes(item),index=items.indexOf(item);return html`<div class="nav-row"><label class="switch"><span>${label}</span><input aria-label=${label} type="checkbox" .checked=${enabled} ?disabled=${enabled&&items.length===1} @change=${(e:Event)=>this.navEnabled(item,(e.target as HTMLInputElement).checked)}></label><span class="mini-actions"><button aria-label=${tr('Monter {name}',{name:label})} ?disabled=${!enabled||index===0} @click=${()=>this.moveNav(item,-1)}>↑</button><button aria-label=${tr('Descendre {name}',{name:label})} ?disabled=${!enabled||index===items.length-1} @click=${()=>this.moveNav(item,1)}>↓</button></span></div>`;})}</div><p class="hint">${tr('Les pages Accueil, Lumières et Pièces sont générées automatiquement. Chaque pièce détectée dispose aussi de sa propre page.')}</p>`;}
  /** Devices without a room, one by one or by selection: the same list serves the guided step and the expert section. */
  private renderReview(project:ProjectConfig,review:Device[]){
    if(!review.length)return html`<p class="hint">${tr('Tout est en place : chaque équipement reconnu a sa pièce.')}</p>`;
    const domains=[...new Set(review.map(d=>d.entityId.split('.')[0]!))].sort();
    const shown=review.filter(d=>(!this.domainFilter||d.entityId.startsWith(`${this.domainFilter}.`))&&`${d.name} ${d.entityId}`.toLocaleLowerCase().includes(this.reviewQuery.toLocaleLowerCase()));
    const picked=shown.filter(d=>this.selected.has(d.entityKey));
    const pick=(keys:string[],on:boolean)=>{const next=new Set(this.selected);for(const key of keys){if(on)next.add(key);else next.delete(key);}this.selected=next;};
    const bulk=(patch:Override)=>{this.overrideMany(picked.map(d=>d.entityKey),patch);this.selected=new Set();};
    const areas=this.graph?.areas??[];
    return html`<p class="hint">${tr('Choisissez la pièce de chaque équipement : il rejoint la page de cette pièce et, sur le plan 3D, la pièce reliée à la même pièce Home Assistant.')}</p>
      ${review.length>3?html`<div class="toolbar"><label>${tr('Rechercher')}<input type="search" .value=${this.reviewQuery} @input=${(e:Event)=>{this.reviewQuery=(e.target as HTMLInputElement).value;}}></label>${domains.length>1?html`<label>${tr('Type')}<select .value=${this.domainFilter} @change=${(e:Event)=>{this.domainFilter=(e.target as HTMLSelectElement).value;}}><option value="">${tr('Tous les types')}</option>${domains.map(domain=>html`<option value=${domain}>${domain}</option>`)}</select></label>`:nothing}</div>`:nothing}
      <div class="bulk" role="group" aria-label=${tr('Tout sélectionner')}><label class="switch"><span>${picked.length?tr('{n} sélectionné|{n} sélectionnés',{n:picked.length}):tr('Tout sélectionner')}</span><input type="checkbox" aria-label=${tr('Tout sélectionner')} .checked=${shown.length>0&&picked.length===shown.length} @change=${(e:Event)=>pick(shown.map(d=>d.entityKey),(e.target as HTMLInputElement).checked)}></label><label>${tr('Pièce pour la sélection')}<select aria-label=${tr('Pièce pour la sélection')} ?disabled=${!picked.length} .value=${''} @change=${(e:Event)=>{const areaId=(e.target as HTMLSelectElement).value;if(areaId)bulk({areaId});}}><option value="">${tr('Choisir une pièce…')}</option>${areas.map(area=>html`<option value=${area.area_id}>${area.name}</option>`)}</select></label><button ?disabled=${!picked.length} @click=${()=>bulk({hidden:true})}>${tr('Masquer la sélection')}</button></div>
      ${shown.map(d=>html`<div class="device"><label class="pick"><input type="checkbox" aria-label=${tr('Sélectionner {name}',{name:d.name})} .checked=${this.selected.has(d.entityKey)} @change=${(e:Event)=>pick([d.entityKey],(e.target as HTMLInputElement).checked)}><strong>${d.name}</strong></label><p>${d.entityId}</p><div class="row"><label>${tr('Pièce')}<select aria-label=${tr('Pièce')} .value=${project.overrides[d.entityKey]?.areaId??d.areaId??''} @change=${(e:Event)=>{const areaId=(e.target as HTMLSelectElement).value;if(areaId)this.override(d.entityKey,{areaId});}}><option value="">${tr('Aucune pièce')}</option>${areas.map(area=>html`<option value=${area.area_id}>${area.name}</option>`)}</select></label><label class="switch"><span>${tr('Masqué')}</span><input type="checkbox" .checked=${project.overrides[d.entityKey]?.hidden??d.hidden} @change=${(e:Event)=>this.override(d.entityKey,{hidden:(e.target as HTMLInputElement).checked})}></label></div><details><summary>${tr('Pourquoi cette carte ?')}</summary><ul class="why">${d.evidence.map(code=>html`<li>${explainEvidence(code)}</li>`)}${d.capabilities.map(c=>html`<li><strong>${capabilityLabel(c.capability)}</strong> · ${explainEvidence(c.evidence)}</li>`)}</ul><details><summary>${tr('Données techniques')}</summary><pre>${JSON.stringify({evidence:d.evidence,capabilities:d.capabilities},null,2)}</pre></details></details></div>`)}`;
  }
  private renderDevices(project:ProjectConfig,devices:Device[],review:Device[]){const inventory=devices.filter(d=>d.category==='generic'&&`${d.name} ${d.entityId}`.toLocaleLowerCase().includes(this.query.toLocaleLowerCase()));const page=Math.min(this.inventoryPage,Math.max(0,Math.ceil(inventory.length/25)-1));return html`${this.head(tr('Équipements'),tr('Détection, associations et visibilité'))}<div class="stats"><div class="surface"><strong>${devices.length}</strong><p>${tr('Entités')}</p></div><div class="surface"><strong>${devices.filter(d=>d.category==='light').length}</strong><p>${tr('Lumières')}</p></div><div class="surface"><strong>${review.length}</strong><p>${tr('Sans pièce')}</p></div></div><button @click=${this.scan}>${tr('Analyser l’installation')}</button>${this.busy?html`<p role="status" class="hint">${tr('Analyse en cours…')}</p>`:nothing}${this.renderReview(project,review)}${this.renderList(project,devices)}<details @toggle=${(e:Event)=>{this.inventoryOpen=(e.target as HTMLDetailsElement).open;}}><summary>${tr('Inventaire technique · {n}',{n:inventory.length})}</summary>${this.inventoryOpen?html`<label>${tr('Rechercher')}<input type="search" .value=${this.query} @input=${(e:Event)=>{this.query=(e.target as HTMLInputElement).value;this.inventoryPage=0;}}></label>${inventory.slice(page*25,page*25+25).map(d=>html`<div class="device"><strong>${d.name}</strong><p>${d.entityId}</p></div>`)}`:nothing}</details>`;}
  /** The plan has the page for itself: the editor lays out the house and its settings. */
  private renderPlan(project:ProjectConfig,notices:TemplateResult){return html`<mp-spatial-editor .palette=${this.planColours(project.appearance)} .plan=${project.spatial} .fallback=${this.defaultPlan} .hass=${this.hass} .areas=${this.graph?.areas??[]} .floors=${this.graph?.floors??[]} .devices=${this.graph?.devices??[]} @spatial-change=${(e:CustomEvent<SpatialPlan|undefined>)=>{if(!this.response)return;const project={...this.response.project};if(e.detail)project.spatial=e.detail;else delete project.spatial;this.mutate(project,'spatial');}} @override-change=${(e:CustomEvent<{entityKey:string;patch:Override}>)=>this.override(e.detail.entityKey,e.detail.patch)}><div slot="notices">${notices}</div></mp-spatial-editor>`;}
  private planColours(a:AppearanceConfig){const key=JSON.stringify([a.planColors,a.planGlow]);if(this.paletteFor?.key!==key)this.paletteFor={key,palette:planPalette(a.planColors,a.planGlow)};return this.paletteFor.palette;}
  private paletteFor?:{key:string;palette:PlanPalette};
  private renderSectionPanel(project:ProjectConfig,devices:Device[],review:Device[]):TemplateResult{switch(this.activeSection){case'overview':return this.renderOverview(project,devices,review);case'spatial':case'proposals':return html``;case'interface':return this.renderInterface(project);case'identity':return this.renderIdentity(project);case'material':case'background':case'hologram':case'layout':case'content':return this.renderLook(project);case'navigation':return this.renderNavigation(project);case'devices':return this.renderDevices(project,devices,review);case'presence':return this.renderPresence(project);case'guests':return this.guests.page();case'voice':return this.voice.page();case'scenes':return html`${this.renderScenes()}`;}}
  /** The house in one page: what is left to do, each with its word to get there, then what it holds. */
  private renderOverview(project:ProjectConfig,devices:Device[],review:Device[]){
    const states=this.hass?.states??{},plan=project.spatial,rooms=plan?.floors.flatMap(f=>f.rooms)??[],v2=interfaceVersion(project)===2;
    const unlinked=rooms.filter(r=>!r.areaId).length,bare=rooms.filter(r=>!r.furniture?.length).length,own=Object.keys(readScreenLook()).length&&!this.adopted;
    const todo:[string,string,()=>void][]=[
      ...(this.desk.waiting.length?[[tr('{n} proposition à regarder|{n} propositions à regarder',{n:this.desk.waiting.length}),tr('Voir'),()=>{const[first,...rest]=this.desk.waiting;this.go('proposals');if(first&&!rest.length)void this.desk.look(first);}] as [string,string,()=>void]]:[]),
      ...(v2?[]:[[tr('Le nouveau Nexus n’est pas activé'),tr('Activer'),()=>this.setInterface(2)] as [string,string,()=>void]]),
      ...(review.length?[[tr('{n} équipement à ranger|{n} équipements à ranger',{n:review.length}),tr('Ranger'),()=>this.go('devices')] as [string,string,()=>void]]:[]),
      ...(plan?[]:[[tr('Le plan 3D reste à dessiner'),tr('Commencer'),()=>this.go('spatial')] as [string,string,()=>void]]),
      ...(unlinked?[[tr('{n} pièce du plan à relier|{n} pièces du plan à relier',{n:unlinked}),tr('Relier'),()=>this.go('spatial')] as [string,string,()=>void]]:[]),
      ...(plan&&bare?[[tr('{n} pièce sans meubles|{n} pièces sans meubles',{n:bare}),tr('Meubler'),()=>this.go('spatial')] as [string,string,()=>void]]:[]),
      ...(own?[[tr('Cet écran a ses propres réglages'),tr('Voir'),()=>this.go('material')] as [string,string,()=>void]]:[]),
    ];
    const line=(label:string,value:string|number,section:StudioSection)=>html`<button class="line" @click=${()=>this.go(section)}><span>${label}</span><b>${value}</b></button>`;
    const levels=(plan??this.defaultPlan)?.floors.length??0;
    return html`${this.head(todo.length?tr('Tout est prêt, sauf {n} point|Tout est prêt, sauf {n} points',{n:todo.length}):tr('Tout est prêt'),project.project.name)}
      ${settingSearch({query:this.settingQuery,v2,search:query=>{this.settingQuery=query;},go:this.go})}
      ${this.settingQuery.trim()?nothing:html`${todo.length?html`<div class="lines todo">${todo.map(([label,word,act])=>html`<div class="line"><span>${label}</span><button @click=${act}>${word}</button></div>`)}</div>`:nothing}
      <h3>${tr('Ma maison')}</h3><div class="lines">${line(tr('Niveaux'),levels,'spatial')}${line(tr('Pièces'),this.graph?.areas.length??0,'spatial')}${line(tr('Équipements'),devices.filter(d=>d.category!=='generic'||d.planKind).length,'devices')}${line(tr('Personnes'),Object.keys(states).filter(id=>id.startsWith('person.')).length,'presence')}${line(tr('Appareils suivis'),trackedDevices(states).length,'presence')}${line(tr('Écrans réglés'),Object.keys(project.interface?.screens??{}).length,'interface')}${line(tr('Style'),lookName(project.appearance,v2),'material')}</div>
      <button class="word" ?disabled=${this.busy} @click=${this.scan}>${tr('Analyser l’installation')}</button>`}`;
  }
  /** Every device Nexus shows: its name, its room, and whether it is seen. */
  private renderList(project:ProjectConfig,devices:Device[]){
    const known=devices.filter(d=>d.category!=='generic'||d.planKind),query=this.listQuery.toLocaleLowerCase(),found=known.filter(d=>`${d.name} ${d.entityId}`.toLocaleLowerCase().includes(query)),pages=Math.max(1,Math.ceil(found.length/20)),page=Math.min(this.listPage,pages-1);
    const aside=project.appearance.hiddenEntities??[];
    const show=(d:Device,on:boolean)=>{this.override(d.entityKey,{hidden:!on});if(on&&aside.includes(d.entityId)){const rest=aside.filter(id=>id!==d.entityId);this.look({hiddenEntities:rest.length?rest:undefined},'hiddenEntities');}};
    return html`<h3>${tr('Tous les équipements')} · ${known.length}</h3>
      <label class="find-device">${tr('Rechercher un appareil')}<input type="search" .value=${this.listQuery} @input=${(e:Event)=>{this.listQuery=(e.target as HTMLInputElement).value;this.listPage=0;}}></label>
      <div class="all-devices">${found.slice(page*20,page*20+20).map(d=>html`<div class="device" data-device=${d.entityKey}><p>${d.entityId}</p><div class="row">
        <label>${tr('Nom affiché')}<input maxlength="100" .value=${d.name} @change=${(e:Event)=>{const name=(e.target as HTMLInputElement).value.trim();if(name&&name!==d.name)this.override(d.entityKey,{name});}}></label>
        <label>${tr('Pièce')}<select aria-label=${tr('Pièce de {name}',{name:d.name})} @change=${(e:Event)=>{const areaId=(e.target as HTMLSelectElement).value;if(areaId)this.override(d.entityKey,{areaId});}}><option value="" .selected=${!d.areaId}>${tr('Aucune pièce')}</option>${(this.graph?.areas??[]).map(area=>html`<option value=${area.area_id} .selected=${d.areaId===area.area_id}>${area.name}</option>`)}</select></label>
        <label class="switch"><span>${tr('Affiché')}</span><input type="checkbox" aria-label=${tr('Afficher {name}',{name:d.name})} .checked=${!d.hidden&&!aside.includes(d.entityId)} @change=${(e:Event)=>show(d,(e.target as HTMLInputElement).checked)}></label></div></div>`)}</div>
      ${pages>1?html`<div class="line"><button ?disabled=${!page} @click=${()=>{this.listPage=page-1;}}>${tr('Précédents')}</button><span>${page+1} / ${pages}</span><button ?disabled=${page===pages-1} @click=${()=>{this.listPage=page+1;}}>${tr('Suivants')}</button></div>`:nothing}`;
  }
  private renderPresence(project: ProjectConfig) {
    // Always from the project as it is now: two changes in a row must not undo each other.
    const change = (patch: Partial<ProjectConfig>, key?: string) => { if (this.response) this.mutate({ ...this.response.project, ...patch }, key); };
    return html`${this.head(tr('Personnes'), tr('Qui habite ici, et ce que le plan en montre'))}${presenceEditor({
      presence: project.presence ?? {}, states: this.hass?.states ?? {}, plan: project.spatial ?? this.defaultPlan, open: this.opened, show: this.show,
      change: (presence, key) => {
        if (Object.keys(presence).length) { change({ presence }, key); return; }
        if (!this.response) return;
        const next = { ...this.response.project }; delete next.presence; this.mutate(next, key);
      },
    })}`;
  }
  render(){
    const project=this.response?.project;const devices=this.graph?.devices.filter(d=>!d.disabled)??[];const shown=this.onShow().project,a=shown?.appearance;
    // Lights to check, and any equipment of the plan without a room: once placed, it shows on that room's page and in its room of the plan.
    const homeless=(d:MPHomeGraph['devices'][number])=>!d.areaId||!this.graph?.areas.some(area=>area.area_id===d.areaId);
    const review=devices.filter(d=>!d.hidden&&((d.category!=='generic'&&(d.confidence<.9||homeless(d)))||(!!d.planKind&&homeless(d))));
    applyAppearance(this,a);
    const v2=!!project&&interfaceVersion(project)===2,section=this.activeSection,wide=section==='devices',plan=section==='spatial'&&!!project;
    // The home page itself beside the settings; a sketch for the screens, whose styles are not all those of this one, and for the first interface.
    const sketch=!project||!a?undefined:section==='proposals'&&this.desk.open?this.previewLevel(shown!)??(v2?undefined:this.classicPreview(shown!,a)):section==='presence'?this.previewPresence(project):v2?undefined:this.classicPreview(project,a);
    const night=v2&&section==='background'&&this.nightPhoto,photo=a?`background-image:${cssImage(wallpaperSource(night?{...a,wallpaper:a.nightWallpaper??a.wallpaper}:a,this.hass,false,()=>this.requestUpdate()))};background-position:${a.backgroundPosition??'right'} center`:'';
    const notices=html`${this.installed&&this.installed!==__MP_GLASS_VERSION__?html`<p class="notice update" role="alert">${tr('MP Nexus {installed} est installé, mais cette page affiche encore la version {shown}. Rechargez-la pour utiliser la nouvelle interface.',{installed:this.installed,shown:__MP_GLASS_VERSION__})} <button @click=${()=>location.reload()}>${tr('Recharger la page')}</button></p>`:nothing}${this.dashboard==='missing'?html`<p class="notice">${tr('Le dashboard n’a pas pu être ajouté automatiquement : Paramètres → Tableaux de bord → Ajouter un tableau de bord → MP Nexus Dashboard.')}</p>`:this.dashboard?.created?html`<p class="notice">${tr('Dashboard « MP Nexus » créé : il apparaît dans la barre latérale de Home Assistant.')}</p>`:nothing}${this.failure?html`<p role="alert" class="error">${tr('Impossible de charger ou sauvegarder la configuration.')}</p><button @click=${this.load}>${tr('Recharger')}</button>`:nothing}${this.notice?html`<p class="notice" role="status">${this.notice}</p>`:nothing}${this.conflict?html`<p class="notice update" role="alert">${tr('Modifié ailleurs depuis l’ouverture de cette page : {changes}.',{changes:this.describe(this.conflict.changes)})} <button @click=${this.takeRemote}>${tr('Reprendre la version enregistrée')}</button><button class="primary" @click=${this.keepMine}>${tr('Conserver mes modifications')}</button></p>`:nothing}`;
    const rail=project?studioRail(section,{home:review.length,assistants:this.desk.waiting.length},this.go,this.size==='phone'):nothing,phone=this.size==='phone';
    return html`<div class="night" style=${photo}></div><main aria-busy=${this.busy}><div class="topbar"><h1>Studio</h1>${phone?nothing:rail}${project&&(this.history.length||!this.deployed)?this.states():nothing}${project?this.topActions():nothing}</div>
      ${project&&a&&!wide&&!plan?html`<section class=${`preview ${sketch?'sketch':''}`} aria-label=${tr('Aperçu en direct')}>${sketch&&!v2&&section!=='presence'?html`<div class="photo" style=${photo}></div>`:nothing}${sketch??html`<div class=${`nexus ${this.size!=='desktop'&&a.planStyle==='hologram'?'whole':''}`}></div>`}</section>`:nothing}
      ${plan?html`<section class="plan-page" aria-label=${tr('Plan 3D')}><div class="photo" style=${photo}></div>${this.renderPlan(project!,notices)}</section>`:html`<section class=${`form-panel ${wide?'wide':''}`}>${project?studioSubs(section,this.go):nothing}${notices}${project&&a?section==='proposals'?this.desk.page():this.renderSectionPanel(project,devices,review):this.busy?html`<p role="status">${tr('Chargement du Studio…')}</p>`:nothing}</section>`}
      ${phone?rail:nothing}${this.saved?html`<p role="status" class="save-note">${tr('Configuration enregistrée · le dashboard est à jour')}</p>`:nothing}</main>`;
  }
  private classicPreview(project:ProjectConfig,a:AppearanceConfig){
    return html`<div class="classic" style=${`--preview-columns:${Math.min(2,a.cardColumns??4)};--preview-gap:${a.cardGap??12}px;--preview-radius:${a.radius??22}px`}><small>${a.logoMark?.trim()||projectLogoMark(project.project.name)} · ${project.project.name}</small>
      ${a.showHero===false?nothing:html`<div class="preview-hero"><small>${trDefault(a.eyebrow,'Une maison plus simple à vivre')}</small><h2>${tr('Bonsoir')},<br>${tr('la maison est avec vous.')}</h2><p>${trDefault(a.subtitle,'Vos équipements sont prêts, pièce par pièce.')}</p></div>`}
      <div class="preview-grid"><div class="preview-card">${mpIcon('bulb',26)}<strong>${trDefault(a.sectionTitle,'Lumières')||tr('Lumières')}</strong><small>${tr('Prêtes à contrôler')}</small></div><div class="preview-card">${mpIcon('rooms',26)}<strong>${tr('Pièces')}</strong><small>${tr('Organisation automatique')}</small></div></div></div>`;
  }
}

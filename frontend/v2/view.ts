import { screenFeed } from '../ha/screen-feed';
import { HomeScreen, resolveLayout } from '../home-layout';
import { pickerStyles, screenPicker } from '../home-picker';
import type { PresenceConfig } from '../../shared/presence';
import { homeStyles, moveTVFocus } from './home-styles';
import type { HomeLayout, HouseVoice, ScreenProfiles } from '../../shared/models';
import { Commands } from './commands';
import { DashboardConnection } from '../ha/connection';
import { accessSummary, tally } from '../../shared/readings';
import { accessText, countText } from '../readings';
import { applyAppearance } from '../appearance';
import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import type { AppearanceConfig, HAState, NavigationConfig } from '../../shared/models';
import { accentOf, ACCENTS, activeWallpaper, AMBIANCES, ambianceOf, ARRIVALS, cleanLook, cssImage, DEFAULT_WALLPAPER, deleteWallpaper, importedSource, isImported, isNight, libraryWallpaper, listWallpapers, prepareWallpaper, readScreenLook, SCREEN_LOOK_KEY, uploadWallpaper, WALLPAPERS, wallpaperSource, writeScreenLook, type ImportedWallpaper, type ScreenLook } from '../wallpapers';
import { mpIcon, type MPIconName } from '../icons';
import { buildingPlan, planBuildings, withoutHidden, type SpatialFloor, type SpatialPlan, type SpatialRoom } from '../../shared/spatial';
import { canMedia, contactSensor, coverOpen, coverPosition, finite, groupCover, mediaIsTv, mediaOn, mediaTvInput, mediaPlaying, mediaVolume, nowPlaying, accentPalette, DEFAULT_PALETTE, PLAN_COLOR_KEYS, PLAN_PALETTES, planPalette, roomContacts, roomEntityIds, roomTour, roomFlow, roomTemperature, type PlanColor, type PlanMode, type PlanPalette } from '../../shared/spatial-state';
import { available } from '../../shared/capabilities';
import type { Hass } from '../ha/client';
import { claimHeader, kioskLeft, leaveKiosk, releaseHeader } from '../ha/header';
import '../spatial/viewer';
import { PLAN_LAYERS, roomIcon, type MPSpatialViewer, type PlanStage } from '../spatial/viewer';
import { domainOf, entityIcon, kindOf, RUN_SERVICES, since, stateDetail, stateLabel, TOGGLE_DOMAINS } from '../entities';
import '../controls';
import '../detail';
import { chooseLanguage, language, LANGUAGE_NAMES, LANGUAGES, LanguageController, locale, tr, trPlan, type Language } from '../i18n';
import type { MessageKey } from '../locales';
import { flag } from '../flags';
import { nexusStyles } from './styles';
import { nexusHarmony } from './harmony';
import './scene-editor';
import { listScenes, newSceneId, saveScene, sceneIcon, type SceneIcon, type SceneTarget } from './scenes';
import { answerHabit, enableHabits, forgetHabits, habitName, habitScene, habitSentence, habitWhen, loadHabits, saveHabitRoutine, type HabitsView } from './habits';
import { BAR_ITEMS, BAR_MAX, SHORTCUT_MAX, barItems, lampColor, lightLevel, minutesOn, moveTo, ordered, playingGroups, readDaily, sceneSuggestions, suggestionScene, toggleBar, toggleShortcut, writeDaily, type BarItem, type DailyPrefs, type PlayingGroup, type SceneSuggestion, type SuggestionKey } from './daily';
import { listenTone, ringSound, unlockSound } from './sound';
import { TabletVolume } from './tablet-volume';
import { voiceMedia, voiceTransfer } from './voice-media';
import { confirmation, isVoiceRoutineRequest, parseVoiceRoutine, voiceRoutineAutomation, type VoiceRoutine, type VoiceScope } from './voice-routine';
import { householdRequest } from './organization';
import { AlertAnnouncements } from './announcements';
import { HeatEstimate, isSaunaRoom, isSaunaThermostat, saunas, SAUNA_COLOR, type Sauna } from '../../shared/sauna';
import { withScreenArea } from './assist';
import { WakeGuard } from './wake-guard';
import { isAndroid, setAndroidWake } from './native-wake';
import { duskAt, readDay, replayRows, replayStates, type Day, type ReplayRows } from './replay';
import './day-strip';
import './sky';
import type { OrbMood } from './orb';
import './orb';
import './fan';
import type { FanItem } from './fan';
import { asBefore, centred, changes, DIAL_ARC, dimmed, foreseen, lampsOn, levelOf, sceneGlow, SphereGesture, suitedScene, wound, type Lamp, type Moment } from './sphere';
import { devicesOf, flipOrders, REACH_KINDS, type Order, type ReachKind, type Standing } from './reach';
import './compass';
import './hold';
import type { HoldPick, HoldRoom, MPNexusHold } from './hold';
import { Lessons } from './guide';
import { GestureThread, KNOT_RGB, knotName, knotTime, knotWords, type Knot } from './thread';
import { KINDS } from './compass';
import type { CompassDone, CompassLook, CompassMusic, MPNexusCompass } from './compass';
import { nextSteps, type NextStep } from './gestures';
import './daylight';
import './room-view';
import './star-clock';
import './carry';
import { carryWay, type CarryRoom, type CarryWay, type MPNexusCarry } from './carry';
import { fillRanges, followRange } from '../range-fill';
import type { HousePerson } from '../spatial/scene';
import './arc';
import type { MPNexusRoom, RoomPlace } from './room-view';
import './course';
import { alongArch, arch, onArch, skyBody, type Arch, type Body } from './course';
import './forecast';
import { deg, hourAt, readHours, type Hour } from './forecast';
import { sunOver, type Sun } from './sun';
import { skyAir, type Air } from './sky';
import type { PlanSun } from '../spatial/sunlight';
import { addFact, factsOf, lessonMarker, LESSON_TURNS, loadFacts, removeFact, setPersona as setPersonaWS, TOPICS, type FactsListing } from './facts';
import { cancelTimer, clockLabel, countdown, EMPTY as NO_TIMERS, snoozeRing, stopRing, TimerFeed, type Ring, type TimerItem, type TimerSnapshot } from './timers';
import { audioSession, canRecord, followsHouse, spokenVoice, mediaVoiceEngine, micWhileSpeaking, onlyWakeWord, claimVoice, canTranscribe, readVoicePrefs, Recorder, deviceVoices, engineVoices, speakOnDevice, speakWithHomeAssistant, speechEngines, transcribe, unlockAudio, writeVoicePrefs, VoicePlaybackError, VOICE_EVENT, type Speech, type VoicePrefs } from './voice';
import { addWakeWord, wakeGone, wakeLabels, learnWake, loadWakeModels, removeWakeWord, WakeListener, wakeModel, wakeWords, type WakeWord } from './wake';
import { createVoiceWord, recordSamples, SENTENCE_MS, speechSpan, WORD_MS, WORD_TIMES } from './wake-enroll';
import { askAssist, comfortSuggestions, diagnosticTarget, fold, nexusAgent, houseAlerts, houseSummary, wantsHouseSummary, roomOverview, roomOverviewRequest, inQuietHours, people, QUIET_FROM, QUIET_TO, readPrefs, unseen, writePrefs, type Alert, type AlertLevel, type NexusPrefs, type Person } from './assist';
import { HOUSE_DRAWN_KEY, houseDay, Visits, automationId, automationOf, backupName, energySummary, projectTemplate, cycleStep, readSaver, routineReady, SAVER_DELAYS, SAVER_LAYER_SECONDS, SAVER_PHOTO_SECONDS, SAVER_SPIN, slideTransition, timerLeft, writeSaver, type Routine, type SaverContent, type SaverPhotos, type SaverPrefs, type SaverSpin, type SaverTransition, type SaverWidget } from './plus';
import { readProject, saveProject } from '../ha/client';
import { parseProject, projectLogoMark } from '../../shared/project';
import { createGuest, defaultUntil, endGuest, guestPassword, guestStatus, invite, listGuests, localInput, myAccess, networkCheck, qrCode, removeGuest, type Guest, type GuestDraft, type Invitation } from './guests';
import { browse, clockTime, displayMediaImage, elapsed, isMusicAssistant, musicAction, musicAssistantFavoriteButton, musicBridgeSearch, musicFront, musicLibrary, musicQueue, musicStatus, nextRepeat, providerOf, queueSignature, readMediaFavorites, DIGITS, remoteKeyboard, sourceDevice, tvSources, remoteProfile, remoteRoutes, remoteSystem, resultGroups, safeFavoriteContentId, safeFavoriteImage, searchMedia, shiftVolumes, toggleMediaFavorite, trackpadAvailable, zoneOf, zonesOf, zoneVolume, type BrowseItem, type MusicBridgeStatus, type MusicHubItem, type MusicLibraryKind, type MusicResultKind, type NexusFavorite, type RemoteKey, type RemoteRoute, type Zone } from './media';
import { serviceBrand } from './brands';
import { connectedServices, engineSetup, engineStatus, entryVisible, formDefaults, MUSIC_SERVICES, MusicEngineSession, serviceLogo, type EngineStatus, type FlowEntry, type FlowStep, type MusicService, type ProviderInstance, type ProviderManifest } from './music-engine';

/** The last gestures of this device, whichever page of the dashboard they were made from. */
const thread = new GestureThread();
type ViewKind = 'home'|'lights'|'rooms'|'area'|'inventory'|'info'|'media'|'plus';
function voiceErrorMessage(error: unknown) {
  if (error instanceof VoicePlaybackError) {
    if (error.reason === 'nexus_voice_unavailable') return tr('Voix Nexus est introuvable ou ne correspond pas au moteur choisi.');
    if (error.reason === 'nexus_voice_invalid') return tr('Voix Nexus a renvoyé un son vide ou trop long.');
    if (error.reason === 'nexus_voice_failed') return tr('Voix Nexus ne parvient pas à générer le son. Consultez les journaux Home Assistant.');
    if (error.stage === 'generation') return tr('Home Assistant ne peut pas préparer la voix. Vérifiez le moteur vocal.');
    if (error.stage === 'download') return error.status ? tr('Le fichier vocal est inaccessible (HTTP {status}). Vérifiez les journaux Home Assistant.', { status: error.status }) : tr('Le fichier vocal est inaccessible sur cet écran. Vérifiez la connexion à Home Assistant.');
    if (error.stage === 'blocked') return tr('Android a bloqué la lecture de la voix. Touchez à nouveau « Écouter la voix ».');
  }
  return tr('Impossible de lire la voix sur cet écran. Vérifiez la sortie et le volume média.');
}
/** The four ways MP Nexus v2 lays itself out: phone, tablet held upright, tablet held sideways, computer. */
type Layout = 'phone'|'portrait'|'rail'|'desk';
type Tab = 'home'|'lights'|'rooms'|'media'|'plus'|'climate'|'covers'|'security';
/** Tabs that open a panel over the page instead of a page of their own. */
const PANEL_TABS: Partial<Record<Tab, SubPanel['type']>> = { climate: 'climate', covers: 'covers', security: 'access' };
const OPEN_ROOM_KEY = 'mp-nexus.open-room';
/** An alarm panel as Home Assistant names its states, in the interface language. */
const ALARM_STATES: Record<string, 'Désactivée'|'Activée · présent'|'Activée · absent'|'Activée · nuit'|'Activation en cours'|'Alarme déclenchée'> = { disarmed: 'Désactivée', armed_home: 'Activée · présent', armed_away: 'Activée · absent', armed_night: 'Activée · nuit', armed_vacation: 'Activée · absent', armed_custom_bypass: 'Activée · présent', arming: 'Activation en cours', pending: 'Activation en cours', triggered: 'Alarme déclenchée' };
const SUGGESTED: Record<SuggestionKey, 'Soirée'|'Cinéma'|'Nuit'|'Départ'> = { evening: 'Soirée', cinema: 'Cinéma', night: 'Nuit', leave: 'Départ' };
interface AreaSummary { id:string; name:string; icon?:string; picture?:string; deviceCount:number; lightCount:number }
interface ViewConfig {
  mp_screens?: ScreenProfiles;
  mp_presence?: PresenceConfig;
  /** How Nexus speaks on the screens without a voice of their own. */
  mp_voice?: HouseVoice;
  mp_hidden?: string[];
  mp_names?: Record<string, string>;
  title?: string;
  mp_project_name?: string;
  mp_spatial?: SpatialPlan;
  mp_spatial_origin?: 'project'|'areas'|'example';
  mp_appearance?: AppearanceConfig;
  mp_navigation?: NavigationConfig;
  mp_view_kind?: ViewKind;
  mp_view_path?: string;
  mp_view_title?: string;
  mp_areas?: AreaSummary[];
  mp_inventory?: { title:string; count:number };
  mp_info?: { version?: string; deviceCount: number; lightCount: number; areaCount: number };
  mp_entities?: string[];
  mp_media?: string[];
}
interface PlacedRoom { room: SpatialRoom; floor: SpatialFloor }
/** Always the same empty list: what is worked out from it is kept too. */
const NO_ROOMS: PlacedRoom[] = [];
/** The four faces of the Multimédia page. */
type MediaTab = 'play'|'foryou'|'rooms'|'remote';
/** A panel opened over the page: a thermostat (or the list of them), or the covers of the house or of one room. */
interface SubPanel { type: 'shortcuts'|'bar'|'climate'|'covers'|'routines'|'routine'|'energy'|'outdoor'|'access'|'history'|'backup'|'saver'|'users'|'guest'|'appearance'|'customize'|'educate'|'sauna'; id: string }
interface LogEntry { when: number; entity_id?: string; name?: string; message?: string; state?: string }
const EXPORT_KEY = 'mp-nexus.last-export';
const newGuest = (): GuestDraft => ({ name: '', kind: 'temporary', profile: 'read', local_only: true, until: defaultUntil() });
const newRoutine = (): Routine => ({ name: '', when: { kind: 'sunset', offsetMinutes: 0 }, then: { kind: 'covers-close', entities: [] } });
/** The browser's dictation, under the name each browser gives it. */
interface SpeechEvent { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Recognition { lang: string; interimResults: boolean; onresult: ((e: SpeechEvent) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void }
const speechRecognition = () => (window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition
  ?? (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;
/** The faces of people without a picture: one colour each, always in the same order. */
const AVATAR_TONES = ['linear-gradient(135deg,#65b5ff,#327ccd)', 'linear-gradient(135deg,#ff9fb6,#c14d7a)', 'linear-gradient(135deg,#ffe481,#ff9f40)', 'linear-gradient(135deg,#7be0c4,#2c7f8f)', 'linear-gradient(135deg,#b9a4ff,#5a3fb0)'];
interface Browsing { player: string; stack: BrowseItem[]; state: 'loading'|'ready'|'error' }

/** Kept in this browser, shared with the v1 view: the house of the domain the plan shows. */
const BUILDING_KEY = 'mp-glass.building';
function readBuilding(): string { try { return localStorage.getItem(BUILDING_KEY) ?? ''; } catch { return ''; } }
/** The layer chosen on the plan, kept from one page to the next while the dashboard stays open. */
let chosenLayer: PlanMode = 'lights';
/** Every page of the dashboard is told when the look changes; the house's once saved, over the one the dashboard loaded with. */
const LOOK_CHANGED = 'mp-nexus-look-changed';
/** Each page opens its plan on the layer that speaks of it; the others keep the layer last chosen. */
const PAGE_LAYERS: Partial<Record<ViewKind, PlanMode>> = { lights: 'lights', media: 'media' };
/** The face of the Multimédia page last chosen, kept while the dashboard stays open. */
let mediaTab: MediaTab = 'play';
/** The player last chosen, kept while the dashboard stays open, so a card of the home opens the Multimédia page on it. */
let mediaPlayer = '';
const MEDIA_TABS: Record<MediaTab, { label: 'Lecture'|'Parcourir'|'Groupes'|'Télécommande'; icon: MPIconName }> = {
  play: { label: 'Lecture', icon: 'play' }, foryou: { label: 'Parcourir', icon: 'grid' }, rooms: { label: 'Groupes', icon: 'speaker' }, remote: { label: 'Télécommande', icon: 'remote' },
};
/** The shelves of the household music, in the order people reach for them. */
/** The shelves whose covers stand on the front of Nexus Music, the largest first. */
const MUSIC_FRONT: MusicLibraryKind[] = ['albums', 'playlists', 'artists', 'radio'];
const MUSIC_SHELVES: { kind: MusicLibraryKind; label: 'Playlists'|'Albums'|'Artistes'|'Morceaux'|'Radios'|'Podcasts'; icon: MPIconName }[] = [
  { kind: 'playlists', label: 'Playlists', icon: 'playlist' }, { kind: 'albums', label: 'Albums', icon: 'disc' }, { kind: 'artists', label: 'Artistes', icon: 'user' },
  { kind: 'tracks', label: 'Morceaux', icon: 'music' }, { kind: 'radio', label: 'Radios', icon: 'radio' }, { kind: 'podcasts', label: 'Podcasts', icon: 'podcast' },
];
const RESULT_LABELS: Record<MusicResultKind | 'other', 'Playlists'|'Albums'|'Artistes'|'Morceaux'|'Radios'|'Podcasts'|'Autres résultats'> = { track: 'Morceaux', artist: 'Artistes', album: 'Albums', playlist: 'Playlists', radio: 'Radios', podcast: 'Podcasts', other: 'Autres résultats' };
/** The keys some remotes have beside the arrows, in the order a remote shows them. */
const REMOTE_SHORTCUTS: [RemoteKey, MPIconName, MessageKey][] = [
  ['input', 'tv', 'Source'], ['guide', 'clock', 'Guide TV'], ['info', 'info', 'Info'], ['apps', 'layers', 'Applis'], ['settings', 'tune', 'Réglages'],
  ['options', 'dots', 'Options'], ['search', 'search', 'Rechercher'], ['assistant', 'mic', 'Assistant vocal'], ['captions', 'text', 'Sous-titres'],
  ['control', 'sliders', 'Centre de contrôle'], ['ambilight', 'sun', 'Ambilight'], ['replay', 'repeat', 'Revoir'], ['rewind', 'previous', 'Reculer'],
  ['forward', 'next', 'Avancer'], ['exit', 'close', 'Quitter'],
];
const COLOR_NAMES: Record<'red'|'green'|'yellow'|'blue', MessageKey> = { red: 'Rouge', green: 'Vert', yellow: 'Jaune', blue: 'Bleu' };
const APP_NAMES: Record<'netflix'|'youtube'|'prime', string> = { netflix: 'Netflix', youtube: 'YouTube', prime: 'Prime Video' };
type RemoteSlot = RemoteKey | 'power';
/** Where each brand's own phone app puts its keys: above the pad, the large keys right under it, and whether it has channels. */
interface RemoteLayout { top: RemoteSlot[]; under: RemoteKey[]; channels: boolean; skip: 'ten'|'scan'; faces?: Partial<Record<RemoteKey, [MPIconName, MessageKey]>> }
const REMOTE_LAYOUTS: Record<string, RemoteLayout> = {
  apple_tv: { top: ['power', 'menu', 'control'], under: ['back', 'home'], channels: false, skip: 'ten', faces: { home: ['tv', 'Accueil'] } },
  androidtv_remote: { top: ['power', 'input', 'settings'], under: ['back', 'home', 'assistant'], channels: true, skip: 'scan', faces: { assistant: ['mic', 'Assistant'] } },
  androidtv: { top: ['power', 'input', 'settings'], under: ['back', 'home', 'menu'], channels: true, skip: 'scan' },
  samsungtv: { top: ['power', 'input', 'guide'], under: ['back', 'home', 'exit'], channels: true, skip: 'scan' },
  webostv: { top: ['power', 'menu', 'guide'], under: ['back', 'home', 'info'], channels: true, skip: 'scan', faces: { menu: ['tune', 'Réglages'] } },
  braviatv: { top: ['power', 'input', 'options'], under: ['back', 'home', 'guide'], channels: true, skip: 'scan' },
  panasonic_viera: { top: ['power', 'input', 'apps'], under: ['back', 'home', 'menu'], channels: true, skip: 'scan' },
  philips_js: { top: ['power', 'input', 'ambilight'], under: ['back', 'home', 'menu'], channels: true, skip: 'scan', faces: { menu: ['dots', 'Options'] } },
  roku: { top: ['power', 'back', 'home'], under: ['replay', 'menu'], channels: false, skip: 'scan', faces: { menu: ['star', 'Options'] } },
  kodi: { top: ['power', 'menu', 'info'], under: ['back', 'home'], channels: false, skip: 'ten' },
};
const DEFAULT_LAYOUT: RemoteLayout = { top: ['power', 'back', 'home', 'menu'], under: [], channels: true, skip: 'ten' };
const REMOTE_FACES: Partial<Record<RemoteKey, [MPIconName, MessageKey]>> = {
  back: ['back', 'Retour'], home: ['home', 'Accueil'], menu: ['dots', 'Menu'],
  ...Object.fromEntries(REMOTE_SHORTCUTS.map(([k, icon, label]) => [k, [icon, label]])),
};
/** A short buzz under the finger, where the phone can, so a key feels pressed. */
const tap = () => { try { navigator.vibrate?.(8); } catch { /* No vibration on this device. */ } };
interface Enrollment { step: 'name'|'word'|'sentence'|'saving'|'done'|'error'; name: string; words: Float32Array[]; sentences: Float32Array[]; recording: boolean; level: number; note?: string; id?: string; again?: string }
/** Read aloud while making a wake word: ordinary speech, so that Nexus learns what is not its name. */
const ENROLL_SENTENCES = ['Ce soir, je voudrais écouter un peu de musique dans le salon.', 'Pense à éteindre les lumières de la cuisine avant de partir.'] as const;
/** Requests in a row without touching the screen, after the wake word; then Nexus waits for its name again. */
/** The weather as Home Assistant names it, in the interface language. */
const WEATHER: Record<string, 'Ensoleillé'|'Nuit claire'|'Nuageux'|'Éclaircies'|'Pluie'|'Averses'|'Neige'|'Neige et pluie'|'Brouillard'|'Venteux'|'Orage'|'Grêle'> = {
  sunny: 'Ensoleillé', 'clear-night': 'Nuit claire', cloudy: 'Nuageux', partlycloudy: 'Éclaircies', rainy: 'Pluie', pouring: 'Averses', snowy: 'Neige', 'snowy-rainy': 'Neige et pluie',
  fog: 'Brouillard', windy: 'Venteux', 'windy-variant': 'Venteux', lightning: 'Orage', 'lightning-rainy': 'Orage', hail: 'Grêle',
};
const weatherName = (state: string) => { const key = WEATHER[state]; return key ? tr(key) : state; };
/** The weather drawn from the icons at hand: rain, snow, a clear night, else the sun. */
const weatherIcon = (state: string): MPIconName => ['rainy', 'pouring', 'lightning-rainy', 'hail'].includes(state) ? 'drop' : ['snowy', 'snowy-rainy'].includes(state) ? 'snow' : state === 'clear-night' ? 'moon' : state === 'windy' || state === 'windy-variant' ? 'fan' : 'sun';
/** What a word of the bar sets. */
const BAR_KINDS: Partial<Record<PlanMode, ReachKind>> = { lights: 'light', climate: 'heat', openings: 'cover', media: 'sound' };
const TABS: Record<Tab, { label: 'Accueil'|'Lumières'|'Pièces'|'Multimédia'|'Plus'|'Climat'|'Ouvrants'|'Sécurité'; icon: MPIconName }> = {
  climate: { label: 'Climat', icon: 'thermo' }, covers: { label: 'Ouvrants', icon: 'shutter' }, security: { label: 'Sécurité', icon: 'shield' },
  home: { label: 'Accueil', icon: 'home' }, lights: { label: 'Lumières', icon: 'bulb' }, rooms: { label: 'Pièces', icon: 'rooms' },
  media: { label: 'Multimédia', icon: 'music' }, plus: { label: 'Plus', icon: 'dots' },
};
/** Domains a touch switches; the others open their window. */
/** Shared by the pages: Home Assistant gives each its own element. */
const visits = new Visits();
/** Not a scene of the house: the lamps left on in an empty one. */
const LIGHTS_OUT = 'lights-out', COMPASS = 'compass';
const SWITCHED = ['light', 'cover', ...TOGGLE_DOMAINS];
const HOLD_MS = 520;
/** The translated plan of the areas or of the example, made once per plan and language: the 3D plan redraws only when it changes. */
const translated = new WeakMap<SpatialPlan, Map<string, SpatialPlan>>();

/** An engine by the name Home Assistant shows, not its entity id. */
function engineLabel(hass: Hass | undefined, e: { id: string; name: string }) {
  const friendly = hass?.states[e.id]?.attributes?.friendly_name;
  return typeof friendly === 'string' && friendly ? friendly : e.name;
}

export class MPNexusView extends LitElement {
  static properties = { previewLayout:{attribute:false}, cards:{attribute:false}, badges:{attribute:false}, hass:{attribute:false}, layout:{state:true}, room:{state:true}, full:{state:true}, layer:{state:true}, shownLayer:{state:true}, layers:{state:true}, detail:{state:true}, languageOpen:{state:true}, floorFilter:{state:true}, player:{state:true},  mediaTab:{state:true}, browsing:{state:true}, queue:{state:true}, mediaFavorites:{state:true}, mediaNotice:{state:true}, mediaSearch:{state:true}, mediaResults:{state:true}, mediaSearching:{state:true}, sub:{state:true}, scenesOpen:{state:true}, prefs:{state:true}, overlay:{state:true}, voiceState:{state:true}, voiceLevel:{state:true}, voiceHeard:{state:true}, voicePrefs:{state:true}, voiceEngines:{state:true}, voiceList:{state:true}, wakeList:{state:true}, wakeState:{state:true}, wakeOld:{state:true}, timerSnap:{state:true}, timerTick:{state:true}, enroll:{state:true}, query:{state:true}, answer:{state:true}, listening:{state:true}, draft:{state:true}, routineState:{state:true}, logbook:{state:true}, backupState:{state:true}, saver:{state:true}, saving:{state:true}, guests:{state:true}, guestDraft:{state:true}, invitation:{state:true}, guestNote:{state:true}, network:{state:true}, access:{state:true}, engine:{state:true}, musicSources:{state:true}, musicFlow:{state:true}, musicServicesOpen:{state:true}, remoteExtra:{state:true}, remoteMore:{state:true}, remoteSourceMenu:{state:true}, remoteText:{state:true} };
  static styles = [nexusStyles, nexusHarmony, pickerStyles, homeStyles];

  cards: HTMLElement[] = [];
  badges: HTMLElement[] = [];
  /** Shown by the Studio beside its settings, set before the page is plugged in: it draws the look of the house, listens to nothing and commands nothing. */
  preview = false;
  private incoming?: Hass;
  get hass(): Hass | undefined { return this.link.hass; }
  set hass(value: Hass | undefined) { this.incoming = value; }
  private get online() { return this.link.online; }
  private link = new DashboardConnection(this, () => this.incoming, () => {
    this.commands.reset();
    this.release();
    this.dim = undefined;
    this.dimShown = undefined;
    this.stopListening();
    this.endVoice();
    this.stopWake();
    this.voiceRelease?.();
    this.voiceRelease = undefined;
    this.overlay = '';
  });
  private commands = new Commands(this, this.link);
  private language = new LanguageController(this);
  private projectName = '';
  private spatial?: SpatialPlan;
  private spatialOrigin: ViewConfig['mp_spatial_origin'] = 'project';
  private appearance: AppearanceConfig = { preset: 'glass-blue' };
  /** The look saved for the whole house; an administrator's changes not yet saved; the screen's own look over both. */
  private houseLook: AppearanceConfig = { preset: 'glass-blue' };
  private houseDraft?: AppearanceConfig;
  private screenLook: ScreenLook = readScreenLook();
  private lookScope: 'screen'|'house' = 'screen';
  private lookSlot: 'day'|'night' = 'day';
  private imported?: ImportedWallpaper[];
  private importedMax = 24;
  private lookBusy = false;
  private lookNote?: { ok: boolean; text: string };
  private navigation: NavigationConfig = { items: ['home', 'lights', 'rooms'], showLabels: true };
  private kind: ViewKind = 'home';
  private homeScreen = new HomeScreen(this);
  private configuredProfiles: ScreenProfiles = {};
  private presence?: PresenceConfig;
  private studioHidden: string[] = [];
  private studioNames: Record<string, string> = {};
  private configured = false;
  private liveProfiles?: ReturnType<typeof screenFeed>;
  private unwatchProfiles?: () => void;
  private get profiles() { return this.liveProfiles?.screens ?? this.configuredProfiles; }
  private activeRoomButton?: HTMLElement;
  private initialRoom?: string;
  private homeContext = '';
  private folded = false;
  /** The Studio shows the home page as another screen has it. */
  previewLayout?: HomeLayout;
  private get homeLayout() { return this.preview && this.previewLayout || resolveLayout(this.homeScreen.choice, this.profiles); }
  private watchProfiles() {
    if (this.preview) return;
    const connection = this.isConnected && this.hass?.connection;
    const feed = connection ? screenFeed(connection) : undefined;
    if (feed === this.liveProfiles) return;
    this.unwatchProfiles?.();
    this.liveProfiles = feed;
    this.unwatchProfiles = feed?.watch(() => this.requestUpdate());
  }
  private tvNavigation = (event: KeyboardEvent) => {
    if (this.online && this.homeLayout.tv && this.kind === 'home' && !this.overlay && !this.saving && !this.detail && !this.scenesOpen) {
      moveTVFocus(this.renderRoot, event);
    }
  };
  private path = 'home';
  private viewTitle = '';
  private areas: AreaSummary[] = [];
  private inventory?: ViewConfig['mp_inventory'];
  private info?: ViewConfig['mp_info'];
  private entityIds: string[] = [];
  private mediaIds: string[] = [];
  private building = readBuilding();
  private layout: Layout = 'desk';
  /** The room opened from the plan: its card beside the plan, in a sheet on a phone. */
  private room = '';
  private full = false;
  private layer: PlanMode = chosenLayer;
  /** What the plan shows: the layer asked for when the floors shown offer it, else its lights. */
  private shownLayer: PlanMode = 'lights';
  private layers: PlanMode[] = ['lights'];
  private detail = '';
  private languageOpen = false;
  private floorFilter = '';
  private player = mediaPlayer;
  private mediaTab: MediaTab = mediaTab;
  private browsing?: Browsing;
  private queue?: { player: string; next: { title: string; artist: string; image: string } };
  private queueKey = '';
  private queueRequest = 0;
  private queueFetchedAt = 0;
  private queueLoading = false;
  private browseRequest = 0;
  private mediaFavorites: NexusFavorite[] = [];
  private mediaFavoritesKey = '';
  private mediaNotice = '';
  private mediaSearch = '';
  private mediaResults?: BrowseItem[];
  private mediaSearching = false;
  private mediaSearchRequest = 0;
  private musicBridge?: MusicBridgeStatus | 'loading';
  private musicBridgeConnection?: object;
  private musicKind: MusicLibraryKind = 'albums';
  /** The shelf of the music opened on Parcourir; none shows its front page. */
  private musicShelf?: MusicLibraryKind;
  /** Rooms on their way into a group (true) or out of it (false), until Home Assistant reports it. */
  private groupBusy = new Map<string, boolean>();
  private musicItems?: MusicHubItem[];
  private musicLoading = false;
  /** The first covers of each shelf on the front of Nexus Music, and the connection they were read on. */
  private musicFronts: Partial<Record<MusicLibraryKind, MusicHubItem[]>> = {};
  private musicFrontState: '' | 'loading' | 'ready' = '';
  private musicFrontConnection?: object;
  private musicLibraryRequest = 0;
  private musicQueueData?: { player: string; queue_id?: string; current_index?: number; items: MusicHubItem[] };
  private musicQueueAt = 0;
  /** The player Nexus Music was opened on; empty while it is closed. */
  private musicFor = '';
  /** Pictures of the room that arrived since the page opened. */
  private artwork = 0;
  /** The household music engine, as an administrator sees it; members never ask. */
  private engine?: EngineStatus | 'loading' | 'error';
  private engineConnection?: object;
  private engineTimer?: number;
  private engineSession?: { entry: string; session: MusicEngineSession };
  private musicSources?: { providers: ProviderInstance[]; manifests: ProviderManifest[] } | 'loading' | 'error';
  /** The service being connected, and the step of its sign-in the person is at. */
  private musicFlow?: { service: MusicService; step?: FlowStep; values: Record<string, unknown>; busy: boolean; error?: string; reconnect?: string };
  private flowTimer?: number;
  private musicServicesOpen = false;
  private remotePointer?: { id: number; player: string; x: number; y: number; moved: boolean };
  /** The drawer open under the remote: the numbers, or the keyboard that types on the television. */
  private remoteExtra?: 'digits'|'keyboard';
  private remoteMore = false;
  /** The list of inputs, open under the name of the remote. */
  private remoteSourceMenu = false;
  /** The input of the television just chosen on the remote, until the television itself reports it. */
  private remoteSourcePick: Record<string, string> = {};
  private remoteText = '';
  /** The keyboard opens by itself while the television waits for text, unless it was closed during that wait. */
  private remoteFocusClosed = false;
  private remoteFocusShown = false;
  private imageObserver?: IntersectionObserver;
  private protectedImages = new Map<string, string>();
  private protectedImageRequests = new Map<string, Promise<string | undefined>>();
  private sub?: SubPanel;
  private scenesOpen = false;
  private prefs: NexusPrefs = readPrefs();
  private overlay: ''|'search'|'alerts'|'invite'|'voice'|'enroll'|'timers'|'ring' = '';
  private timerSnap: TimerSnapshot = NO_TIMERS; private timerTick = 0;
  private timerFeed?: TimerFeed; private timerFeedFor?: object; private timerTicker?: number;
  private ringing?: { key: string; sound: ReturnType<typeof ringSound> };
  private ringBlocked = false;
  private ringTestNote = '';
  private voiceSoundError = '';
  private previewSequence = 0;
  /** The voice of Nexus: what it is doing, how loud it hears, what it heard, and how it speaks on this screen. */
  private voiceState: 'idle'|'listening'|'thinking'|'speaking' = 'idle';
  private voiceLevel = 0;
  private voiceHeard = '';
  private voicePrefs: VoicePrefs = readVoicePrefs();
  private houseVoice?: HouseVoice;
  private get spoken() { return spokenVoice(this.voicePrefs, this.houseVoice); }
  private voiceEngines?: { id: string; name: string }[];
  /** The wake word: the words this home can use, and whether this screen is listening for its own. */
  private wakeList?: WakeWord[];
  private wakeState: 'off'|'loading'|'touch'|'armed'|'error'|'gone' = 'off';
  /** A voice word recorded before 0.38.1, without its far versions: it hears poorly from across the room. */
  private wakeOld = false;
  private wakePeak = 0; private wakePeakAt = 0;
  private wakeListener?: WakeListener;
  private waking = false; private voiceRelease?: () => void;
  private wakeGuard = new WakeGuard();
  private wakeAttempt = false;
  private wakeCooldownTimer?: number;
  private nativeWakeBusy = false;
  private nativeWakeNote = '';
  private wakeFor?: string;
  /** A conversation started by the wake word goes on without touching the screen, and closes by itself in silence. */
  private handsFree = false;
  private tabletVolume = new TabletVolume(() => this.online ? this.hass : undefined);
  private announcements = new AlertAnnouncements();
  private announceMode: 'off'|'alarm'|'all' = (() => { try { const s = localStorage.getItem('mp-nexus.announcements'); return s === 'alarm' || s === 'all' ? s : 'off'; } catch { return 'off'; } })();
  private announcementSpeech?: Speech;
  private tabletServices?: string[];
  private tabletServicesAt = 0;
  /** The lesson Nexus is giving, when the voice panel is one; lessons run longer than a command. */
  private lesson = '';
  private facts?: FactsListing; private factsAsked = false; private voiceList?: { key: string; voices: { id: string; name: string }[] }; private factText = ''; private factNote = '';
  private handsFreeTurns = 0;
  /** A voice word learns on this screen: ordinary sounds, and what woke Nexus (kept until the request tells which it was). */
  private wakeLesson?: { word: string; heard: Float32Array };
  /** Making a wake word from the voice: the steps and what was recorded. */
  private enroll?: Enrollment;
  private enrollStop: { stop?: () => void } = {};
  private recorder?: Recorder;
  private speech?: Speech;
  private transcription?: boolean;
  /** Each turn of the voice gets a number: an answer that comes back after the voice was closed or restarted is dropped. */
  private voiceTurn = 0;
  private query = '';
  private answer?: { text: string; touched?: string[] };
  /** The conversation going on with the assistant, so « et dans la cuisine ? » follows the last request. */
  private conversationId?: string;
  private pendingVoiceRoutine?: { routine: VoiceRoutine; expires: number };
  private listening = false;
  private draft: Routine = newRoutine();
  private routineState: ''|'saving'|'saved'|'error' = '';
  private routineRoom = '';
  private routineWhenRoom = '';
  private logbook?: LogEntry[] | 'error';
  private logbookAsked = false;
  private replay?: { from: number; until: number; at: number; rows: ReplayRows; day: Day } | 'loading' | 'error' | 'too-many';
  private replayRequest = 0;
  /** What Nexus noticed by itself, for an administrator; absent when Home Assistant does not say. */
  private habits?: HabitsView;
  private habitsAsked = 0;
  private habitBusy = false;
  private habitNote = '';
  private habitNoteTimer = 0;
  private habitsErase = false;
  private ignoredSuggestions: string[] = (() => { try { const value: unknown = JSON.parse(localStorage.getItem('mp-nexus.suggestions.dismissed') ?? '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(-100) : []; } catch { return []; } })();
  private backupState?: { ok: boolean; text: string };
  private lastExport = (() => { try { return Number(localStorage.getItem(EXPORT_KEY)) || 0; } catch { return 0; } })();
  private saver: SaverPrefs = readSaver();
  private saving = false;
  private guests?: Guest[] | 'error';
  private guestsAsked = false;
  private guestDraft: GuestDraft = newGuest();
  private guestNote?: { ok: boolean; text: string };
  /** The invitation or the password just made, shown once: nothing keeps it after the window closes. */
  private invitation?: { guest: string; invitation?: Invitation; qr?: string; password?: { username: string; password: string }; copied?: boolean };
  private network: 'trusted'|'proxy'|'unknown' = 'unknown';
  private access?: { guest: boolean; profile?: Guest['profile']; until?: number | null };
  private accessAsked = false;
  private saverSince = 0;
  /** The layers the plan of the screensaver offers, kept apart from those of the page. */
  private saverLayers: PlanMode[] = [];
  /** Ticks while the screensaver shows, to bring in the next photo or the next layer on time. */
  private saverTimer?: number;
  private saverStep = '';
  private lastActivity = Date.now();
  private header?: Element;
  private clock?: number;
  private hold?: number;
  private held = false;
  /** What this screen keeps for everyday use: shortcuts, the tabs of its bar, the order of its tiles. */
  private daily: DailyPrefs = readDaily();
  /** Tiles are being put in order: a touch drags them instead of commanding. */
  private arranging = false;
  private drag?: { key: string; id: string };
  /** A light being dimmed by sliding its tile, then the level asked for until Home Assistant answers. */
  private dim?: { id: string; x: number; y: number; width: number; start: number; level: number; moved: boolean };
  private dimShown?: { id: string; level: number; until: number };
  private sceneNote = '';
  private sceneBusy = false;
  private camTick = 0;
  private camTimer?: number;
  private resize = new ResizeObserver(() => this.measure());

  setConfig(config: ViewConfig) {
    const changingPage = !this.configured || this.path !== (config?.mp_view_path ?? 'home');
    this.configured = true;
    this.studioHidden = config?.mp_hidden ?? [];
    this.studioNames = config?.mp_names ?? {};
    this.hiddenKey = '__refresh__';
    this.configuredProfiles = config?.mp_screens ?? {};
    this.presence = config?.mp_presence;
    this.houseVoice = config?.mp_voice;
    this.projectName = config?.mp_project_name ?? config?.title ?? '';
    this.spatial = config?.mp_spatial;
    this.spatialOrigin = config?.mp_spatial_origin ?? 'project';
    const incoming = config?.mp_appearance ?? { preset: 'glass-blue' };
    if (this.houseDraft) {
      // Preserve only unsaved edits over changes just received from Studio.
      const draft = this.houseDraft, before = this.houseLook;
      const keys = new Set([...Object.keys(before), ...Object.keys(draft)] as (keyof AppearanceConfig)[]);
      this.houseDraft = { ...incoming, ...Object.fromEntries([...keys]
        .filter(key => JSON.stringify(before[key]) !== JSON.stringify(draft[key])).map(key => [key, draft[key]])) };
    }
    this.houseLook = incoming;
    this.navigation = config?.mp_navigation ?? { items: ['home', 'lights', 'rooms'], showLabels: true };
    this.kind = config?.mp_view_kind ?? 'home';
    if ((config?.mp_view_path ?? 'home') !== this.path) this.sub = undefined;
    this.path = config?.mp_view_path ?? 'home';
    this.viewTitle = config?.mp_view_title ?? '';
    this.areas = config?.mp_areas ?? [];
    this.inventory = config?.mp_inventory;
    this.info = config?.mp_info;
    this.entityIds = config?.mp_entities ?? [];
    this.mediaIds = config?.mp_media ?? [];
    if (changingPage) {
      this.layer = this.kind === 'home' && this.homeLayout.style === 'activite' ? 'media' : PAGE_LAYERS[this.kind] ?? chosenLayer;
      this.takeAskedRoom();
    }
    this.applyLook();
    if (this.detail && this.setAside.has(this.detail)) this.detail = '';
    if (this.room && !this.find(this.room)) { this.room = ''; this.homeContext = ''; this.initialRoom = undefined; }
    if (!this.plan) this.full = false;
  }
  /** A look kept for this screen, told at once to the other pages of the dashboard that Home Assistant keeps alive. */
  private writeLook(look: ScreenLook) {
    writeScreenLook(look);
    dispatchEvent(new CustomEvent(LOOK_CHANGED, { detail: this }));
  }
  /** Another page changed the look (or another tab, through storage): this one shows it too, without a reload. */
  private lookChanged = (event: Event) => {
    if (event instanceof CustomEvent && event.detail === this) return;
    if (event instanceof StorageEvent && event.key !== null && event.key !== SCREEN_LOOK_KEY) return;
    this.screenLook = readScreenLook();
    if (event instanceof CustomEvent && event.detail?.house && event.detail.connection === this.hass?.connection) {
      this.houseLook = event.detail.house;
    }
    this.applyLook();
  };
  /** The look shown: the house's (or its draft while an administrator edits it), then what this screen sets for itself. */
  private applyLook() {
    this.appearance = { ...(this.houseDraft ?? this.houseLook), ...(this.preview ? {} : this.screenLook) };
    applyAppearance(this, this.appearance);
    const a = this.appearance;
    this.toggleAttribute('hologram', a.planStyle === 'hologram');
    this.setAttribute('density', a.density ?? 'comfortable');
    this.setAttribute('card-style', a.cardStyle ?? 'standard');
    this.setAttribute('icon-style', a.iconStyle ?? 'tile');
    this.style.setProperty('--studio-gap', `${a.cardGap === 12 ? 10 : a.cardGap ?? 10}px`);
    this.toggleAttribute('custom-columns', !!a.cardColumns && a.cardColumns !== 4);
    this.style.setProperty('--studio-columns', String(a.cardColumns ?? 4));
    const vars: Record<string, string> = { 'max-width': `${Math.max(1200, a.maxWidth ?? 1560)}px`, 'bg-blur': `${a.backgroundBlur ?? 0}px`, 'bg-saturation': String(a.backgroundSaturation ?? 1) };
    for (const [name, value] of Object.entries(vars)) this.style.setProperty(`--mp-${name}`, value);
    this.requestUpdate();
  }

  /** The room another page asked to open here, taken once. */
  private takeAskedRoom() {
    if (this.kind !== 'rooms') return;
    try { const asked = sessionStorage.getItem(OPEN_ROOM_KEY); if (asked) { sessionStorage.removeItem(OPEN_ROOM_KEY); this.room = asked; } } catch { /* The page of rooms opens on its list. */ }
  }
  connectedCallback() {
    super.connectedCallback();
    if (this.preview) {
      this.resize.observe(this);
      this.clock = window.setInterval(() => this.requestUpdate(), 15_000);
      this.measure();
      return;
    }
    if (document.visibilityState === 'visible') visits.come(this);
    this.takeAskedRoom();
    this.header = claimHeader(this);
    // Home Assistant keeps each view and plugs it back in: the voice may have been changed in another one meanwhile.
    this.voicePrefs = readVoicePrefs();
    addEventListener(VOICE_EVENT, this.voicePrefsChanged);
    addEventListener('storage', this.voicePrefsStored);
    this.toggleAttribute('comfort', this.prefs.comfort);
    this.addEventListener('hass-more-info', this.interceptMoreInfo);
    addEventListener('resize', this.measure);
    window.visualViewport?.addEventListener('resize', this.measure);
    window.visualViewport?.addEventListener('scroll', this.measure);
    addEventListener('keydown', this.escape);
    addEventListener('pointerdown', this.outside);
    addEventListener(LOOK_CHANGED, this.lookChanged);
    addEventListener('keydown', this.tvNavigation);
    addEventListener('storage', this.lookChanged);
    // A page Home Assistant kept aside comes back with the look chosen meanwhile on another page.
    this.lookChanged(new Event(LOOK_CHANGED));
    this.resize.observe(this);
    this.clock = window.setInterval(() => { this.checkIdle(); this.requestUpdate(); }, 15_000);
    for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, this.activity, { passive: true });
    document.addEventListener('visibilitychange', this.wakeVisibility);
    this.measure();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.headWatch.disconnect(); this.headSeen = undefined; this.renderRoot.removeEventListener('input', followRange);
    this.sphere.drop(); this.endDial(); clearTimeout(this.replyTimer); this.reply = undefined; this.peeked = ''; this.stageMenu = '';
    visits.leave(this);
    this.endForecast(); this.threadOpen = false; clearTimeout(this.withoutTimer); this.poured = undefined;
    this.announcementSpeech?.stop(); this.announcementSpeech = undefined; this.announcements.reset();
    void this.tabletVolume.set(false);
    this.endVoice();
    removeEventListener(VOICE_EVENT, this.voicePrefsChanged);
    removeEventListener('storage', this.voicePrefsStored);
    this.voiceRelease?.(); this.voiceRelease = undefined;
    this.stopWake();
    this.stopTimers();
    document.removeEventListener('visibilitychange', this.wakeVisibility);
    if (this.header) releaseHeader(this.header, this);
    this.header = undefined;
    this.removeEventListener('hass-more-info', this.interceptMoreInfo);
    removeEventListener('resize', this.measure);
    window.visualViewport?.removeEventListener('resize', this.measure);
    window.visualViewport?.removeEventListener('scroll', this.measure);
    removeEventListener('keydown', this.escape);
    removeEventListener('pointerdown', this.outside);
    removeEventListener(LOOK_CHANGED, this.lookChanged);
    this.unwatchProfiles?.();
    this.unwatchProfiles = undefined;
    this.liveProfiles = undefined;
    removeEventListener('keydown', this.tvNavigation);
    removeEventListener('storage', this.lookChanged);
    clearTimeout(this.engineTimer); clearTimeout(this.flowTimer);
    clearTimeout(this.wakeCooldownTimer); this.wakeCooldownTimer = undefined;
    this.engineSession?.session.close(); this.engineSession = undefined;
    for (const type of ['pointerdown', 'keydown', 'wheel']) removeEventListener(type, this.activity);
    this.resize.disconnect();
    this.imageObserver?.disconnect();
    this.imageObserver = undefined;
    for (const url of this.protectedImages.values()) URL.revokeObjectURL(url);
    this.protectedImages.clear();
    clearInterval(this.clock);
    clearInterval(this.saverTimer); this.saverTimer = undefined;
    this.remotePointer = undefined;
    this.browseRequest++;
    this.queueRequest++;
    this.queueLoading = false;
  }
  protected updated(changed: PropertyValues) {
    if (this.preview) {
      const head = this.renderRoot.querySelector('.shead') ?? undefined;
      if (head !== this.headSeen) { this.headWatch.disconnect(); this.headSeen = head; if (head) this.headWatch.observe(head); }
      if (head) this.measureHead();
      fillRanges(this.renderRoot); this.observeProtectedImages();
      return;
    }
    if (changed.has('hass')) this.watchScenes(changed.get('hass') as Hass | undefined);
    if (!this.online) return;
    const button = this.renderRoot.querySelector<HTMLElement>('.room-strip [aria-pressed=true]') ?? undefined;
    if (button && button !== this.activeRoomButton) {
      const strip = button.parentElement!;
      strip.scrollLeft += button.getBoundingClientRect().left - strip.getBoundingClientRect().left + (button.clientWidth - strip.clientWidth) / 2;
    }
    this.activeRoomButton = button;
    this.checkAnnouncements();
    void this.tabletVolume.set(this.overlay === 'voice' && this.voiceState === 'listening', this.voicePrefs.tabletVolume);
    // Every path back to the idle orb gets a deadline, including interrupted or empty conversations.
    if (this.overlay === 'voice' && this.voiceState === 'idle') {
      if (this.voiceCloseTimer === undefined) this.scheduleVoiceClose();
    } else if (this.voiceCloseTimer !== undefined) {
      clearTimeout(this.voiceCloseTimer); this.voiceCloseTimer = undefined;
    }
    if (this.voiceRelease && this.overlay !== 'voice') { this.voiceRelease(); this.voiceRelease = undefined; }
    queueMicrotask(() => this.keepWake());
    queueMicrotask(() => this.keepTimers());
    this.observeProtectedImages();
    const head = this.renderRoot.querySelector('.shead') ?? undefined;
    if (head !== this.headSeen) { this.headWatch.disconnect(); this.headSeen = head; if (head) this.headWatch.observe(head); }
    if (head) this.measureHead();
    fillRanges(this.renderRoot); this.renderRoot.addEventListener('input', followRange);
    if (this.saving) this.checkIdle();
    if (this.saving && !this.saverTimer) this.saverTimer = window.setInterval(this.saverTick, 1000);
    else if (!this.saving && this.saverTimer) { clearInterval(this.saverTimer); this.saverTimer = undefined; }
    if ((this.saving && this.saver.content === 'photos') || this.sub?.type === 'saver') this.loadImported();
    if (this.sub?.type === 'history' || this.sub?.type === 'access') this.loadLogbook(); else if (this.logbookAsked) { this.logbookAsked = false; this.logbook = undefined; }
    if (this.sub?.type === 'users' || this.sub?.type === 'guest') this.loadGuests(); else if (this.guestsAsked) { this.guestsAsked = false; this.guests = undefined; }
    if (this.hass && !this.accessAsked && !this.hass.user?.is_admin) { this.accessAsked = true; myAccess(this.hass).then(a => { this.access = a; }).catch(() => undefined); }
    if (this.kind !== 'media' && !this.musicFor) return;
    this.loadEngine();
    const id = this.currentPlayer;
    if (!id) return;
    const favoriteKey = this.mediaFavoriteStorageKey();
    if (favoriteKey !== this.mediaFavoritesKey) { this.mediaFavoritesKey = favoriteKey; this.mediaFavorites = readMediaFavorites(favoriteKey); }
    this.loadMusicBridge();
    if (this.mediaTab === 'play' || this.musicFor) { this.loadQueue(id); this.loadMusicQueue(id); }
    if (this.mediaTab === 'foryou' && this.browsing?.player !== id && canMedia(this.state(id), 'browse_media')) void this.browseInto(id);
  }

  /** The app fills the visible HA WebView, including after iPhone rotation or a native inset change. */
  private measure = () => {
    if (this.preview) { this.fit(this.clientWidth, this.parentElement?.clientHeight || innerHeight); return; }
    const viewport = window.visualViewport;
    const top = Math.max(0, this.getBoundingClientRect().top - (viewport?.offsetTop ?? 0));
    // WKWebView can report a visual viewport shortened by the home-indicator inset.
    // Only follow that shorter height when a keyboard or another large obstruction is open.
    const visible = viewport?.height ?? innerHeight;
    const screen = Math.max(innerHeight, document.documentElement.clientHeight);
    const viewportHeight = screen - visible > 100 ? visible : Math.max(visible, screen);
    const height = Math.max(1, Math.floor(viewportHeight - top));
    this.fit(this.clientWidth || viewport?.width || innerWidth, height);
  };
  private fit(width: number, height: number) {
    this.style.setProperty('--mp-app-height', `${height}px`);
    const layout: Layout = width < 700 || (height < 520 && width < 1000) ? 'phone' : width >= 1200 ? 'desk' : height > width ? 'portrait' : 'rail';
    if (layout !== this.layout || this.getAttribute('layout') !== layout) { this.layout = layout; this.setAttribute('layout', layout); }
  }
  private escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || this.detail || e.composedPath().some(node => node instanceof HTMLDialogElement && node.open)) return;
    if (this.languageOpen) this.languageOpen = false;
    else if (this.overlay) this.closeOverlay();
    else if (this.musicFor) this.closeMusic();
    else if (this.remoteFor) this.closeRemote();
    else if (this.full) this.full = false;
    else if (this.holder?.open) this.holder.close();
    else if (this.stageMenu) { this.stageMenu = ''; this.scenic = false; this.poured = undefined; this.peeked = ''; this.requestUpdate(); }
    else if (this.fore) this.closeForecast();
    else if (this.threadOpen) { this.threadOpen = false; this.requestUpdate(); }
    else if (this.sub) this.sub = undefined;
    else if (this.onStage && this.room && this.roomAll === this.room) { this.roomAll = ''; this.requestUpdate(); }
    else if (this.room && (this.onStage || this.layout === 'phone')) this.room = '';
  };
  private outside = (e: Event) => {
    if (this.languageOpen && !e.composedPath().some(node => node instanceof HTMLElement && node.classList.contains('language'))) this.languageOpen = false;
  };
  /** Every more-info asked on this page opens the MP Nexus window instead, as on the v1 pages. */
  private interceptMoreInfo = (event: Event) => {
    const detail = (event as CustomEvent<{ entityId?: unknown; mpNative?: unknown } | undefined>).detail;
    if (detail?.mpNative === true) return;
    const entityId = typeof detail?.entityId === 'string' ? detail.entityId : '';
    if (!entityId.includes('.')) return;
    event.stopPropagation();
    this.detail = entityId;
  };

  // ——— Places ———
  private route(path: string) {
    const parts = window.location.pathname.split('/').filter(Boolean);
    return `/${[...parts.slice(0, -1), path].join('/')}`;
  }
  /** Goes to another page the way a link would, so Home Assistant keeps its own navigation. */
  private go(path: string) {
    const link = document.createElement('a');
    link.href = path.startsWith('/') ? path : this.route(path);
    this.renderRoot.appendChild(link);
    link.click();
    link.remove();
  }
  private areaPath(areaId?: string) { return areaId && this.areas.some(a => a.id === areaId) ? `area-${areaId}` : undefined; }
  private areaHref = (areaId: string) => { const path = this.areaPath(areaId); return path ? this.route(path) : undefined; };
  private get tab(): Tab { return this.kind === 'area' || this.kind === 'inventory' ? (this.kind === 'area' ? 'rooms' : 'plus') : this.kind === 'info' ? 'plus' : this.kind; }
  /** What the bar can hold on this screen: the pages of the house, and the panels its devices call for. */
  private get barOffered(): Set<BarItem> {
    const items = this.navigation.items as string[], offered = new Set<BarItem>(['media']);
    if (items.includes('lights')) offered.add('lights');
    if (items.includes('rooms')) offered.add('rooms');
    if (this.climateIds().length || this.saunaList().length) offered.add('climate');
    if (this.houseCovers().length) offered.add('covers');
    if (this.securityCount()) offered.add('security');
    return offered;
  }
  private get barDefault(): BarItem[] { return [...(this.navigation.items as string[]).filter((item): item is BarItem => item === 'lights' || item === 'rooms'), 'media']; }
  private get bar(): BarItem[] { return barItems(this.daily.bar, this.barDefault, this.barOffered); }
  private get tabs(): Tab[] { return ['home', ...this.bar, 'plus']; }
  private setDaily(change: Partial<DailyPrefs>) { this.daily = { ...this.daily, ...change }; writeDaily(this.daily); this.requestUpdate(); }
  private houseCovers() { return [...new Set([...this.entities, ...this.placedAll.flatMap(p => roomEntityIds(p.room))])].filter(id => id.startsWith('cover.')); }
  /** What is read from the whole house is worked out once for a given set of states, however many parts of the page ask for it. */
  private known: { states?: object; aside?: object; placed?: object; entrances?: ReturnType<typeof accessSummary>; saunas?: Sauna[]; alerts?: Alert[] } = {};
  private get read() {
    const states = this.hass?.states, aside = this.setAside, placed = this.placedAll;
    if (this.known.states !== states || this.known.aside !== aside || this.known.placed !== placed) this.known = { states, aside, placed };
    return this.known;
  }
  private get entrances() { return this.read.entrances ??= accessSummary(this.hass?.states ?? {}, this.setAside); }
  private securityCount() { return this.ofDomain('camera').length + this.ofDomain('alarm_control_panel').length + this.entrances.total; }
  private openPanel(tab: Tab) {
    const type = PANEL_TABS[tab];
    if (!type) return;
    if (type === 'climate') this.openClimate();
    else this.sub = this.sub?.type === type ? undefined : { type, id: '' };
    this.requestUpdate();
  }

  // ——— The plan ———
  /** The plan of the house shown, its names in the interface language when MP Nexus drew it. */
  private get plan(): SpatialPlan | undefined {
    const spatial = this.spatial;
    if (!spatial?.enabled || !spatial.floors.length) return undefined;
    let named = spatial;
    if (this.spatialOrigin !== 'project') {
      const cache = translated.get(spatial) ?? new Map<string, SpatialPlan>(), key = language();
      named = cache.get(key) ?? trPlan(spatial, this.spatialOrigin === 'example');
      translated.set(spatial, cache.set(key, named));
    }
    return withoutHidden(buildingPlan(named, this.building), this.setAside);
  }
  private get placed(): PlacedRoom[] { return this.plan?.floors.flatMap(floor => floor.rooms.map(room => ({ room, floor }))) ?? []; }
  private find(roomId: string) { return this.placed.find(p => p.room.id === roomId); }
  private get houses() { return this.spatial?.enabled ? planBuildings(this.spatial).filter(h => h.floors.length) : []; }
  private chooseHouse(id: string) {
    this.building = id; this.room = '';
    try { localStorage.setItem(BUILDING_KEY, id); } catch { /* The choice holds for this page only. */ }
  }
  private planAmbiance = (e: CustomEvent<{ mode: PlanMode; floorIds: string[]; modes?: PlanMode[] }>) => {
    this.shownLayer = e.detail.mode;
    if (e.detail.modes?.length) this.layers = e.detail.modes;
  };
  private chooseLayer(mode: PlanMode) { this.layer = mode; this.shownLayer = mode; chosenLayer = mode; }
  /** A room touched on the plan: its card on the home page, its group of lights, its own page from the rooms. */
  private planRoom = (e: CustomEvent<{ roomId: string }>) => {
    const roomId = e.detail.roomId, placed = this.find(roomId);
    if (!placed) return;
    if (!this.full && (this.kind === 'rooms' || this.kind === 'area')) {
      const path = this.areaPath(placed.room.areaId);
      if (path && path !== this.path) { this.go(path); return; }
    }
    this.room = roomId;
    if (this.kind === 'lights') this.renderRoot.querySelector(`[data-room="${CSS.escape(roomId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  /** The rooms walked through from inside: those of this house, turning around each floor. */
  private get tour() {
    const here = this.find(this.room); if (!here) return [];
    return roomTour((this.plan?.floors ?? []).filter(floor => floor.buildingId === here.floor.buildingId), here.room.id);
  }
  private stepRoom(way: number) {
    const tour = this.tour, at = tour.findIndex(room => room.id === this.room); if (at < 0 || tour.length < 2) return;
    this.renderRoot.querySelector<MPNexusRoom>('mp-nexus-room')?.comeFrom(way);
    this.room = tour[(at + way + tour.length) % tour.length]!.id;
  }
  private flick?: { pointer: number; x: number; y: number; at: number };
  /** Inside a room, a brisk slide of one finger over the house flies to the next room; a slower one still turns it. */
  private flickRoom = (e: PointerEvent) => {
    if (e.type === 'pointerdown') {
      const own = e.composedPath().some(el => el instanceof HTMLElement && el.matches('input,dialog,[role=slider]'));
      this.flick = e.pointerType === 'mouse' || !e.isPrimary || own || !this.room || this.roomAll ? undefined : { pointer: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      return;
    }
    const from = this.flick; this.flick = undefined;
    if (!from || e.type !== 'pointerup' || from.pointer !== e.pointerId) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y, time = e.timeStamp - from.at;
    if (time < 380 && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.7) this.stepRoom(dx < 0 ? 1 : -1);
  };
  private planDeselect = () => { this.roomAll = ''; if (this.kind !== 'area') this.room = ''; };
  private viewer(opts: { focus?: string; expandable?: boolean; quiet?: boolean; key: string; layer?: PlanMode; spin?: number; hass?: Hass; stage?: PlanStage; sun?: PlanSun; air?: Air; course?: unknown; dream?: number; birth?: string; peek?: Hass; aside?: string; ambiance?: (e: CustomEvent<{ mode: PlanMode; floorIds: string[]; modes?: PlanMode[] }>) => void }) {
    const plan = this.plan;
    if (!plan) return nothing;
    return keyed(`${opts.key}|${this.building}`, html`<mp-spatial-viewer bare ?gathered=${!opts.stage} ?quiet=${opts.quiet ?? false} ?expandable=${opts.expandable ?? false} .plan=${plan} .scope=${this.building} data-aside=${opts.aside ?? nothing} .hass=${opts.hass ?? opts.peek ?? this.hass} .areaHref=${this.areaHref}
      .layer=${opts.layer ?? this.layer} .spin=${opts.spin ?? 0} .palette=${this.palette} .hologram=${this.appearance.planStyle === 'hologram'} .stage=${opts.stage} .floorNotes=${opts.stage && !opts.hass ? this.floorNotes : {}} .sun=${opts.sun} .air=${opts.air} .dream=${opts.dream} .birth=${opts.birth ?? ''} .arrival=${this.appearance.houseArrival ?? 'stars'} @plan-birth=${this.houseDrawn} .art=${opts.hass ? undefined : this.artOf} .artwork=${this.artwork} .calm=${this.appearance.motion === false} .hiddenLayers=${this.appearance.hiddenLayers ?? []} .hiddenEntities=${this.setAside} .presence=${opts.hass ? undefined : this.presence} .screenPresence=${this.profiles[this.homeScreen.choice.profile ?? '']?.presence} .focusRoom=${opts.focus ?? this.room} @plan-ambiance=${opts.ambiance ?? this.planAmbiance} @room-select=${this.planRoom} @room-deselect=${this.planDeselect}
      @plan-expand=${() => { this.full = true; }} .people=${opts.key === 'stage' && this.stageMenu === 'scenes' && this.looked?.alone ? [] : this.inHouse(opts.hass)} ?asleep=${this.houseAsleep(opts.hass)}>${opts.course ?? nothing}</mp-spatial-viewer>`);
  }
  /** The people shown above the house, always in the same order: those of the hour shown, when the past is played. */
  private inHouse(hass?: Hass): HousePerson[] {
    return this.prefs.people ? people((hass ?? this.hass)?.states ?? {}).slice(0, 6).map(({ id, name, home }) => ({ id, name, home })).sort((a, b) => a.id.localeCompare(b.id)) : [];
  }
  /** During the night hours, once no lamp of the plan is lit. */
  private houseAsleep(hass?: Hass) {
    const states = (hass ?? this.hass)?.states ?? {}, at = hass && typeof this.replay === 'object' ? this.replay.at : Date.now();
    if (!inQuietHours(new Date(at))) return false;
    const lamps = [...new Set((this.plan?.floors ?? []).flatMap(f => f.rooms.flatMap(roomEntityIds)))].filter(id => id.startsWith('light.') && available(states[id]));
    return lamps.length > 0 && !lamps.some(id => states[id]!.state === 'on');
  }
  /** The plan as a banner on a phone, a button to open it on the whole screen. */
  private banner(height: number, viewer: unknown) {
    return html`<div class="plan3d banner" style=${`--banner:${height}px`}>${viewer}<button class="ib fsb" aria-label=${tr('Plan en plein écran')} title=${tr('Plan en plein écran')} @click=${() => { this.full = true; }}>${mpIcon('expand', 16)}</button></div>`;
  }
  private layerButtons() {
    const offered = this.layers.length ? this.layers : ['lights' as PlanMode];
    if (offered.length < 2) return nothing;
    return html`<div class="layers" role="group" aria-label=${tr('Ambiance du plan')}>${offered.map(mode => html`<button aria-pressed=${mode === this.shownLayer} @click=${() => this.chooseLayer(mode)}>${mpIcon(PLAN_LAYERS[mode].icon, 15)}<span>${mode === 'media' ? tr('Médias') : tr(PLAN_LAYERS[mode].label)}</span></button>`)}</div>`;
  }
  private houseButtons() {
    const houses = this.houses;
    if (houses.length < 2) return nothing;
    const current = buildingPlan(this.spatial!, this.building).floors[0];
    return html`<div class="houses" role="group" aria-label=${tr('Maisons du domaine')}>${houses.map(({ building, floors }) => html`<button class="pill" aria-pressed=${floors[0] === current} @click=${() => this.chooseHouse(building.id)}>${mpIcon('home', 13)}${building.name || tr('Maison')}</button>`)}</div>`;
  }

  // ——— Devices ———
  private state(id: string): HAState | undefined { return this.hass?.states[id]; }
  /** What the person set aside in Personnaliser: neither shown nor counted anywhere in MP Nexus. */
  private get setAside(): ReadonlySet<string> {
    const ids = this.appearance.hiddenEntities ?? [], key = ids.join(',');
    if (key !== this.hiddenKey) { this.hiddenKey = key; this.hiddenIds = new Set([...this.studioHidden, ...ids]); }
    return this.hiddenIds;
  }
  private hiddenKey = '';
  private hiddenIds: ReadonlySet<string> = new Set();
  private get entities() { return this.visible(this.entityIds); }
  private get media() { return this.visible(this.mediaIds); }
  private set media(ids: string[]) { this.mediaIds = ids; }
  private visible(ids: string[]) { const hidden = this.setAside; return hidden.size ? ids.filter(id => !hidden.has(id)) : ids; }
  /** The palette of the plan, the same object while the choices stay the same so the plan is not drawn again for nothing. */
  private get palette(): PlanPalette {
    const a = this.appearance, key = JSON.stringify([a.planColors, a.planGlow]);
    if (key !== this.paletteKey) { this.paletteKey = key; this.paletteValue = planPalette(a.planColors, a.planGlow); }
    return this.paletteValue;
  }
  private paletteKey = '';
  private paletteValue: PlanPalette = planPalette();
  private on(id: string) {
    const state = this.state(id), domain = domainOf(id);
    if (!available(state)) return false;
    if (domain === 'cover') return coverOpen(state) === true;
    if (domain === 'media_player') return mediaOn(state);
    if (domain === 'climate') return state!.state !== 'off';
    return state!.state === 'on';
  }
  private name(id: string, room = '') {
    const name = String(this.studioNames[id] ?? this.state(id)?.attributes.friendly_name ?? id), rest = name.slice(room.length);
    if (!room || !/^[\s·:|/–—-]/.test(rest) || name.slice(0, room.length).localeCompare(room, undefined, { sensitivity: 'base' }) !== 0) return name;
    return rest.replace(/^[\s·:|/–—-]+/, '') || name;
  }
  private call(domain: string, service: string, data: Record<string, unknown>) {
    if (!this.isConnected || !this.online) return;
    thread.record(domain, service, data, this.hass?.states ?? {}, scene => this.touchedBy(scene)); void this.commands.send(domain, service, data);
  }
  private mediaFavoriteStorageKey() { return `mp-nexus.media-favorites:${this.hass?.user?.id ?? 'browser'}:${location.pathname}`; }
  private saveMediaFavorites(items: NexusFavorite[]) {
    this.mediaFavorites = items;
    try { localStorage.setItem(this.mediaFavoriteStorageKey(), JSON.stringify(items)); } catch { this.mediaNotice = tr('Les favoris ne peuvent pas être enregistrés sur cet appareil.'); }
  }
  private async mediaCall(service: string, data: Record<string, unknown>) {
    if (!this.online) return false;
    this.mediaNotice = '';
    if (this.mediaReadOnlyGuest) { this.mediaNotice = tr('Cet accès invité est en lecture seule.'); return false; }
    try { await this.hass?.callService('media_player', service, data); return true; }
    catch { this.mediaNotice = tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.'); return false; }
  }
  private async remoteCall(route: { domain: string; service: string; data: Record<string, unknown> }) {
    if (!this.online) return;
    try { await this.hass?.callService(route.domain, route.service, route.data); this.mediaNotice = ''; }
    catch { this.mediaNotice = tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.'); }
  }
  private get mediaReadOnlyGuest() { return this.access?.guest === true && this.access.profile === 'read'; }
  private remoteModeKey(player: string) { return `mp-nexus.trackpad:${this.hass?.user?.id ?? 'browser'}:${location.pathname}:${player}`; }
  private remoteTrackpad(player: string) { try { return localStorage.getItem(this.remoteModeKey(player)) !== 'off'; } catch { return true; } }
  private toggleRemoteTrackpad(player: string, enabled: boolean) { this.remotePointer = undefined; try { localStorage.setItem(this.remoteModeKey(player), enabled ? 'on' : 'off'); } catch { /* Current page choice still takes effect below. */ } this.requestUpdate(); }
  private sourceLinksKey(tv: string) { return `mp-nexus.sources:${this.hass?.user?.id ?? 'browser'}:${location.pathname}:${tv}`; }
  /** Which player's remote each input of a television opens, as the user linked them in this browser. */
  private sourceLinks(tv: string): Record<string, string> {
    try { const value = JSON.parse(localStorage.getItem(this.sourceLinksKey(tv)) ?? '{}'); return value && typeof value === 'object' ? value : {}; } catch { return {}; }
  }
  private linkSource(tv: string, source: string, device: string) {
    const links = { ...this.sourceLinks(tv) };
    if (device) links[source] = device; else delete links[source];
    try { localStorage.setItem(this.sourceLinksKey(tv), JSON.stringify(links)); } catch { /* The choice still holds for this page below. */ }
    this.remotePointer = undefined; this.requestUpdate();
  }
  /** Picks an input of the television: the television switches to it and the remote becomes the one of what plays there. */
  private async pickSource(tv: string, source: string) {
    if (this.mediaReadOnlyGuest) { this.mediaNotice = tr('Cet accès invité est en lecture seule.'); return; }
    this.remoteSourcePick = { ...this.remoteSourcePick, [tv]: source };
    this.remotePointer = undefined; this.remoteExtra = undefined; this.remoteMore = false; this.remoteSourceMenu = false; this.requestUpdate();
    if (this.state(tv)?.attributes.source !== source) await this.mediaCall('select_source', { entity_id: tv, source });
  }
  private remotePointerDown = (event: PointerEvent, player: string) => {
    event.stopPropagation();
    this.activity();
    if (!event.isPrimary || event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.remotePointer = { id: event.pointerId, player, x: event.clientX, y: event.clientY, moved: false };
  };
  private remotePointerMove = (event: PointerEvent) => {
    event.stopPropagation();
    if (event.cancelable) event.preventDefault();
    const pointer = this.remotePointer;
    if (pointer?.id === event.pointerId && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= 12) pointer.moved = true;
  };
  private remotePointerUp = (event: PointerEvent, player: string, send: (key: RemoteKey) => void) => {
    event.stopPropagation();
    const pointer = this.remotePointer;
    this.remotePointer = undefined;
    if (!pointer || pointer.id !== event.pointerId || pointer.player !== player || this.currentPlayer !== player || this.mediaTab !== 'remote' || !this.remoteTrackpad(player)) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (Math.hypot(dx, dy) < 28) { if (!pointer.moved) send('select'); return; }
    send(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
  };
  private remotePointerCancel = (event: PointerEvent) => { event.stopPropagation(); if (this.remotePointer?.id === event.pointerId) this.remotePointer = undefined; };
  private remoteTouchMove = (event: TouchEvent) => { event.stopPropagation(); if (event.cancelable) event.preventDefault(); };
  private remoteTouchBoundary = (event: TouchEvent) => { event.stopPropagation(); };
  private remoteClick = (event: MouseEvent) => { event.stopPropagation(); event.preventDefault(); };
  private favoriteItem(item: NexusFavorite) { this.saveMediaFavorites(toggleMediaFavorite(this.mediaFavorites, item)); }
  private isMusicAssistantPlayer(id: string) {
    const state = this.state(id);
    return isMusicAssistant(this.hass?.entities?.[id]?.platform) || typeof state?.attributes.mass_player_type === 'string' || typeof state?.attributes.active_queue === 'string';
  }
  private async loadMusicBridge() {
    const hass = this.hass;
    if (!hass) return;
    if (this.musicBridgeConnection !== hass.connection) {
      this.musicBridgeConnection = hass.connection; this.musicBridge = 'loading'; this.musicItems = undefined;
      try { this.musicBridge = await musicStatus(hass); } catch { this.musicBridge = { configured: false, connected: false }; }
      this.requestUpdate();
    }
    if (this.musicBridge !== 'loading' && this.musicBridge?.connected && this.musicShelf && !this.musicItems && !this.musicLoading) void this.loadMusicLibrary(this.musicShelf);
    if (this.musicFor && this.musicBridge !== 'loading' && this.musicBridge?.connected && (!this.musicFrontState || this.musicFrontConnection !== hass.connection)) void this.loadMusicFronts();
  }
  /** Every shelf shows as soon as it answers; one that fails is left out. */
  private async loadMusicFronts() {
    const hass = this.hass;
    if (!hass) return;
    if (this.musicFrontConnection !== hass.connection) this.musicFronts = {};
    this.musicFrontConnection = hass.connection; this.musicFrontState = 'loading';
    await Promise.all(MUSIC_FRONT.map(async kind => {
      const items = await musicFront(hass, kind).catch(() => undefined);
      if (this.hass?.connection !== hass.connection) return;
      if (items) { this.musicFronts = { ...this.musicFronts, [kind]: items }; this.requestUpdate(); }
    }));
    if (this.hass?.connection === hass.connection) { this.musicFrontState = 'ready'; this.requestUpdate(); }
  }
  private async loadMusicLibrary(kind: MusicLibraryKind) {
    const hass = this.hass;
    if (!hass || this.musicBridge === 'loading' || !this.musicBridge?.connected) return;
    const request = ++this.musicLibraryRequest;
    this.musicKind = kind; this.musicLoading = true; this.musicItems = undefined;
    try { const items = await musicLibrary(hass, kind); if (request === this.musicLibraryRequest) this.musicItems = items; }
    catch { if (request === this.musicLibraryRequest) this.mediaNotice = tr('La bibliothèque Music Assistant ne répond pas.'); }
    finally { if (request === this.musicLibraryRequest) { this.musicLoading = false; this.requestUpdate(); } }
  }
  private async musicItemAction(id: string, item: MusicHubItem, action: 'play_now'|'play_next'|'add') {
    const hass = this.hass;
    if (!hass || this.mediaReadOnlyGuest) return;
    try {
      const queue = await musicQueue(hass, id);
      if (!queue.queue_id) throw new Error('queue unavailable');
      await musicAction(hass, action, { entity_id: id, media: item.media_content_id, media_type: item.media_content_type });
      this.mediaNotice = action === 'play_now' ? tr('Lecture lancée.') : action === 'play_next' ? tr('Ajouté à la suite.') : tr('Ajouté à la file.');
      this.musicQueueAt = 0; this.loadMusicQueue(id);
    } catch { this.mediaNotice = tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.'); }
    this.requestUpdate();
  }
  private async loadMusicQueue(id: string) {
    const hass = this.hass;
    if (!hass || !this.isMusicAssistantPlayer(id) || this.musicBridge === 'loading' || !this.musicBridge?.connected || Date.now() - this.musicQueueAt < 15_000) return;
    this.musicQueueAt = Date.now();
    try { const queue = await musicQueue(hass, id); this.musicQueueData = { player: id, ...queue }; }
    catch { this.musicQueueData = undefined; }
    this.requestUpdate();
  }
  private async musicQueueAction(action: 'clear', data: Record<string, unknown>) {
    const hass = this.hass, queue = this.musicQueueData;
    if (!hass || !queue?.queue_id || this.mediaReadOnlyGuest) return;
    try { await musicAction(hass, action, { entity_id: queue.player, ...data }); this.musicQueueAt = 0; await this.loadMusicQueue(queue.player); }
    catch { this.mediaNotice = tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.'); this.requestUpdate(); }
  }
  private async searchMusicAssistant(id: string) {
    const query = this.mediaSearch.trim(), hass = this.hass;
    if (!hass || !query || this.mediaReadOnlyGuest) return;
    const request = ++this.mediaSearchRequest;
    this.mediaSearching = true; this.mediaResults = undefined; this.mediaNotice = '';
    try {
      const results = this.musicBridge !== 'loading' && this.musicBridge?.connected ? await musicBridgeSearch(hass, query) : await searchMedia(hass, id, query);
      if (request === this.mediaSearchRequest && this.currentPlayer === id && this.mediaTab === 'foryou') this.mediaResults = results;
    } catch { if (request === this.mediaSearchRequest) this.mediaNotice = tr('La recherche Music Assistant a échoué. Vérifiez les droits et la disponibilité du lecteur.'); }
    finally { if (request === this.mediaSearchRequest) this.mediaSearching = false; }
  }
  private mediaSourceBadge(name: string) {
    const brand = serviceBrand(name);
    return html`<span class=${`source-logo ${brand?.tone ?? 'generic'}`} aria-hidden="true">${brand ? html`<img src=${brand.image} alt="" loading="lazy" decoding="async">` : name.trim().slice(0, 2).toUpperCase() || '♪'}</span>`;
  }
  /** A touch: a light, a shutter or a switch changes; a scene runs; a player pauses or plays; the rest opens its window. */
  private act(id: string) {
    if (this.held) { this.held = false; return; }
    const domain = domainOf(id), state = this.state(id);
    if (!available(state)) { this.detail = id; return; }
    if (domain === 'climate') this.openThermostat(id);
    else if (SWITCHED.includes(domain)) this.call(domain, 'toggle', { entity_id: id });
    else if (RUN_SERVICES[domain]) this.call(domain, RUN_SERVICES[domain]!, { entity_id: id });
    else if (domain === 'media_player' && mediaOn(state) && canMedia(state, 'pause')) this.call('media_player', 'media_play_pause', { entity_id: id });
    else this.detail = id;
  }
  private press(id: string) { clearTimeout(this.hold); this.held = false; this.hold = window.setTimeout(() => { this.held = true; this.detail = id; }, HOLD_MS); }
  private release = () => clearTimeout(this.hold);
  // ——— Sliding a light, putting tiles in order ———
  private dimStart(id: string, level: number | undefined, e: PointerEvent) {
    this.press(id);
    if (level === undefined || e.button > 0) return;
    this.dim = { id, x: e.clientX, y: e.clientY, width: Math.max(80, (e.currentTarget as HTMLElement).offsetWidth), start: level, level, moved: false };
  }
  private dimMove(id: string, e: PointerEvent) {
    const dim = this.dim;
    if (!dim || dim.id !== id) return;
    const dx = e.clientX - dim.x, dy = e.clientY - dim.y;
    if (!dim.moved) {
      // A slide along the tile dims; a slide across it scrolls the page.
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { this.dim = undefined; return; }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      dim.moved = true;
      clearTimeout(this.hold);
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* The slide goes on while the finger stays over the tile. */ }
    }
    dim.level = Math.max(0, Math.min(100, Math.round(dim.start + dx / dim.width * 100)));
    this.requestUpdate();
  }
  private dimEnd(id: string, cancelled = false) {
    this.release();
    const dim = this.dim;
    this.dim = undefined;
    if (!dim || dim.id !== id || !dim.moved) return;
    // The touch that slid is not a touch that switches.
    this.held = true;
    window.setTimeout(() => { this.held = false; }, 350);
    if (!cancelled && dim.level !== dim.start) {
      this.call('light', dim.level > 0 ? 'turn_on' : 'turn_off', dim.level > 0 ? { entity_id: id, brightness_pct: dim.level } : { entity_id: id });
      this.dimShown = { id, level: dim.level, until: Date.now() + 2500 };
      window.setTimeout(() => this.requestUpdate(), 2600);
    }
    this.requestUpdate();
  }
  private dragStart = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement, key = el.dataset.key, id = el.dataset.arr;
    if (!key || !id) return;
    e.preventDefault();
    this.drag = { key, id };
    try { el.setPointerCapture(e.pointerId); } catch { /* The drag goes on while the finger stays over the tiles. */ }
    this.requestUpdate();
  };
  private dragMove = (e: PointerEvent) => {
    const drag = this.drag;
    if (!drag) return;
    const under = (this.renderRoot as ShadowRoot).elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-arr]');
    const target = under?.dataset.arr;
    if (!under || !target || under.dataset.key !== drag.key || target === drag.id) return;
    const ids = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[data-arr]')).filter(el => el.dataset.key === drag.key).map(el => el.dataset.arr!);
    const next = moveTo(ids, drag.id, target);
    if (drag.key === 'shortcuts') this.setDaily({ shortcuts: next });
    else this.setDaily({ order: { ...this.daily.order, [drag.key]: next } });
  };
  private dragEnd = () => { if (this.drag) { this.drag = undefined; this.requestUpdate(); } };
  private arrangeButton() {
    return html`<button class="pill" aria-pressed=${this.arranging} @click=${() => { this.arranging = !this.arranging; this.drag = undefined; this.requestUpdate(); }}>${mpIcon(this.arranging ? 'check' : 'tune', 14)}${this.arranging ? tr('Terminé') : tr('Ranger')}</button>`;
  }
  /** A tile being put in order: it is dragged to its place, and commands nothing meanwhile. */
  private arrangeTile(id: string, key: string, room = '') {
    const state = this.state(id), name = this.name(id, room);
    return html`<div class=${`tl arr ${this.drag?.key === key && this.drag.id === id ? 'dragging' : ''}`} data-arr=${id} data-key=${key} @pointerdown=${this.dragStart} @pointermove=${this.dragMove} @pointerup=${this.dragEnd} @pointercancel=${this.dragEnd}>
      <div class="tap"><span class="ti">${mpIcon(entityIcon(id, state), 18)}</span><b>${name}</b><small>${tr('Glissez pour déplacer')}</small></div><span class="more" aria-hidden="true">${mpIcon('grid', 16)}</span></div>`;
  }
  /** A device in a tile: a touch for its main action, a slide along a light for its brightness, a long press or its corner button for everything else. */
  private tile(id: string, room = '', arrange = '') {
    if (arrange && this.arranging) return this.arrangeTile(id, arrange, room);
    const state = this.state(id), on = this.on(id), domain = domainOf(id), name = this.name(id, room);
    const detail = stateDetail(id, state), label = stateLabel(id, state);
    const tone = !available(state) ? 'off' : on ? (domain === 'light' ? 'on' : 'blue') : '';
    const level = this.appearance.showBrightness !== false && domain === 'light' && available(state) ? lightLevel(state) : undefined;
    const sliding = this.dim?.id === id && this.dim.moved;
    const shown = sliding ? this.dim!.level : this.dimShown?.id === id && Date.now() < this.dimShown.until ? this.dimShown.level : level;
    const lamp = domain === 'light' ? lampColor(state) : undefined, minutes = domain === 'light' && on ? minutesOn(state) : undefined;
    const lasting = minutes === undefined || minutes < 60 ? '' : minutes < 1440 ? tr('depuis {n} h', { n: Math.floor(minutes / 60) }) : tr('depuis {n} j', { n: Math.floor(minutes / 1440) });
    const text = sliding ? (shown ? tr('Luminosité {n} %', { n: shown! }) : tr('Éteindre')) : [detail && on ? `${label} · ${detail}` : label, lasting].filter(Boolean).join(' · ');
    const style = [shown !== undefined ? `--lvl:${shown}%` : '', lamp ? `--lamp:${lamp}` : ''].filter(Boolean).join(';');
    return html`<div class=${`tl ${tone} ${level !== undefined ? 'dimm' : ''} ${sliding ? 'sliding' : ''}`} style=${style || nothing}>
      <button class="tap" title=${level !== undefined ? tr('{name} · glissez pour régler la luminosité', { name }) : name} @click=${() => this.act(id)} @pointerdown=${(e: PointerEvent) => this.dimStart(id, level, e)} @pointermove=${(e: PointerEvent) => this.dimMove(id, e)} @pointerup=${() => this.dimEnd(id)} @pointerleave=${() => { if (!this.dim?.moved) { this.release(); if (this.dim?.id === id) this.dim = undefined; } }} @pointercancel=${() => this.dimEnd(id, true)} @contextmenu=${(e: Event) => { e.preventDefault(); this.release(); this.detail = id; }}>
        <span class="ti">${mpIcon(entityIcon(id, state), 18)}</span><b>${name}</b><small>${text}</small>
      </button>
      ${this.appearance.showCardDetails === false ? nothing : html`<button class="more" aria-label=${tr('Détails de {name}', { name })} title=${tr('Détails')} @click=${() => { this.detail = id; }}>${mpIcon('dots', 16)}</button>`}
    </div>`;
  }
  private format(value: number, digits = 1) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(value); }
  private temperature(room: SpatialRoom) { if (isSaunaRoom(room, this.hass?.states ?? {})) return undefined; return roomTemperature(room, this.hass?.states ?? {}, this.hass?.config?.unit_system?.temperature ?? '°C'); }
  private humidity(room: SpatialRoom) {
    const id = roomEntityIds(room).find(e => this.state(e)?.attributes.device_class === 'humidity');
    const value = id ? finite(this.state(id)?.state) : undefined;
    return value === undefined ? undefined : `${this.format(value, 0)} %`;
  }
  private lightsIn(ids: string[]) { return ids.filter(id => id.startsWith('light.')); }
  private allOff(ids: string[]) {
    const lights = this.lightsIn(ids).filter(id => this.on(id));
    if (lights.length) this.call('light', 'turn_off', { entity_id: lights });
  }

  // ——— Pieces of the pages ———
  private head(title: string, sub = '', right: TemplateResult | typeof nothing = nothing, back?: string | (() => void)) {
    const backIcon = mpIcon('back', 18);
    return html`<div class="hd">${typeof back === 'function' ? html`<button class="ib" aria-label=${tr('Retour')} title=${tr('Retour')} @click=${back}>${backIcon}</button>`
      : back ? html`<a class="ib" href=${this.route(back)} aria-label=${tr('Retour')} title=${tr('Retour')}>${backIcon}</a>` : nothing}
      <div>${sub ? html`<div class="lbl">${sub}</div>` : nothing}<div class="title serif">${title}</div></div>${right === nothing ? nothing : html`<div class="rgt">${right}</div>`}</div>`;
  }
  private greeting() {
    const hour = new Date().getHours(), hello = hour < 12 ? tr('Bonjour') : hour < 18 ? tr('Bon après-midi') : tr('Bonsoir');
    const first = this.hass?.user?.name?.trim().split(/\s+/)[0];
    return first ? `${hello} ${first}` : hello;
  }
  private navLink(tab: Tab, compact = false) {
    const meta = TABS[tab], current = this.tab === tab, panel = PANEL_TABS[tab];
    if (panel) return html`<button aria-current=${this.sub?.type === panel ? 'page' : nothing} aria-label=${tr(meta.label)} title=${tr(meta.label)} @click=${() => this.openPanel(tab)}>${mpIcon(meta.icon, compact ? 20 : 18)}${this.navigation.showLabels === false ? nothing : html`<span>${tr(meta.label)}</span>`}</button>`;
    return html`<a href=${this.route(tab)} aria-current=${current ? 'page' : nothing} aria-label=${tr(meta.label)} title=${tr(meta.label)}>${mpIcon(meta.icon, compact ? 20 : 18)}${this.navigation.showLabels === false ? nothing : html`<span>${tr(meta.label)}</span>`}</a>`;
  }
  private languageMenu(placement: 'button'|'row') {
    const current = language(), label = tr('Langue : {language}', { language: LANGUAGE_NAMES[current] });
    const toggle = () => { this.languageOpen = !this.languageOpen; };
    const trigger = placement === 'row'
      ? html`<button class="rw" aria-haspopup="menu" aria-expanded=${this.languageOpen} @click=${toggle}><span class="ib">${flag(current)}</span><div><b>${tr('Langue de l’interface')}</b><small>${LANGUAGE_NAMES[current]}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`
      : html`<button class="ib" aria-haspopup="menu" aria-expanded=${this.languageOpen} aria-label=${label} title=${label} @click=${toggle}>${flag(current)}</button>`;
    return html`<div class="language">${trigger}${this.languageOpen ? html`<div class="menu" role="menu" aria-label=${tr('Langue de l’interface')}>${LANGUAGES.map(value => html`<button role="menuitemradio" aria-checked=${value === current} lang=${value} @click=${() => { this.languageOpen = false; chooseLanguage(value as Language, this.hass); }}>${flag(value)}<span>${LANGUAGE_NAMES[value]}</span></button>`)}</div>` : nothing}</div>`;
  }
  private clockFace() {
    const now = new Date();
    return html`<div class="clock"><b>${new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(now)}</b><small title=${this.online ? tr('Connecté à Home Assistant') : tr('Connexion interrompue, reconnexion…')}><i class=${this.online ? '' : 'off'}></i>${new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short' }).format(now)}</small></div>`;
  }
  private get mark() { return this.appearance.logoMark?.trim() || projectLogoMark(this.projectName || tr('Maison')); }
  private navigationBar() {
    if (this.layout === 'desk') return html`<header class="dhead glass"><span class="logo" aria-hidden="true">${this.mark}</span><div class="brand"><b>${this.projectName || tr('Maison')}</b><div class="lbl">${tr('{n} pièce|{n} pièces', { n: this.placed.length || this.areas.length })}</div></div>
      <nav aria-label=${tr('Navigation')}>${this.tabs.map(tab => this.navLink(tab))}</nav>${this.appearance.showClock === false ? html`<span style="margin-left:auto"></span>` : this.clockFace()}${this.headerActions()}${this.languageMenu('button')}</header>`;
    if (this.layout === 'rail') return html`<nav class="rail" aria-label=${tr('Navigation')}><span class="logo" aria-hidden="true">${this.mark}</span>${this.tabs.map(tab => this.navLink(tab, true))}</nav>`;
    return html`<nav class="tabbar glass" aria-label=${tr('Navigation')}>${this.tabs.map(tab => this.navLink(tab, true))}</nav>`;
  }

  /** The room opened from the plan: its state, its main devices, and its page. */
  private roomCard(placed: PlacedRoom, where: 'side'|'sheet'|'float') {
    const { room, floor } = placed, ids = roomEntityIds(room).filter(id => this.state(id));
    const quick = ids.filter(id => ['light', 'cover', 'media_player', 'climate', ...TOGGLE_DOMAINS].includes(domainOf(id)));
    const temperature = this.temperature(room), humidity = this.humidity(room), path = this.areaPath(room.areaId);
    const sauna = this.saunaList().find(s => s.room.id === room.id);
    const reading = [temperature ? `${this.format(temperature.value)}°` : '', humidity ?? ''].filter(Boolean).join(' · ');
    const close = html`<button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${() => { if (this.onStage && this.roomAll) { this.roomAll = ''; this.requestUpdate(); } else this.room = ''; }}>${mpIcon('close', 16)}</button>`;
    return html`${where === 'sheet' ? html`<div class="grab"></div>` : nothing}
      ${this.head(room.name, (this.plan?.floors.length ?? 0) > 1 ? floor.name : tr('Pièce'), html`${sauna ? html`<button class="pill" style=${`color:${SAUNA_COLOR}`} @click=${() => { this.sub = { type: 'sauna', id: sauna.room.id }; }}>${mpIcon('flame', 13)}${this.saunaLabel(sauna)}${sauna.current !== undefined && sauna.status !== 'off' ? ` · ${this.format(sauna.current, 0)}°` : ''}</button>` : reading ? html`<span class="pill">${mpIcon('thermo', 13)}${reading}</span>` : nothing}${close}`)}
      <div class="body">
        ${quick.length ? html`<div class="tgrid">${quick.map(id => this.tile(id, room.name))}</div>` : html`<p class="empty">${tr('Aucun équipement à piloter dans cette pièce.')}</p>`}
        <div class="acts">
          ${this.lightsIn(ids).length ? html`<button class="btn" ?disabled=${!this.lightsIn(ids).some(id => this.on(id))} @click=${() => this.allOff(ids)}>${mpIcon('power', 16)}${tr('Tout éteindre')}</button>` : nothing}
          ${path ? html`<a class="btn primary" href=${this.route(path)}>${tr('Ouvrir la pièce')}</a>` : (this.navigation.items as string[]).includes('rooms') && where !== 'float' ? html`<button class="btn primary" @click=${() => { try { sessionStorage.setItem(OPEN_ROOM_KEY, room.id); } catch { /* The page of rooms opens on its list. */ } this.go('rooms'); }}>${tr('Ouvrir la pièce')}</button>` : nothing}
        </div>
      </div>`;
  }
  /** The plan beside the page on a big screen, on the layer of the page. */
  private planPanel() {
    const placed = this.room ? this.find(this.room) : undefined;
    return html`<section class="side panel card glass">
      ${this.head(tr('Plan 3D'), tr('Calque · {layer}', { layer: this.shownLayer === 'media' ? tr('Médias') : tr(PLAN_LAYERS[this.shownLayer].label) }), html`<span class="pill">${placed ? placed.room.name : tr('Toute la maison')}</span>`)}
      <div class="body">${this.houseButtons()}<div class="plan3d">${this.viewer({ key: 'side', expandable: true, focus: this.kind === 'area' ? this.areaRoom?.room.id ?? '' : this.room })}</div>${this.layerButtons()}</div>
    </section>`;
  }

  // ——— Home ———
  private stats() {
    const states = this.hass?.states ?? {}, placed = this.placed;
    // The lights of the dashboard and those of the plan: a light linked to a room only is still a light of the house.
    const lights = this.lightsIn([...new Set([...this.entities, ...placed.flatMap(p => roomEntityIds(p.room))])]), lit = lights.filter(id => this.on(id)).length;
    const warm = placed.map(p => ({ p, t: this.temperature(p.room) })).find(x => x.t);
    const covers = this.houseCovers(), access = this.entrances, contacts = access.open;
    const lightCounts = tally(lights, states), coverCounts = tally(covers, states);
    const playing = this.media.filter(id => mediaPlaying(states[id])).length;
    const pages = this.navigation.items as string[], climates = this.climateIds();
    const pill = (mode: PlanMode, icon: MPIconName, body: TemplateResult, open: (() => void) | undefined, label: string, warn = false) => html`<button class=${`pill ${warn ? 'warn' : ''}`} title=${label} @click=${() => { this.chooseLayer(mode); open?.(); }}>${mpIcon(icon, 14)}${body}</button>`;
    const openCount = coverCounts.active;
    return html`<div class="stat">
      ${lights.length ? pill('lights', 'bulb', lightCounts.unknown ? html`${tr('Lumières')} ${countText(lightCounts, 'lights')}` : html`<b>${lit}</b>${tr('allumée|allumées', { n: lit })}`, pages.includes('lights') ? () => this.go('lights') : undefined, tr('Lumières')) : nothing}
      ${warm?.t ? pill('climate', 'thermo', html`<b>${this.format(warm.t.value)}°</b>${warm.p.room.name.toLocaleLowerCase(locale())}`, climates.length ? () => this.openClimate() : undefined, tr('Climat')) : nothing}
      ${covers.length ? pill('openings', 'shutter', coverCounts.unknown ? html`${tr('Volets')} ${countText(coverCounts, 'covers')}` : html`${tr('Volets')} <b>${openCount}/${covers.length}</b>${tr('ouverts')}`, () => { this.sub = { type: 'covers', id: '' }; }, tr('Ouvrants')) : nothing}
      ${contacts.length === 1 ? pill('openings', 'window', html`${tr('Ouvert :')} <b>${this.name(contacts[0]!)}</b>`, () => { this.detail = contacts[0]!; }, tr('Ouvrants'), true) : nothing}
      ${contacts.length > 1 ? pill('openings', 'window', html`<b>${contacts.length}</b>${tr('ouverture|ouvertures', { n: contacts.length })}`, () => { this.sub = { type: 'access', id: '' }; }, tr('Ouvrants'), true) : nothing}
      ${access.locks.length || access.unknown.length ? pill('openings', 'shield', html`${accessText(access, false)}`, () => { this.sub = { type: 'access', id: '' }; }, tr('Sécurité'), true) : nothing}
      ${playing ? pill('media', 'music', html`<b>${playing}</b>${tr('en lecture')}`, () => this.go('media'), tr('Multimédia')) : nothing}
      ${this.prefs.quietNight && inQuietHours() ? html`<button class="pill night" @click=${() => this.openOverlay('alerts')}>${mpIcon('moon', 14)}${tr('Nuit silencieuse')}</button>` : nothing}
    </div>`;
  }
  /** The devices and scenes this screen keeps at hand, above everything else. */
  private shortcutsRow() {
    const ids = this.visible(this.daily.shortcuts).filter(id => this.state(id));
    const open = () => { this.sub = { type: 'shortcuts', id: '' }; };
    if (!ids.length) return html`<button class="pill addsc" @click=${open}>${mpIcon('star', 14)}${tr('Choisir mes raccourcis')}</button>`;
    return html`<div class="sec"><b>${tr('Raccourcis')}</b><button @click=${open}>${tr('Modifier')}</button></div><div class="short">${ids.map(id => this.tile(id))}</div>`;
  }
  private shortcutsPanel() {
    const chosen = this.daily.shortcuts.filter(id => this.state(id)), full = chosen.length >= SHORTCUT_MAX;
    const usable = (id: string) => ['light', 'cover', 'climate', 'media_player', 'lock', 'fan', 'scene', 'script', ...TOGGLE_DOMAINS].includes(domainOf(id)) && !!this.state(id);
    const seen = new Set<string>();
    const groups = this.placedAll.map(p => ({ name: p.room.name, ids: roomEntityIds(p.room).filter(id => usable(id) && !seen.has(id) && !!seen.add(id)) })).filter(g => g.ids.length);
    const rest = this.entities.filter(id => usable(id) && !seen.has(id) && !!seen.add(id));
    const scenes = this.ofDomain('scene', s => s.state !== 'unavailable').map(s => s.entity_id).filter(id => !seen.has(id));
    const row = (id: string, room = '') => { const on = this.daily.shortcuts.includes(id), name = this.name(id, room); return html`<div class="rw"><span class="ib">${mpIcon(domainOf(id) === 'scene' ? sceneIcon(this.state(id)) : entityIcon(id, this.state(id)), 16)}</span><div><b>${name}</b><small>${domainOf(id) === 'scene' ? tr('Scène') : stateLabel(id, this.state(id))}</small></div><button class=${`end star ${on ? 'on' : ''}`} role="switch" aria-checked=${on} aria-label=${tr('Raccourci : {name}', { name })} ?disabled=${!on && full} @click=${() => this.setDaily({ shortcuts: toggleShortcut(this.daily.shortcuts, id) })}>${mpIcon('star', 18)}</button></div>`; };
    const list = (title: string, ids: string[], room = '') => ids.length ? html`<div class="rlab">${title}</div><div class="sg">${ids.map(id => row(id, room))}</div>` : nothing;
    return html`${this.head(tr('Raccourcis'), tr('{n} sur {total}', { n: chosen.length, total: SHORTCUT_MAX }), nothing, this.back)}
      <div class="body">
        <p class="muted" style="margin:0;font-size:13px">${tr('Les appareils et scènes marqués d’une étoile s’affichent en haut de l’accueil de cet écran.')}</p>
        ${chosen.length > 1 ? html`<div class="rlab">${tr('Ordre sur l’accueil')}</div><div class="tgrid">${chosen.map(id => this.arrangeTile(id, 'shortcuts'))}</div>` : nothing}
        ${list(tr('Scènes'), scenes)}
        ${groups.map(g => list(g.name, g.ids, g.name))}
        ${list(tr('Hors du plan'), rest)}
        ${groups.length || rest.length || scenes.length ? nothing : html`<p class="empty">${tr('Aucun équipement à piloter pour le moment.')}</p>`}
      </div>`;
  }
  /** The tabs of the bar on this screen, between Accueil and Plus. */
  private barPanel() {
    const offered = this.barOffered, current = this.bar, full = current.length >= BAR_MAX;
    const icons: Record<BarItem, Tab> = { lights: 'lights', rooms: 'rooms', media: 'media', climate: 'climate', covers: 'covers', security: 'security' };
    return html`${this.head(tr('Barre de navigation'), tr('{n} sur {total}', { n: current.length, total: BAR_MAX }), nothing, this.back)}
      <div class="body">
        <p class="muted" style="margin:0;font-size:13px">${tr('Accueil et Plus restent toujours affichés. Choisissez jusqu’à quatre onglets entre les deux, pour cet écran.')}</p>
        <div class="sg">${BAR_ITEMS.filter(item => offered.has(item)).map(item => { const on = current.includes(item), meta = TABS[icons[item]]; return html`<div class="rw"><span class="ib">${mpIcon(meta.icon, 16)}</span><div><b>${tr(meta.label)}</b><small>${PANEL_TABS[icons[item]] ? tr('S’ouvre par-dessus la page en cours') : tr('Page')}</small></div><button class="end" role="switch" aria-checked=${on} aria-label=${tr(meta.label)} ?disabled=${!on && full} @click=${() => this.setDaily({ bar: toggleBar(current, item) })}><span class=${`tgl ${on ? '' : 'off'}`}></span></button></div>`; })}</div>
        ${this.daily.bar ? html`<button class="btn" @click=${() => { const { bar: _bar, ...rest } = this.daily; void _bar; this.daily = { ...rest }; writeDaily(this.daily); this.requestUpdate(); }}>${tr('Reprendre le réglage de la maison')}</button>` : nothing}
      </div>`;
  }
  private scenes() {
    const scenes = Object.values(this.hass?.states ?? {}).filter(s => s.entity_id.startsWith('scene.') && s.state !== 'unavailable');
    const sources = new Set(scenes.map(s => s.attributes.mp_nexus_source).filter(Boolean));
    const names = new Set(scenes.map(s => String(s.attributes.friendly_name ?? '').trim().toLocaleLowerCase(locale())));
    const title = (s: SceneSuggestion) => s.key === 'cinema' && s.room ? `${tr('Cinéma')} · ${s.room}` : tr(SUGGESTED[s.key]);
    const offered = this.hass?.user?.is_admin && scenes.length < 4 ? sceneSuggestions(this.placedAll.map(p => p.room), this.hass?.states ?? {}, this.entities).filter(s => !this.daily.hiddenScenes.includes(s.key) && !names.has(title(s).toLocaleLowerCase(locale()))) : [];
    const create = (s: SceneSuggestion) => {
      const hass = this.hass, name = title(s);
      if (!hass || this.sceneBusy) return;
      this.sceneBusy = true; this.sceneNote = ''; this.requestUpdate();
      saveScene(hass, suggestionScene(s, name), undefined, newSceneId())
        .then(() => { this.sceneNote = tr('Scène « {name} » créée. Ajustez-la dans « Gérer les scènes ».', { name }); })
        .catch(() => { this.sceneNote = tr('La scène n’a pas pu être créée.'); })
        .finally(() => { this.sceneBusy = false; this.requestUpdate(); });
    };
    return html`<div class="sec"><b>${tr('Scènes')}</b><button @click=${() => { this.scenesOpen = true; }}>${tr('Gérer les scènes')}</button></div>
      ${scenes.length ? html`<div class="houses">${scenes.filter(s => !sources.has(s.entity_id)).map(s => html`<button class="btn" @click=${() => this.call('scene', 'turn_on', { entity_id: s.entity_id })}>${mpIcon(sceneIcon(s), 16)}${String(s.attributes.friendly_name ?? s.entity_id)}</button>`)}</div>` : nothing}
      ${offered.length ? html`<div class="sugg"><small class="muted">${scenes.length ? tr('Proposées pour votre maison :') : tr('Une scène règle plusieurs appareils d’un seul toucher. Proposées pour votre maison :')}</small>
        <div class="houses wrap">${offered.map(s => html`<button class="btn sm sug" ?disabled=${this.sceneBusy} title=${tr('{n} appareil|{n} appareils', { n: s.entities.length })} @click=${() => create(s)}>${mpIcon(s.icon, 15)}${title(s)}<small>${tr('{n} appareil|{n} appareils', { n: s.entities.length })}</small><span class="plus" aria-hidden="true">+</span></button>`)}
          <button class="pill" @click=${() => this.setDaily({ hiddenScenes: [...new Set([...this.daily.hiddenScenes, ...offered.map(s => s.key)])] })}>${tr('Ne plus proposer')}</button></div></div>`
        : !scenes.length ? html`<p class="muted">${tr('Une scène règle plusieurs appareils d’un seul toucher : cinéma, réveil, départ ou soirée.')}</p>` : nothing}
      ${this.sceneNote ? html`<p class="note info" role="status">${this.sceneNote}</p>` : nothing}`;
  }
  /** Enter a screen's preferred room once. A manual return to the house survives state updates. */
  protected willUpdate() {
    this.readHabits();
    // The remote laid over a room goes with it.
    if (this.remoteFor && this.room !== this.remoteRoom) this.remoteFor = '';
    this.watchProfiles();
    const { style, roomId, tv } = this.homeLayout;
    const home = this.kind === 'home';
    this.toggleAttribute('tv-display', !!tv);
    const initialRoom = home && style === 'immersion' && this.spatial?.enabled ? roomId : undefined;
    if (initialRoom && this.initialRoom !== initialRoom) {
      const house = this.houses.find(h => h.floors.some(f => f.rooms.some(r => r.id === initialRoom)));
      if (house) this.building = house.building.id;
    }
    this.initialRoom = initialRoom;
    const key = home ? JSON.stringify([style, roomId, this.building, this.spatial?.enabled]) : '';
    if (key === this.homeContext) return;
    if (home) {
      this.folded = false;
      if (this.homeContext) this.room = '';
      // Around the hologram the whole house stands first, unless this screen was given a room.
      if (style === 'immersion' && (roomId || !this.onStage)) {
        const rooms = this.placed;
        const initial = rooms.find(p => p.room.id === roomId) ?? (this.onStage ? undefined : rooms.find(p => this.prefs.screenArea && p.room.areaId === this.prefs.screenArea)
          ?? rooms.find(p => roomEntityIds(p.room).some(id => /^(light|cover|climate|media_player|switch)\./.test(id) && this.state(id)))
          ?? rooms[0]);
        this.room = initial?.room.id ?? '';
      }
      this.layer = style === 'activite' ? 'media' : chosenLayer;
    }
    this.homeContext = key;
  }

  private roomStrip() {
    const rooms = this.placed;
    if (!rooms.length) return nothing;
    return html`<div class="room-strip" role="group" aria-label=${tr('Choisir une pièce')}>
      <button class="pill" aria-pressed=${!this.room} @click=${() => { this.room = ''; this.sub = undefined; }}>${mpIcon('layers', 16)}${tr('Maison')}</button>
      ${rooms.map(p => html`<button class="pill" aria-pressed=${this.room === p.room.id}
        title=${p.floor.name} @click=${() => { this.room = p.room.id; this.sub = undefined; }}>${mpIcon('rooms', 14)}${p.room.name}</button>`)}
    </div>`;
  }

  private favoritesRow() {
    const ids = this.visible(this.daily.shortcuts).filter(id => this.state(id));
    // Offer a useful first row without saving invented favorites or running any scene.
    const suggested = ids.length ? [] : [...new Set([...this.placed.flatMap(p => roomEntityIds(p.room)), ...this.entities])]
      .filter(id => /^(light|cover)\./.test(id) && available(this.state(id)) && !this.setAside.has(id)).slice(0, 4);
    const shown = ids.length ? ids : suggested;
    if (!shown.length) return this.shortcutsRow();
    return html`<div class="sec"><b>${tr('Raccourcis')}</b><button @click=${() => { this.sub = { type: 'shortcuts', id: '' }; }}>${ids.length ? tr('Modifier') : tr('Choisir mes raccourcis')}</button></div>
      <div class="home-favorites">${shown.map(id => this.tile(id))}</div>`;
  }

  private activityPlayer() {
    const players = this.players.filter(id => available(this.state(id)));
    const id = players.find(p => p === this.player) ?? players.find(p => !mediaIsTv(this.state(p)) && mediaPlaying(this.state(p)))
      ?? players.find(p => mediaPlaying(this.state(p))) ?? players[0];
    const fold = () => { this.folded = !this.folded; this.requestUpdate(); };
    const label = this.folded ? tr('Déplier le lecteur') : tr('Replier le lecteur');
    return html`<div class="activity-player">
      <div class="sec"><b>${tr('Multimédia')}</b>
        <button class="pill" aria-expanded=${!this.folded} aria-label=${label} title=${label} @click=${fold}>${mpIcon(this.folded ? 'down' : 'up', 17)}${label}</button></div>
      ${this.folded ? nothing : !id ? html`<p class="empty">${tr('Aucun lecteur disponible')}</p>` : html`
        <select aria-label=${tr('Lecteurs')} @change=${(e: Event) => this.selectPlayer((e.target as HTMLSelectElement).value)}>
          ${players.map(p => html`<option value=${p} .selected=${p === id}>${this.playerLabel(p)}</option>`)}
        </select>
        ${this.mediaNotice ? html`<p class="note" role="alert">${this.mediaNotice}</p>` : nothing}
        ${this.playing(id, true)}
        <button class="btn" @click=${() => this.openPlayer(id)}>${mpIcon('music', 16)}${tr('Multimédia')}${mpIcon('arrow', 15)}</button>
        ${this.activityControls(id)}`}
    </div>`;
  }

  private activityControls(id: string) {
    const room = this.placed.find(p => roomEntityIds(p.room).includes(id))?.room;
    const ids = room ? roomEntityIds(room).filter(key => /^(light|climate|cover)\./.test(key) && this.state(key)).slice(0, 4) : [];
    return room && ids.length ? html`<div class="rlab">${room.name}</div><div class="tgrid">${ids.map(key => this.tile(key, room.name))}</div>` : nothing;
  }

  private homeMain() {
    const style = this.homeLayout.style, immersion = style === 'immersion', activity = style === 'activite';
    const phone = this.layout === 'phone', placed = immersion && this.room ? this.find(this.room) : undefined;
    const title = placed?.room.name || (activity ? tr('Activité') : this.projectName || tr('Ma maison'));
    const a = this.appearance, banner = a.showHero !== false;
    const eyebrow = banner && a.eyebrow && a.eyebrow !== 'Une maison plus simple à vivre' ? a.eyebrow : this.greeting();
    const subtitle = banner && a.subtitle && a.subtitle !== 'Vos équipements sont prêts, pièce par pièce.' ? a.subtitle : '';
    const quote = a.showFooter !== false && a.quote && a.quote !== 'Les plus beaux moments commencent à la maison.' ? a.quote : '';
    return html`<section class="main panel card glass">
      ${this.head(title, placed?.floor.name ?? eyebrow, html`${immersion ? nothing : this.whoStack()}${this.layout === 'desk' ? nothing : this.headerActions()}`)}
      <div class="body">
        ${subtitle ? html`<span class="muted">${subtitle}</span>` : nothing}
        ${immersion ? html`${this.houseButtons()}${this.roomStrip()}` : nothing}
        ${this.appearance.showStats === false ? nothing : this.stats()}${immersion ? nothing : this.houseButtons()}
        ${style === 'original' ? this.shortcutsRow() : nothing}
        ${this.suggestion()}
        ${this.plan ? html`<div class="plan3d hero">${this.viewer({ key: immersion && !placed ? 'house' : 'home', expandable: true })}</div>${this.layerButtons()}` : this.noPlan()}
        ${style === 'maison' && (phone || this.layout === 'portrait') ? this.favoritesRow() : nothing}
        ${phone && placed ? html`<div class="inline-room">${this.roomCard(placed, 'side')}</div>` : nothing}
        ${activity && (phone || this.folded) ? this.activityPlayer() : nothing}
        ${this.appearance.showScenes === false ? nothing : this.scenes()}
        ${quote ? html`<footer class="muted">${quote}</footer>` : nothing}
      </div>
    </section>`;
  }
  /** One thing to say at a time: an open window that wastes heat comes before a habit. */
  private suggestion() { const comfort = this.comfortSuggestion(); return comfort === nothing ? this.habitSuggestion() : comfort; }
  /** What Nexus noticed is asked for when the page opens, then twice an hour: a habit is read at night. */
  private readHabits() {
    const hass = this.hass;
    if (!hass?.user?.is_admin || this.preview || this.habitBusy || Date.now() - this.habitsAsked < 1_800_000) return;
    this.habitsAsked = Date.now();
    loadHabits(hass).then(view => { this.habits = view; this.requestUpdate(); }).catch(() => { /* An older integration, or a link that dropped: nothing to propose. */ });
  }
  private sayHabit(note: string) {
    this.habitNote = note; clearTimeout(this.habitNoteTimer);
    this.habitNoteTimer = window.setTimeout(() => { this.habitNote = ''; this.requestUpdate(); }, 12_000);
    this.requestUpdate();
  }
  private async takeHabit(reply: 'scene' | 'routine' | 'no') {
    const hass = this.hass, habit = this.habits?.habit;
    if (!hass || !habit || this.habitBusy) return;
    this.habitBusy = true; this.requestUpdate();
    try {
      let note = '';
      if (reply !== 'no') {
        const taken = new Set(Object.values(hass.states).filter(s => s.entity_id.startsWith('scene.')).map(s => String(s.attributes.friendly_name ?? '').trim().toLocaleLowerCase(locale())));
        const name = habitName(habit, this.habitPlace(), taken);
        const saved = await saveScene(hass, habitScene(habit, name), undefined, newSceneId());
        note = tr('L’ambiance « {name} » est créée.', { name });
        if (reply === 'routine') {
          // Home Assistant names the new scene a moment after it is saved.
          const entity = () => saved.entity_id || Object.values(this.hass?.states ?? {}).find(s => s.attributes.mp_nexus_scene === saved.id)?.entity_id;
          for (let i = 0; i < 25 && !entity(); i++) await new Promise(done => setTimeout(done, 200));
          const scene = entity(), done = !!scene && await saveHabitRoutine(hass, habit, name, scene);
          if (!done) reply = 'scene';
          note = done ? tr('L’ambiance « {name} » est créée. Elle se lancera seule : {when}.', { name, when: habitWhen(habit) }) : tr('L’ambiance « {name} » est créée, mais Home Assistant a refusé la routine.', { name });
        }
      }
      this.habits = { enabled: true };
      if (note) this.sayHabit(note);
      // Lost, the answer would only bring the same question back.
      await answerHabit(hass, habit, reply).then(view => { this.habits = view; }).catch(() => undefined);
    } catch { this.sayHabit(tr('L’ambiance n’a pas pu être créée.')); }
    finally { this.habitBusy = false; this.requestUpdate(); }
  }
  /** The room of the habit, or its device when no room holds it. */
  private habitPlace() { const id = this.habits?.habit?.entities[0]?.entity_id ?? ''; return this.roomOfEntity(id) || this.name(id); }
  private habitSuggestion() {
    const habit = this.habits?.habit, note = this.habitNote ? html`<small role="status">${this.habitNote}</small>` : nothing;
    if (!habit) return this.habitNote ? html`<div class="live glass habit"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Suggestion Nexus')}</b>${note}</div></div>` : nothing;
    const pill = (label: string, reply: 'scene' | 'routine' | 'no') => html`<button class="pill" ?disabled=${this.habitBusy} @click=${() => void this.takeHabit(reply)}>${label}</button>`;
    return html`<div class="live glass habit"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Suggestion Nexus')}</b><small>${habitSentence(habit, this.habitPlace())}</small>${note}
      <div class="houses wrap">${pill(tr('Créer l’ambiance'), 'scene')}${pill(habit.days === 'week' ? tr('La lancer en semaine') : habit.days === 'weekend' ? tr('La lancer le week-end') : tr('La lancer chaque jour'), 'routine')}${pill(tr('Non merci'), 'no')}</div></div></div>`;
  }
  /** In the routines: whether Nexus watches the habits, and what it noted erased on demand. */
  private habitSettings() {
    const view = this.habits, hass = this.hass;
    if (!view || !hass) return nothing;
    const send = (ask: Promise<HabitsView | undefined>, done = '') => { this.habitsErase = false; ask.then(next => { this.habits = next; if (done) this.sayHabit(done); }).catch(() => this.sayHabit(tr('Le réglage n’a pas pu être changé.'))).finally(() => this.requestUpdate()); };
    const label = tr('Proposer des ambiances d’après nos habitudes');
    return html`<div class="rlab">${tr('Habitudes')}</div><div class="sg"><div class="rw"><span class="ib">${mpIcon('sparkle', 16)}</span><div style="flex:1"><b style="white-space:normal">${label}</b><small style="white-space:normal">${tr('Nexus note les lumières et les volets réglés à la main. Tout reste dans Home Assistant ; désactiver efface ces notes.')}</small></div>
      <button class="end" role="switch" aria-checked=${view.enabled} aria-label=${label} @click=${() => send(enableHabits(hass, !view.enabled))}><span class=${`tgl ${view.enabled ? '' : 'off'}`}></span></button></div></div>
      ${view.enabled ? html`<div class="houses"><button class="pill" @click=${() => { if (this.habitsErase) send(forgetHabits(hass), tr('Les notes sont effacées.')); else { this.habitsErase = true; this.requestUpdate(); } }}>${this.habitsErase ? tr('Confirmer l’effacement') : tr('Effacer ce qui a été noté')}</button></div>` : nothing}
      ${this.habitNote ? html`<p class="note info" role="status">${this.habitNote}</p>` : nothing}`;
  }
  private comfortSuggestion() {
    const suggestion = comfortSuggestions(this.placedAll.map(p => p.room), this.hass?.states ?? {}).find(s => !this.ignoredSuggestions.includes(s.key));
    if (!suggestion) return nothing;
    const explanation = suggestion.action === 'heating' ? tr('{window} est ouverte depuis au moins 20 minutes ; {climate} chauffe dans la même pièce.', { window: this.name(suggestion.window), climate: this.name(suggestion.climate) }) : tr('{window} est ouverte depuis au moins 20 minutes ; {climate} refroidit dans la même pièce.', { window: this.name(suggestion.window), climate: this.name(suggestion.climate) });
    return html`<div class="live glass"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Suggestion Nexus')} · ${suggestion.room}</b><small>${explanation}</small><div class="houses"><button class="pill" @click=${() => this.openThermostat(suggestion.climate)}>${tr('Vérifier le climat')}</button><button class="pill" @click=${() => { this.ignoredSuggestions = [...this.ignoredSuggestions, suggestion.key].slice(-100); try { localStorage.setItem('mp-nexus.suggestions.dismissed', JSON.stringify(this.ignoredSuggestions)); } catch { /* Dismissed until this page closes. */ } this.requestUpdate(); }}>${this.layout === 'phone' ? tr('Masquer') : tr('Masquer cette suggestion')}</button></div></div></div>`;
  }
  private noPlan() {
    return html`<p class="empty">${tr('Ajoutez votre plan dans Studio → Plan 3D.')}${this.hass?.user?.is_admin ? html` <a style="color:var(--accent)" href="/mp-glass-settings">${tr('Ouvrir le Studio')}</a>` : nothing}</p>`;
  }
  /** What is going on at home right now: what plays, what heats or cools, what stands open, the weather. */
  private now(where = 'side') {
    const states = this.hass?.states ?? {};
    const playing = this.media.filter(id => mediaPlaying(states[id]));
    const running = Object.values(states).filter(s => s.entity_id.startsWith('climate.') && available(s) && ['heating', 'cooling', 'drying', 'fan'].includes(String(s.attributes.hvac_action ?? '')));
    const access = this.entrances, open = [...access.open, ...access.locks];
    const observed = Object.values(states).filter(s => /^(light|switch|cover|climate|binary_sensor|lock|media_player|alarm_control_panel)\./.test(s.entity_id) && !this.setAside.has(s.entity_id));
    const incomplete = !observed.length || access.unknown.length || this.placedAll.some(p => roomEntityIds(p.room).some(id => !states[id])) || observed.some(s => !available(s) || (s.entity_id.startsWith('cover.') && coverOpen(s) === undefined));
    const weather = Object.values(states).find(s => s.entity_id.startsWith('weather.') && available(s));
    const quiet = !playing.length && !running.length && !open.length && !observed.some(s => s.entity_id.startsWith('alarm_control_panel.') && s.state === 'triggered') && !this.alerts.some(a => a.level === 'alarm');
    return html`<section class=${`${where} panel card glass`}>
      ${this.head(tr('En ce moment'), new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()), this.onStage ? html`<button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${() => { this.nowOpen = false; this.requestUpdate(); }}>${mpIcon('close', 16)}</button>` : nothing)}
      <div class="body">
        ${open.length ? html`<div class="rlab">${tr('À surveiller')}</div><div class="sg">${open.map(id => html`<button class="rw" @click=${() => { this.detail = id; }}><span class="ib" style="color:#ffb4b4">${mpIcon(entityIcon(id, states[id]), 16)}</span><div><b>${this.name(id)}</b><small>${stateLabel(id, states[id])}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`)}</div>` : nothing}
        ${this.whoRow()}
        ${weather ? html`<button class="live glass" aria-label=${tr('Météo')} @click=${() => { this.detail = weather.entity_id; }}><span class="ib">${mpIcon(weatherIcon(weather.state), 18)}</span><div><b>${finite(weather.attributes.temperature) === undefined ? weather.state : `${this.format(finite(weather.attributes.temperature)!)} ${String(weather.attributes.temperature_unit ?? '°')}`}</b><small>${[tr('Météo'), weatherName(weather.state)].join(' · ')}</small></div></button>` : nothing}
        ${playingGroups(playing, states, id => this.roomOf(id)).map(group => this.nowPlayingRow(group))}
        ${running.map(s => html`<button class="live glass" @click=${() => this.openThermostat(s.entity_id)}><span class="ib">${mpIcon(entityIcon(s.entity_id, s), 18)}</span><div><b>${this.name(s.entity_id)}</b><small>${stateLabel(s.entity_id, s)} · ${stateDetail(s.entity_id, s)}</small></div></button>`)}
        ${quiet ? html`<p class="empty">${incomplete ? tr('États incomplets') : tr('Tout est calme à la maison.')}</p>` : nothing}
      </div>
    </section>`;
  }
  private mediaImage(value: unknown, eager = false) {
    const url = displayMediaImage(value);
    if (!url) return nothing;
    const protectedPath = this.protectedArt(url);
    const cached = protectedPath ? this.protectedImages.get(url) : undefined;
    return html`<img class="media-image" src=${protectedPath ? cached ?? nothing : url} data-auth-src=${protectedPath && !cached ? url : nothing} alt="" loading=${eager ? 'eager' : 'lazy'} decoding="async" @error=${(e: Event) => { (e.currentTarget as HTMLImageElement).hidden = true; }} @load=${(e: Event) => { (e.currentTarget as HTMLImageElement).hidden = false; }}>`;
  }
  private observeProtectedImages() {
    const images = this.renderRoot.querySelectorAll<HTMLImageElement>('img[data-auth-src]');
    if (!images.length || !this.hass?.fetchWithAuth) return;
    if (!this.imageObserver && typeof IntersectionObserver !== 'undefined') this.imageObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const image = entry.target as HTMLImageElement, path = image.dataset.authSrc;
        this.imageObserver?.unobserve(image);
        if (path) void this.loadProtectedImage(path).then(url => { if (url && image.isConnected && image.dataset.authSrc === path) image.src = url; });
      }
    }, { rootMargin: '180px' });
    for (const image of images) {
      const path = image.dataset.authSrc;
      if (!path || image.dataset.authObserved === path) continue;
      image.dataset.authObserved = path;
      if (this.imageObserver) this.imageObserver.observe(image);
      else void this.loadProtectedImage(path).then(url => { if (url && image.isConnected && image.dataset.authSrc === path) image.src = url; });
    }
  }
  private loadProtectedImage(path: string): Promise<string | undefined> {
    const cached = this.protectedImages.get(path);
    if (cached) return Promise.resolve(cached);
    const pending = this.protectedImageRequests.get(path);
    if (pending) return pending;
    const hass = this.hass, connection = hass?.connection;
    const request = hass?.fetchWithAuth?.(path).then(async response => {
      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) return undefined;
      const blob = await response.blob();
      if (blob.size > 10_000_000 || !this.isConnected || this.hass?.connection !== connection) return undefined;
      const url = URL.createObjectURL(blob);
      this.protectedImages.set(path, url);
      if (this.protectedImages.size > 240) {
        const oldest = this.protectedImages.keys().next().value;
        if (oldest) { URL.revokeObjectURL(this.protectedImages.get(oldest)!); this.protectedImages.delete(oldest); }
      }
      return url;
    }).catch(() => undefined).finally(() => { this.protectedImageRequests.delete(path); });
    if (!request) return Promise.resolve(undefined);
    this.protectedImageRequests.set(path, request);
    return request;
  }
  /** Shows a player on the Multimédia page, on its Lecture face. */
  private openPlayer(id: string) {
    this.player = mediaPlayer = id;
    this.mediaTab = mediaTab = 'play';
    this.go('media');
  }
  /** What the television plays has no cover: a soundbar on the TV input, or a TV without artwork, shows a screen instead. */
  private tvArtwork(state?: HAState) {
    return (mediaTvInput(state) || mediaIsTv(state) && mediaOn(state)) && !displayMediaImage(state?.attributes.entity_picture);
  }
  private tvScreen(size: number) {
    return html`<svg class="tv-glyph" width=${size} height=${size} viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="mp-tv-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd0ff"/><stop offset=".55" stop-color="#4f7dff"/><stop offset="1" stop-color="#a05cff"/></linearGradient></defs>
      <rect x="5" y="9" width="38" height="25" rx="4" fill="#0b1328" stroke="rgba(255,255,255,.85)" stroke-width="2"/><rect x="8.5" y="12.5" width="31" height="18" rx="2" fill="url(#mp-tv-screen)" opacity=".92"/>
      <path d="M8.5 22c6-6 14-8.5 31-8" stroke="rgba(255,255,255,.35)" stroke-width="1.6" fill="none"/><path d="M21 17.5v8l6.5-4z" fill="#fff"/>
      <path d="M17 40h14M24 34v6" stroke="rgba(255,255,255,.85)" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  private nowPlayingRow(group: PlayingGroup) {
    const id = group.primary, state = this.state(id), tv = this.tvArtwork(state), room = this.roomOf(id) ?? '';
    const members = [id, ...group.ids.filter(other => other !== id)], rooms = [...new Set(members.map(other => this.roomOf(other) ?? ''))];
    const where = members.length < 2 ? this.name(id) : rooms.length === 1 && room ? `${room} · ${members.map(other => this.name(other, room)).join(' + ')}` : rooms.every(Boolean) ? rooms.join(' + ') : members.map(other => this.name(other)).join(' + ');
    const cover = group.ids.map(other => this.state(other)?.attributes.entity_picture).find(Boolean) ?? state?.attributes.entity_picture;
    return html`<div class="live glass player-card" role="link" tabindex="0" aria-label=${`${tr('Multimédia')} · ${this.playerLabel(id)}`} @click=${(e: Event) => { if (!(e.target as HTMLElement).closest('button')) this.openPlayer(id); }} @keydown=${(e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); this.openPlayer(id); } }}><span class=${`art ${tv ? 'tv' : ''}`}>${tv ? this.tvScreen(30) : this.mediaImage(cover)}</span><div><b>${group.title || nowPlaying(state) || this.name(id)}</b><small>${where}</small></div>
      <span class="rgt" style="margin-left:auto;display:flex;gap:4px">${canMedia(state, 'pause') ? html`<button class="ib" aria-label=${tr('Pause')} @click=${() => this.call('media_player', 'media_play_pause', { entity_id: id })}>${mpIcon('pause', 16)}</button>` : nothing}${canMedia(state, 'next_track') ? html`<button class="ib" aria-label=${tr('Suivant')} @click=${() => this.call('media_player', 'media_next_track', { entity_id: id })}>${mpIcon('next', 16)}</button>` : nothing}</span></div>`;
  }

  // ——— Lights ———
  private lightsMain() {
    const lights = this.lightsIn([...new Set([...this.entities, ...this.placedAll.flatMap(p => roomEntityIds(p.room))])]), lit = lights.filter(id => this.on(id));
    const placedIds = new Set<string>();
    const groups = this.placedAll.map(p => {
      const ids = lights.filter(id => roomEntityIds(p.room).includes(id) && !placedIds.has(id));
      ids.forEach(id => placedIds.add(id));
      return { ...p, ids };
    }).filter(g => g.ids.length);
    const rest = lights.filter(id => !placedIds.has(id)), several = (this.spatial?.floors.length ?? 0) > 1;
    const group = (key: string, title: string, sub: string, ids: string[], room = '') => {
      const usable = ids.filter(id => available(this.state(id))), on = usable.some(id => this.on(id));
      const label = usable.length === ids.length ? sub : [sub, countText(tally(ids, this.hass?.states ?? {}), 'lights')].filter(Boolean).join(' · ');
      return html`<div class="rh" data-room=${key}><b>${title}</b><small>${label}</small><button class="end" role="switch" ?disabled=${!usable.length} aria-checked=${on} aria-label=${title} @click=${() => this.call('light', on ? 'turn_off' : 'turn_on', { entity_id: usable })}><span class=${`tgl ${on ? '' : 'off'}`}></span></button></div>
        <div class="tgrid">${ids.map(id => this.tile(id, room))}</div>`;
    };
    return html`<section class="main panel card glass">
      ${this.head(this.appearance.sectionTitle && this.appearance.sectionTitle !== 'Lumières' ? this.appearance.sectionTitle : tr('Lumières'), countText(tally(lights, this.hass?.states ?? {}), 'lights'), html`<button class="pill" ?disabled=${!lit.length} @click=${() => this.allOff(lights)}>${mpIcon('power', 14)}${tr('Tout éteindre')}</button>`)}
      <div class="body">
        ${this.appearance.sectionSubtitle && this.appearance.sectionSubtitle !== 'Contrôle rapide de tous les éclairages détectés' ? html`<span class="muted">${this.appearance.sectionSubtitle}</span>` : nothing}
        ${lights.length ? nothing : html`<p class="empty">${tr('Aucune lumière détectée pour le moment.')}</p>`}
        ${groups.map(g => group(g.room.id, g.room.name, several ? g.floor.name : tr('Pièce'), g.ids, g.room.name))}
        ${rest.length ? group('outside-plan', tr('Hors du plan'), '', rest) : nothing}
      </div>
    </section>`;
  }
  /** Every room of the plan, all houses together: a light belongs to its room whatever house the plan shows. */
  private get placedAll(): PlacedRoom[] {
    const spatial = this.spatial;
    if (!spatial) return NO_ROOMS;
    const aside = this.setAside, tongue = language(), kept = this.placedKept;
    if (kept?.spatial === spatial && kept.origin === this.spatialOrigin && kept.aside === aside && kept.tongue === tongue) return kept.placed;
    const plan = withoutHidden(this.spatialOrigin === 'project' ? spatial : trPlan(spatial, this.spatialOrigin === 'example'), aside);
    const placed = plan.floors.flatMap(floor => floor.rooms.map(room => ({ room, floor }))), rooms = new Map<string, PlacedRoom>();
    for (const p of placed) for (const id of roomEntityIds(p.room)) if (!rooms.has(id)) rooms.set(id, p);
    this.placedKept = { spatial, origin: this.spatialOrigin, aside, tongue, placed, rooms };
    return placed;
  }
  /** The rooms of the plan and where each device stands, kept until the plan, the language or what is set aside changes. */
  private placedKept?: { spatial: SpatialPlan; origin?: string; aside: ReadonlySet<string>; tongue: Language; placed: PlacedRoom[]; rooms: Map<string, PlacedRoom> };
  private placeOf(id: string) { return this.placedAll.length ? this.placedKept?.rooms.get(id) : undefined; }

  // ——— Rooms ———
  private roomBadges(room: SpatialRoom) {
    const ids = roomEntityIds(room).filter(id => this.state(id)), states = this.hass?.states ?? {};
    const lights = this.lightsIn(ids), lit = lights.filter(id => this.on(id)).length, temperature = this.temperature(room);
    const open = ids.filter(id => id.startsWith('binary_sensor.') && contactSensor(states[id]) && states[id]!.state === 'on').length;
    const playing = ids.filter(id => id.startsWith('media_player.') && mediaOn(states[id]));
    const positions = ids.filter(id => id.startsWith('cover.')).map(id => coverPosition(states[id])).filter((v): v is number => v !== undefined);
    const quiet = !lit && !temperature && !open && !playing.length && !positions.length;
    return { lit, lights, html: html`${lit ? html`<span class="w">${tr('{n} lumière|{n} lumières', { n: lit })}</span>` : nothing}${temperature ? html`<span>${this.format(temperature.value)}°</span>` : nothing}${open ? html`<span class="a">${tr('{n} ouverture|{n} ouvertures', { n: open })}</span>` : nothing}${positions.length ? html`<span>${tr('Volets')} ${tr('{n} %', { n: this.format(positions.reduce((a, b) => a + b, 0) / positions.length, 0) })}</span>` : nothing}${playing.length ? html`<span>${playing.some(id => mediaIsTv(states[id])) ? tr('TV') : tr('Musique')}</span>` : nothing}${quiet ? html`<span class="q">${ids.length ? tr('{n} équipement|{n} équipements', { n: ids.length }) : tr('Aucun équipement')}</span>` : nothing}` };
  }
  private roomsMain() {
    const plan = this.plan, floors = plan?.floors ?? [];
    const placed = ordered(this.placed.filter(p => !this.floorFilter || p.floor.id === this.floorFilter), this.daily.order.rooms, p => p.room.id);
    const onPlan = new Set(this.placedAll.map(p => p.room.areaId).filter(Boolean));
    const others = this.areas.filter(a => !onPlan.has(a.id));
    const open = (p: PlacedRoom) => { const path = this.areaPath(p.room.areaId); if (path) this.go(path); else this.room = p.room.id; };
    const roomTile = (p: PlacedRoom) => {
      const badges = this.roomBadges(p.room), name = p.room.name;
      if (this.arranging) return html`<div class=${`rm arr ${this.drag?.key === 'rooms' && this.drag.id === p.room.id ? 'dragging' : ''}`} data-arr=${p.room.id} data-key="rooms" @pointerdown=${this.dragStart} @pointermove=${this.dragMove} @pointerup=${this.dragEnd} @pointercancel=${this.dragEnd}><div class="tap"><span class="nm">${mpIcon(roomIcon(name), 18)}<b>${name}</b></span><div class="bd"><span class="q">${tr('Glissez pour déplacer')}</span></div></div></div>`;
      return html`<div class=${`rm ${badges.lit ? 'lit' : ''}`}><button class="tap" @click=${() => open(p)}><span class="nm">${mpIcon(roomIcon(name), 18)}<b>${name}</b></span><div class="bd">${badges.html}</div></button>
        ${badges.lights.length ? html`<button class=${`pw ${badges.lit ? 'on' : ''}`} role="switch" aria-checked=${badges.lit > 0} aria-label=${tr('Lumières · {name}', { name })} title=${badges.lit ? tr('Éteindre les lumières') : tr('Allumer les lumières')} @click=${() => this.call('light', badges.lit ? 'turn_off' : 'turn_on', { entity_id: badges.lit ? badges.lights.filter(id => this.on(id)) : badges.lights })}>${mpIcon('bulb', 17)}</button>` : nothing}</div>`;
    };
    return html`<section class="main panel card glass">
      ${this.head(tr('Pièces'), [tr('{n} pièce|{n} pièces', { n: this.placed.length + others.length }), floors.length > 1 ? tr('{n} niveau|{n} niveaux', { n: floors.length }) : ''].filter(Boolean).join(' · '), placed.length > 1 ? this.arrangeButton() : nothing)}
      <div class="body">
        ${this.layout === 'phone' && plan ? this.banner(210, this.viewer({ key: 'rooms', quiet: true })) : nothing}
        ${this.houseButtons()}
        ${floors.length > 1 ? html`<div class="houses" role="group" aria-label=${tr('Niveau affiché')}><button class="pill" aria-pressed=${!this.floorFilter} @click=${() => { this.floorFilter = ''; }}>${tr('Tous')}</button>${floors.map(f => html`<button class="pill" aria-pressed=${this.floorFilter === f.id} @click=${() => { this.floorFilter = f.id; }}>${f.name}</button>`)}</div>` : nothing}
        ${placed.length || others.length ? nothing : html`<p class="empty">${tr('Aucune pièce détectée. Créez des zones dans Home Assistant, puis ouvrez le Studio pour analyser votre installation.')}</p>`}
        <div class="rgrid">
          ${placed.map(roomTile)}
          ${this.floorFilter ? nothing : others.map(a => html`<a class="rm" href=${this.route(`area-${a.id}`)}><b>${a.name}</b><div class="bd"><span>${tr('{n} équipement|{n} équipements', { n: a.deviceCount })}</span></div></a>`)}
          ${this.inventory && !this.floorFilter ? html`<a class="rm" href=${this.route('inventory')}><span style="display:flex;align-items:center;gap:8px">${mpIcon('scan', 18)}<b>${this.inventory.title}</b></span><div class="bd"><span>${tr('{n} équipement|{n} équipements', { n: this.inventory.count })}</span></div></a>` : nothing}
        </div>
      </div>
    </section>`;
  }

  // ——— One room ———
  private get area() { return this.areas.find(a => `area-${a.id}` === this.path); }
  private get areaRoom() { const id = this.area?.id; return id ? this.placed.find(p => p.room.areaId === id) ?? this.placedAll.find(p => p.room.areaId === id) : undefined; }
  private areaMain() {
    const area = this.area, placed = this.areaRoom, room = placed?.room;
    const ids = [...new Set([...this.entities, ...(room ? roomEntityIds(room) : [])])].filter(id => this.state(id));
    return this.roomSheet(room?.name ?? area?.name ?? this.viewTitle, ids, placed, 'rooms', `area:${area?.id ?? ''}`);
  }
  /** One room in full: what it reads, what to do at once, then every device by kind. */
  private roomSheet(name: string, ids: string[], placed: PlacedRoom | undefined, back: string | (() => void), key: string) {
    const room = placed?.room, states = this.hass?.states ?? {};
    const of = (test: (id: string) => boolean) => ids.filter(test);
    const lights = of(id => domainOf(id) === 'light'), covers = of(id => domainOf(id) === 'cover');
    const openings = of(id => kindOf(id, this.state(id)) === 'opening'), climate = of(id => domainOf(id) === 'climate'), media = of(id => domainOf(id) === 'media_player');
    const shown = new Set([...lights, ...covers, ...openings, ...climate, ...media]);
    const readings = of(id => ['temperature', 'humidity', 'motion'].includes(kindOf(id, this.state(id))));
    const others = ids.filter(id => !shown.has(id) && !readings.includes(id));
    const lit = lights.filter(id => this.on(id)).length;
    const pills = html`<div class="stat">${readings.map(id => html`<button class="pill" @click=${() => { this.detail = id; }}>${mpIcon(entityIcon(id, this.state(id)), 13)}${stateLabel(id, this.state(id))}</button>`)}</div>`;
    const section = (part: string, icon: MPIconName, title: string, sub: string, list: string[], extra: TemplateResult | typeof nothing = nothing, more?: SubPanel) => { const sorted = ordered(list, this.daily.order[`${key}:${part}`], id => id); return list.length ? html`<div class="secg">${mpIcon(icon, 17)}<b>${title}</b><small>${sub}</small>${more ? html`<button class="more" @click=${() => { this.sub = more; }}>${tr('Voir tout')}</button>` : nothing}</div>${extra}<div class="tgrid">${sorted.map(id => this.tile(id, name, `${key}:${part}`))}</div>` : nothing; };
    const positions = covers.filter(id => coverPosition(this.state(id)) !== undefined).map(id => coverPosition(this.state(id))!);
    const coverActions = covers.length ? html`<div class="acts"><button class="btn" @click=${() => this.call('cover', 'open_cover', { entity_id: covers })}>${tr('Ouvrir')}</button><button class="btn" @click=${() => this.call('cover', 'set_cover_position', { entity_id: covers, position: 50 })}>${tr('Mi-ombre')}</button><button class="btn" @click=${() => this.call('cover', 'close_cover', { entity_id: covers })}>${tr('Fermer')}</button></div>` : nothing;
    const busy = lit > 0 || media.some(id => mediaPlaying(this.state(id)));
    // The scenes of this room: those that only touch its devices.
    const inside = new Set(ids), scenes = Object.values(states).filter(s => s.entity_id.startsWith('scene.') && s.state !== 'unavailable' && Array.isArray(s.attributes.entity_id) && s.attributes.entity_id.length > 0 && (s.attributes.entity_id as unknown[]).every(id => typeof id === 'string' && inside.has(id)));
    const quick = html`<div class="houses wrap quick">
      ${lights.length ? html`<button class=${`btn ${lit ? 'lit' : ''}`} @click=${() => this.call('light', lit ? 'turn_off' : 'turn_on', { entity_id: lit ? lights.filter(id => this.on(id)) : lights })}>${mpIcon(lit ? 'power' : 'bulb', 16)}${lit ? tr('Tout éteindre') : tr('Tout allumer')}</button>` : nothing}
      ${scenes.map(s => html`<button class="btn" @click=${() => this.call('scene', 'turn_on', { entity_id: s.entity_id })}>${mpIcon(sceneIcon(s), 16)}${String(s.attributes.friendly_name ?? s.entity_id)}</button>`)}
    </div>`;
    return html`<section class="main panel card glass">
      ${this.head(name, placed && (this.plan?.floors.length ?? 0) > 1 ? placed.floor.name : tr('Pièce'), ids.length > 1 ? this.arrangeButton() : nothing, back)}
      <div class="body">
        ${this.layout === 'phone' && room && this.plan ? this.banner(200, this.viewer({ key: 'area', focus: room.id, quiet: true })) : nothing}
        ${readings.length ? pills : nothing}
        ${lights.length || scenes.length ? quick : nothing}
        ${section('lights', 'bulb', tr('Lumières'), tr('{n} sur {total}', { n: lit, total: lights.length }), lights)}
        ${section('covers', 'shutter', tr('Ouvrants'), positions.length ? tr('{n} % ouvert', { n: this.format(positions.reduce((a, b) => a + b, 0) / positions.length, 0) }) : '', [...covers, ...openings], coverActions, covers.length && room ? { type: 'covers', id: room.id } : undefined)}
        ${section('climate', 'thermo', tr('Climat'), '', climate)}
        ${section('media', 'music', tr('Multimédia'), '', media)}
        ${section('others', 'dots', tr('Autres équipements'), '', others)}
        ${ids.length ? nothing : html`<p class="empty">${tr('Aucun équipement dans cette pièce pour le moment.')}</p>`}
        ${busy ? html`<button class="btn gold" @click=${() => { this.allOff(ids); const on = media.filter(id => mediaPlaying(this.state(id)) && canMedia(this.state(id), 'pause')); if (on.length) this.call('media_player', 'media_pause', { entity_id: on }); }}>${mpIcon('power', 16)}${tr('Quitter la pièce')}</button>` : nothing}
      </div>
    </section>`;
  }

  // ——— Multimédia ———
  private get players() {
    const musicAssistant = Object.keys(this.hass?.states ?? {}).filter(id => id.startsWith('media_player.') && this.isMusicAssistantPlayer(id));
    return [...new Set([...this.media, ...this.visible(musicAssistant), ...this.musicFor ? [this.musicFor] : []])].filter(id => this.state(id));
  }
  private get currentPlayer() {
    const players = this.players, states = this.hass?.states ?? {};
    return players.find(id => id === this.player) ?? players.find(id => mediaPlaying(states[id])) ?? players.find(id => mediaOn(states[id])) ?? players[0];
  }
  /** Where the house listens: each player alone, or the rooms that play together counted as one. */
  private get zones() { return zonesOf(this.hass?.states ?? {}, this.players); }
  /** A zone named by its rooms: « Salon + Cuisine », or « Salon + 2 » when it holds more. */
  private zoneLabel(zone: Zone) {
    const names = zone.members.map(p => this.playerLabel(p));
    return names.length > 2 ? `${names[0]} + ${names.length - 1}` : names.join(' + ');
  }
  /** The volume of each speaker of a zone that takes one. */
  private zoneLevels(zone: Zone): Record<string, number> {
    const states = this.hass?.states ?? {};
    return Object.fromEntries(zone.members.filter(p => mediaVolume(states[p]) !== undefined && canMedia(states[p], 'volume_set')).map(p => [p, mediaVolume(states[p])!]));
  }
  private setZoneVolume(levels: Record<string, number>, target: number) {
    for (const [player, level] of Object.entries(shiftVolumes(levels, target))) void this.mediaCall('volume_set', { entity_id: player, volume_level: level / 100 });
  }
  /** Shows another player: what was being browsed or searched belonged to the one before. */
  private selectPlayer(id: string) {
    this.player = mediaPlayer = id;
    this.browsing = undefined; this.mediaResults = undefined; this.browseRequest++; this.mediaSearchRequest++; this.remotePointer = undefined;
    this.requestUpdate();
  }
  /** The zones of the house on one line, on every face of the page: first where to listen, then what. */
  private zoneBar(zones: Zone[], id: string) {
    const states = this.hass?.states ?? {};
    return html`<div class="zones" role="group" aria-label=${tr('Lecteurs')}>${zones.map(zone => {
      const lead = zone.members.find(p => mediaPlaying(states[p])) ?? zone.leader, state = states[lead], on = zone.members.includes(id);
      const art = mediaOn(state) && !this.tvArtwork(state) ? zone.members.map(p => states[p]?.attributes.entity_picture).find(Boolean) : undefined;
      return html`<button class="zone" aria-pressed=${on} @click=${() => this.selectPlayer(zone.leader)}>
        <span class="za">${mpIcon(entityIcon(zone.leader, states[zone.leader]), 17)}${art ? this.mediaImage(art) : nothing}${zone.members.length > 1 ? html`<i>${zone.members.length}</i>` : nothing}</span>
        <span class="zt"><b>${this.zoneLabel(zone)}</b><small>${nowPlaying(state) || stateLabel(lead, state)}</small></span>
        ${mediaPlaying(state) ? html`<i class="eq"></i>` : nothing}</button>`;
    })}</div>`;
  }
  /** A player named by its room, and by its own name too when the room holds several. */
  private playerLabel(id: string) {
    const room = this.roomOf(id);
    if (!room) return this.name(id);
    return this.players.filter(p => this.roomOf(p) === room).length > 1 ? `${room} · ${this.name(id, room)}` : room;
  }
  /** The room of the plan a device sits in, by its name. */
  private roomOf(id: string) { return this.placeOf(id)?.room.name; }
  private mediaTabs(id: string): MediaTab[] {
    const state = this.state(id), tv = mediaIsTv(state) || Object.keys(remoteRoutes(this.hass, id)).length > 0;
    return ['play', 'foryou', ...(this.players.length > 1 ? ['rooms' as const] : []), ...(tv ? ['remote' as const] : [])];
  }
  private mediaMain() {
    const id = this.currentPlayer, state = id ? this.state(id) : undefined;
    if (!id) return html`<section class="main panel card glass">${this.head(tr('Multimédia'))}<div class="body">${this.hass?.user?.is_admin && this.engine !== undefined && this.engine !== 'error' && (this.engine === 'loading' || this.engine.phase !== 'unsupported') ? nothing : html`<p class="empty">${tr('Aucun lecteur multimédia détecté pour le moment.')}</p>`}${this.musicSetup()}</div></section>`;
    const tabs = this.mediaTabs(id), tab = tabs.includes(this.mediaTab) ? this.mediaTab : 'play', zones = this.zones;
    const media = (service: string, data: Record<string, unknown> = {}) => void this.mediaCall(service, { entity_id: id, ...data });
    const power = mediaOn(state) && canMedia(state, 'turn_off') ? html`<button class="ib" aria-label=${tr('Éteindre')} title=${tr('Éteindre')} @click=${() => media('turn_off')}>${mpIcon('power', 16)}</button>`
      : !mediaOn(state) && canMedia(state, 'turn_on') ? html`<button class="ib" aria-label=${tr('Allumer')} title=${tr('Allumer')} @click=${() => media('turn_on')}>${mpIcon('power', 16)}</button>` : nothing;
    return html`<section class="main panel card glass">
      ${this.head(this.zoneLabel(zoneOf(zones, id) ?? { leader: id, members: [id] }), tr('Multimédia'), html`${power}<button class="ib" aria-label=${tr('Détails')} title=${tr('Détails')} @click=${() => { this.detail = id; }}>${mpIcon('dots', 16)}</button>`)}
      <div class="body">
        ${zones.length > 1 ? this.zoneBar(zones, id) : nothing}
        ${tabs.length > 1 ? html`<div class="layers mtabs" role="tablist" aria-label=${tr('Multimédia')}>${tabs.map(t => html`<button role="tab" aria-selected=${t === tab} aria-pressed=${t === tab} @click=${() => { this.remotePointer = undefined; if (this.mediaTab === 'foryou' && t !== 'foryou') { this.browseRequest++; this.mediaSearchRequest++; this.browsing = undefined; this.mediaResults = undefined; } this.mediaTab = t; mediaTab = t; }}>${mpIcon(MEDIA_TABS[t].icon, 15)}<span>${tr(MEDIA_TABS[t].label)}</span></button>`)}</div>` : nothing}
        ${tab === 'play' ? this.playing(id) : tab === 'foryou' ? this.forYou(id) : tab === 'rooms' ? this.speakers(id) : this.remote(id)}
        ${this.mediaNotice ? html`<p class="note" role="alert">${this.mediaNotice}</p>` : nothing}
      </div>
    </section>`;
  }
  /** The immersive player: the cover, the track, where it stands, and its commands. */
  private playing(id: string, home = false) {
    const states = this.hass?.states ?? {}, state = this.state(id), duration = finite(state?.attributes.media_duration), at = elapsed(state);
    const progress = at !== undefined && duration ? Math.min(100, at / duration * 100) : undefined;
    const muted = state?.attributes.is_volume_muted === true;
    const artist = String(state?.attributes.media_artist ?? state?.attributes.media_series_title ?? state?.attributes.media_album_name ?? '');
    const sourceName = String(state?.attributes.app_name ?? state?.attributes.source ?? '');
    const title = String(state?.attributes.media_title ?? '') || nowPlaying(state) || stateLabel(id, state);
    const media = (service: string, data: Record<string, unknown> = {}) => void this.mediaCall(service, { entity_id: id, ...data });
    const favoriteButton = musicAssistantFavoriteButton(this.hass, id), contentId = String(state?.attributes.media_content_id ?? title);
    const safeContentId = safeFavoriteContentId(contentId);
    const favorite: NexusFavorite = { key: `${id}|${contentId}|${title}`, title, artist, media_content_id: safeContentId ?? '', media_content_type: String(state?.attributes.media_content_type ?? 'music'), ...(safeFavoriteImage(state?.attributes.entity_picture, location.origin) ? { image: safeFavoriteImage(state?.attributes.entity_picture, location.origin) } : {}), source: String(state?.attributes.source ?? state?.attributes.app_name ?? ''), player: id };
    const saved = this.mediaFavorites.some(item => item.key === favorite.key);
    const shuffle = state?.attributes.shuffle === true, repeat = String(state?.attributes.repeat ?? 'off');
    const soundModes = Array.isArray(state?.attributes.sound_mode_list) ? (state!.attributes.sound_mode_list as unknown[]).map(String) : [];
    const seek = (e: Event) => {
      if (!duration || !canMedia(state, 'seek')) return;
      const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), x = (e as PointerEvent).clientX;
      if (box.width) media('media_seek', { seek_position: Math.round(Math.min(1, Math.max(0, (x - box.left) / box.width)) * duration) });
    };
    // Rooms that play together answer to one volume, like one speaker.
    const zone = zoneOf(this.zones, id) ?? { leader: id, members: [id] }, levels = this.zoneLevels(zone), grouped = Object.keys(levels).length > 1;
    const volume = grouped ? zoneVolume(Object.values(levels)) : mediaVolume(state);
    const canVolume = grouped || canMedia(state, 'volume_set'), mutable = zone.members.filter(p => canMedia(states[p], 'volume_mute'));
    const setVolume = (value: number) => grouped ? this.setZoneVolume(levels, value) : media('volume_set', { volume_level: value / 100 });
    return html`<div class="player">
      <div class=${`cover ${mediaPlaying(state) ? 'spin' : ''} ${this.tvArtwork(state) ? 'tv' : ''}`}>${this.tvArtwork(state) ? this.tvScreen(120) : this.mediaImage(state?.attributes.entity_picture, true)}</div>
      <div class="track"><div class="serif">${title}</div><div class="muted">${artist || stateLabel(id, state)}</div></div>
      ${sourceName ? html`<div class="playing-source">${this.mediaSourceBadge(sourceName)}<span>${sourceName}</span></div>` : nothing}
      <div class="player-actions">
        ${!home && this.players.length > 1 ? html`<button class="pill out" aria-label=${tr('Pièces et groupes')} title=${tr('Pièces et groupes')} @click=${() => { this.mediaTab = mediaTab = 'rooms'; }}>${mpIcon('speaker', 14)}<span class="ol">${this.zoneLabel(zone)}</span>${mpIcon('arrow', 12)}</button>` : nothing}
        ${this.isMusicAssistantPlayer(id) && favoriteButton ? html`<button class="pill favorite-current" ?disabled=${this.mediaReadOnlyGuest} aria-label=${tr('Ajouter le titre aux favoris Music Assistant')} title=${tr('Ajouter le titre aux favoris Music Assistant')} @click=${async () => { if (this.mediaReadOnlyGuest) return; try { await this.hass?.callService('button', 'press', { entity_id: favoriteButton }); this.mediaNotice = tr('Titre ajouté aux favoris Music Assistant.'); } catch { this.mediaNotice = tr('Impossible d’ajouter ce titre aux favoris Music Assistant.'); } }}>${mpIcon('heart', 14)}<span class="lb">${tr('Favoris Music Assistant')}</span></button>` : nothing}
        ${title && safeContentId ? html`<button class="pill favorite-current" aria-pressed=${saved} aria-label=${saved ? tr('Enregistré sur cet écran') : tr('Garder sur cet écran')} title=${saved ? tr('Enregistré sur cet écran') : tr('Garder sur cet écran')} @click=${() => this.favoriteItem(favorite)}>${mpIcon(saved ? 'check' : 'plus', 14)}<span class="lb">${saved ? tr('Enregistré sur cet écran') : tr('Garder sur cet écran')}</span></button>` : nothing}
      </div>
      ${progress === undefined ? nothing : html`<div class="seek"><div class=${`bar ${canMedia(state, 'seek') ? 'can' : ''}`} role=${canMedia(state, 'seek') ? 'slider' : 'progressbar'} tabindex=${canMedia(state, 'seek') ? 0 : -1} aria-label=${tr('Position')} aria-valuenow=${Math.round(progress)} aria-valuemin="0" aria-valuemax="100" aria-valuetext=${`${clockTime(at!)} / ${clockTime(duration!)}`} @click=${seek} @keydown=${(e: KeyboardEvent) => { if (!canMedia(state, 'seek') || duration === undefined) return; const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -5 : 0; if (delta || e.key === 'Home' || e.key === 'End') { e.preventDefault(); media('media_seek', { seek_position: e.key === 'Home' ? 0 : e.key === 'End' ? duration : Math.max(0, Math.min(duration, (at ?? 0) + delta)) }); } }}><i style=${`width:${progress}%`}></i></div>
        <div class="times"><span>${clockTime(at!)}</span><span>${clockTime(duration!)}</span></div></div>`}
      <div class="ctl">
        ${canMedia(state, 'shuffle_set') ? html`<button class="sm" aria-label=${tr('Aléatoire')} title=${tr('Aléatoire')} aria-pressed=${shuffle} @click=${() => media('shuffle_set', { shuffle: !shuffle })}>${mpIcon('shuffle', 19)}</button>` : html`<span class="sm"></span>`}
        <button aria-label=${tr('Précédent')} ?disabled=${!canMedia(state, 'previous_track')} @click=${() => media('media_previous_track')}>${mpIcon('previous', 22)}</button>
        <button class="play" aria-label=${mediaPlaying(state) ? tr('Pause') : tr('Lecture')} ?disabled=${!canMedia(state, 'pause') && !canMedia(state, 'play')} @click=${() => media('media_play_pause')}>${mpIcon(mediaPlaying(state) ? 'pause' : 'play', 26)}</button>
        <button aria-label=${tr('Suivant')} ?disabled=${!canMedia(state, 'next_track')} @click=${() => media('media_next_track')}>${mpIcon('next', 22)}</button>
        ${canMedia(state, 'repeat_set') ? html`<button class="sm" aria-label=${tr('Répéter')} title=${repeat === 'one' ? tr('Répéter ce titre') : tr('Répéter')} aria-pressed=${repeat !== 'off'} @click=${() => media('repeat_set', { repeat: nextRepeat(repeat) })}>${mpIcon('repeat', 19)}${repeat === 'one' ? html`<small class="one">1</small>` : nothing}</button>` : html`<span class="sm"></span>`}
      </div>
      ${volume !== undefined && canVolume ? html`<div class="vol">
        <button class="ib" aria-label=${muted ? tr('Rétablir le son') : tr('Couper le son')} title=${muted ? tr('Rétablir le son') : tr('Couper le son')} ?disabled=${!mutable.length} @click=${() => media('volume_mute', { entity_id: grouped ? mutable : id, is_volume_muted: !muted })}>${mpIcon(muted ? 'mute' : 'volume', 17)}</button>
        <input type="range" min="0" max="100" .value=${String(Math.round(volume))} aria-label=${grouped ? tr('Volume du groupe') : tr('Volume')} title=${grouped ? tr('Volume du groupe') : tr('Volume')} @change=${(e: Event) => setVolume(Number((e.target as HTMLInputElement).value))}>
        <span class="muted" style="font-size:13px;min-width:38px;text-align:right">${Math.round(volume)} %</span></div>` : nothing}
      ${soundModes.length && canMedia(state, 'select_sound_mode') ? html`<label class="vol">${mpIcon('sliders', 18)}<select aria-label=${tr('Mode sonore')} @change=${(e: Event) => media('select_sound_mode', { sound_mode: (e.target as HTMLSelectElement).value })}>${soundModes.map(m => html`<option .selected=${m === state?.attributes.sound_mode} value=${m}>${m}</option>`)}</select><span></span></label>` : nothing}
      ${!home && this.queue?.player === id && this.queue.next ? html`<div class="rlab">${tr('À suivre')}</div><div class="live glass"><span class="art">${this.mediaImage(this.queue.next.image)}</span><div><b>${this.queue.next.title}</b><small>${this.queue.next.artist}</small></div></div>` : nothing}
      ${!home && this.musicQueueData?.player === id && this.musicQueueData.items.length ? this.musicQueuePanel() : nothing}
    </div>`;
  }
  // ——— Music: the household engine, then the services connected to it ———
  private loadEngine(force = false) {
    const hass = this.hass;
    if (!hass?.user?.is_admin || (!force && this.engineConnection === hass.connection)) return;
    this.engineConnection = hass.connection;
    if (!this.engine) this.engine = 'loading';
    engineStatus(hass).then(status => {
      if (!status?.phase) throw new Error('no engine');
      const was = this.engine;
      this.engine = status;
      clearTimeout(this.engineTimer);
      if (status.phase === 'preparing') this.engineTimer = window.setTimeout(() => this.loadEngine(true), 3000);
      if (status.phase === 'ready' && (typeof was !== 'object' || was.phase !== 'ready')) { this.musicBridgeConnection = undefined; void this.loadMusicBridge(); }
      if (status.phase === 'ready' && status.ingress_entry && (!this.musicSources || this.musicSources === 'error')) void this.loadMusicSources();
    }).catch(() => { this.engine = 'error'; });
  }
  private musicSession() {
    const hass = this.hass, entry = typeof this.engine === 'object' ? this.engine.ingress_entry : null;
    if (!hass || !entry) return undefined;
    if (this.engineSession?.entry !== entry) { this.engineSession?.session.close(); this.engineSession = { entry, session: new MusicEngineSession(hass, entry, language()) }; }
    return this.engineSession.session;
  }
  private async loadMusicSources() {
    const session = this.musicSession();
    if (!session) return;
    if (!this.musicSources || this.musicSources === 'error') this.musicSources = 'loading';
    for (let attempt = 0; attempt < 3; attempt++) {
      try { const [providers, manifests] = await Promise.all([session.providers(), session.manifests()]); this.musicSources = { providers, manifests }; return; }
      // The first connection can race the ingress session cookie: start over on a fresh socket.
      catch { session.close(); await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1))); }
    }
    this.musicSources = 'error';
  }
  private async startMusicEngine() {
    const hass = this.hass;
    if (!hass) return;
    try { this.engine = await engineSetup(hass); } catch { this.engine = 'error'; return; }
    this.loadEngine(true);
  }
  private async connectService(service: MusicService, reconnect?: string) {
    const session = this.musicSession();
    if (!session) return;
    this.musicServicesOpen = false;
    this.musicFlow = { service, values: {}, busy: true, ...(reconnect ? { reconnect } : {}) };
    try { this.showFlowStep(await (reconnect ? session.reconfigure(reconnect) : session.setup(service.domain))); }
    catch { if (this.musicFlow?.service === service) this.musicFlow = { ...this.musicFlow, busy: false, error: tr('{name} ne répond pas pour le moment. Réessayez dans quelques instants.', { name: service.name }) }; }
  }
  private showFlowStep(step: FlowStep) {
    const flow = this.musicFlow;
    if (!flow) return;
    const same = flow.step?.flow_id === step.flow_id && flow.step.step_id === step.step_id && flow.step.type === step.type;
    this.musicFlow = { ...flow, step, values: step.type === 'form' && !same ? formDefaults(step.entries) : flow.values, busy: false, error: undefined };
    clearTimeout(this.flowTimer);
    // An outside page or a long wait ends on the server: MP Nexus looks again until the next step shows.
    if (step.type === 'external' || step.type === 'progress') this.flowTimer = window.setTimeout(() => void this.pollFlow(step.flow_id), 2000);
    if (step.type === 'finish') { void this.loadMusicSources(); this.musicItems = undefined; void this.loadMusicBridge(); }
  }
  private async pollFlow(flowId: string) {
    const session = this.musicSession(), flow = this.musicFlow;
    if (!session || flow?.step?.flow_id !== flowId) return;
    try { const step = await session.step(flowId); if (this.musicFlow?.step?.flow_id === flowId) this.showFlowStep(step); }
    catch {
      // A flow that ended is no longer on the server: its service is there if it succeeded.
      await this.loadMusicSources();
      const sources = this.musicSources, done = typeof sources === 'object' && sources.providers.some(p => p.domain === flow.service.domain);
      if (this.musicFlow?.step?.flow_id === flowId) this.musicFlow = done ? { ...this.musicFlow, step: { ...this.musicFlow.step, type: 'finish' } } : { ...this.musicFlow, busy: false, error: tr('La connexion à {name} n’a pas abouti. Réessayez.', { name: flow.service.name }) };
    }
  }
  private async submitFlow() {
    const session = this.musicSession(), flow = this.musicFlow;
    if (!session || !flow?.step || flow.busy) return;
    this.musicFlow = { ...flow, busy: true };
    try { this.showFlowStep(await session.submit(flow.step.flow_id, flow.values)); }
    catch { if (this.musicFlow) this.musicFlow = { ...this.musicFlow, busy: false, error: tr('La connexion à {name} n’a pas abouti. Réessayez.', { name: flow.service.name }) }; }
  }
  private closeFlow() {
    const flow = this.musicFlow;
    clearTimeout(this.flowTimer);
    if (flow?.step && !['finish', 'abort'].includes(flow.step.type)) void this.musicSession()?.abort(flow.step.flow_id).catch(() => undefined);
    this.musicFlow = undefined;
  }
  private serviceMark(service: Pick<MusicService, 'name'|'tone'|'glyph'>, size = 44) {
    const logo = serviceLogo(service);
    return html`<span class=${`svc-logo ${service.tone}`} style=${`--size:${size}px`}>${logo ? html`<img src=${logo} alt="">` : service.glyph ? service.glyph : mpIcon('music', Math.round(size / 2))}</span>`;
  }
  private serviceOf(provider: ProviderInstance): MusicService {
    const manifest = typeof this.musicSources === 'object' ? this.musicSources.manifests.find(m => m.domain === provider.domain) : undefined;
    return MUSIC_SERVICES.find(service => service.domain === provider.domain) ?? { domain: provider.domain, name: manifest?.name ?? provider.default_name ?? provider.domain, access: 'login', tone: 'other', glyph: '' };
  }
  /** The music block on top of "Pour vous", for administrators: switch the engine on, then connect and look after services. */
  private musicSetup() {
    if (!this.hass?.user?.is_admin) return nothing;
    const engine = this.engine;
    if (!engine || engine === 'loading') return nothing;
    if (engine === 'error') return html`<div class="music-setup glass"><p class="muted">${tr('MP Nexus ne parvient pas à joindre le moteur musical.')}</p><button class="btn" @click=${() => this.loadEngine(true)}>${tr('Réessayer')}</button></div>`;
    if (engine.phase === 'unsupported') return html`<div class="music-setup glass"><b>${tr('Musique')}</b><p class="muted">${tr('Cette installation de Home Assistant ne peut pas ajouter d’application. Installez Music Assistant à part, puis ajoutez son intégration : MP Nexus la reprendra automatiquement.')}</p><a class="btn" href="https://music-assistant.io/installation/" target="_blank" rel="noopener noreferrer">${tr('Guide d’installation')}</a></div>`;
    if (engine.phase === 'preparing') return this.enginePreparing(engine);
    if (engine.phase !== 'ready') return html`<div class="music-hero glass">
      <span class="svc-logo radio" style="--size:60px">${mpIcon('music', 28)}</span>
      <b class="serif">${tr('Votre musique, dans toute la maison')}</b>
      <p class="muted">${tr('Spotify, Deezer, Apple Music, radios… sur toutes vos enceintes, en quelques touches.')}</p>
      ${engine.phase === 'failed' ? html`<p class="note" role="alert">${tr('La préparation s’est arrêtée. Vérifiez la connexion Internet de Home Assistant, puis réessayez.')}</p>` : nothing}
      <button class="btn primary big" @click=${() => void this.startMusicEngine()}>${mpIcon('sparkle', 17)}${engine.phase === 'failed' ? tr('Réessayer') : tr('Activer la musique')}</button>
      <small class="muted">${tr('Gratuit · environ 1 minute · rien à configurer')}</small>
    </div>`;
    if (!engine.ingress_entry) return nothing;
    if (this.musicFlow) return this.musicFlowPanel(this.musicFlow);
    const sources = this.musicSources;
    if (!sources || sources === 'loading') return nothing;
    if (sources === 'error') return html`<div class="music-setup glass"><p class="muted">${tr('Les services de musique ne répondent pas pour le moment.')}</p><button class="btn" @click=${() => void this.loadMusicSources()}>${tr('Réessayer')}</button></div>`;
    const connected = connectedServices(sources.providers, sources.manifests);
    if (!connected.length || this.musicServicesOpen) return this.musicServiceGrid(connected);
    return html`<div class="sec"><b>${tr('Mes services')}</b><button @click=${() => { this.musicServicesOpen = true; }}>${tr('Ajouter')}</button></div>
      <div class="svc-rows">${connected.map(provider => {
        const service = this.serviceOf(provider), lost = provider.status === 'auth_required';
        return html`<div class=${`svc-row ${lost ? 'lost' : ''}`}>${this.serviceMark(service, 32)}<span><b>${provider.name || service.name}</b><small>${lost ? tr('Reconnexion nécessaire') : provider.status === 'loading' ? tr('Connexion…') : provider.last_error ? tr('Indisponible pour le moment') : tr('Connecté')}</small></span>
          ${lost ? html`<button class="btn gold sm" @click=${() => void this.connectService(service, provider.instance_id)}>${tr('Reconnecter')}</button>` : nothing}</div>`;
      })}</div>`;
  }
  private enginePreparing(engine: EngineStatus) {
    const order = ['repository', 'install', 'start', 'link', 'done'] as const, at = order.indexOf(engine.step ?? 'repository');
    const steps: [number, Parameters<typeof tr>[0], Parameters<typeof tr>[0]][] = [
      [1, 'Moteur musical installé', 'Music Assistant, géré par MP Nexus'],
      [2, 'Moteur démarré', 'Il trouve vos enceintes tout seul'],
      [3, 'Relié à Home Assistant', 'Automatiquement, sans jeton'],
    ];
    return html`<div class="music-setup glass"><b>${tr('Préparation de la musique')}</b>
      <p class="muted">${tr('MP Nexus installe et relie le moteur musical. Vous pouvez quitter cet écran.')}</p>
      ${steps.map(([index, title, detail]) => html`<div class=${`stp ${at > index ? 'ok' : at === index || (index === 1 && at === 0) ? 'run' : ''}`}><span class="o">${at > index ? mpIcon('check', 14) : nothing}</span><span><b>${tr(title)}</b><small>${tr(detail)}</small></span></div>`)}
      <div class="bar"><i style=${`width:${Math.round(Math.max(8, at / 4 * 100))}%`}></i></div>
    </div>`;
  }
  private musicServiceGrid(connected: ProviderInstance[]) {
    const has = new Set(connected.map(p => p.domain));
    const badge = (service: MusicService) => has.has(service.domain) ? tr('connecté') : service.access === 'free' ? tr('inclus') : service.access === 'oauth' ? tr('1 touche') : service.access === 'login' ? tr('e-mail') : tr('guidé');
    return html`<div class="sec"><b>${tr('Ajouter un service')}</b>${connected.length ? html`<button @click=${() => { this.musicServicesOpen = false; }}>${tr('Fermer')}</button>` : nothing}</div>
      <p class="muted svc-hint">${tr('Touchez votre service : la connexion se fait sur sa propre page.')}</p>
      <div class="svc-grid">${MUSIC_SERVICES.map(service => html`<button class=${has.has(service.domain) ? 'on' : ''} ?disabled=${has.has(service.domain) && service.access === 'free'} @click=${() => void this.connectService(service)}>
        <i class=${`svc-badge ${has.has(service.domain) ? 'ok' : service.access}`}>${badge(service)}</i>${this.serviceMark(service)}<span>${service.name}</span></button>`)}</div>`;
  }
  private flowField(entry: FlowEntry, flow: NonNullable<typeof this.musicFlow>) {
    const value = flow.values[entry.key], set = (next: unknown) => { if (this.musicFlow) this.musicFlow = { ...this.musicFlow, values: { ...this.musicFlow.values, [entry.key]: next } }; };
    const label = entry.label || entry.key, error = flow.step?.errors?.[entry.key];
    if (entry.type === 'label') return html`<p class="muted flow-text">${label}</p>`;
    if (entry.type === 'alert') return html`<p class="note">${label}</p>`;
    if (entry.type === 'url' || entry.help_link && entry.type === 'action') return html`<a class="btn" href=${String(entry.value ?? entry.default_value ?? entry.help_link ?? '')} target="_blank" rel="noopener noreferrer">${mpIcon('link', 15)}${label}</a>`;
    if (['image', 'icon', 'action', 'divider'].includes(entry.type)) return nothing;
    if (entry.type === 'boolean') return html`<label class="flow-check"><input type="checkbox" .checked=${Boolean(value)} ?disabled=${entry.read_only} @change=${(event: Event) => set((event.target as HTMLInputElement).checked)}><span><b>${label}</b>${entry.description ? html`<small>${entry.description}</small>` : nothing}</span></label>`;
    const input = entry.options?.length
      ? html`<select ?disabled=${entry.read_only} @change=${(event: Event) => set(entry.options![(event.target as HTMLSelectElement).selectedIndex]?.value)}>${entry.options.map(option => html`<option .selected=${option.value === value}>${option.title}</option>`)}</select>`
      : html`<input type=${entry.type === 'secure_string' ? 'password' : entry.type === 'integer' || entry.type === 'float' ? 'number' : 'text'} autocomplete=${entry.type === 'secure_string' ? 'current-password' : 'off'} .value=${value === null || value === undefined ? '' : String(value)} ?readonly=${entry.read_only} ?required=${entry.required} @input=${(event: Event) => { const raw = (event.target as HTMLInputElement).value; set(entry.type === 'integer' ? parseInt(raw, 10) : entry.type === 'float' ? parseFloat(raw) : raw); }}>`;
    return html`<label class="flow-field"><span>${label}${entry.required ? nothing : html` <small>${tr('facultatif')}</small>`}</span>${input}${entry.description ? html`<small>${entry.description}</small>` : nothing}${error ? html`<small class="err">${error}</small>` : nothing}${entry.help_link ? html`<a href=${entry.help_link} target="_blank" rel="noopener noreferrer">${tr('Où trouver cette information ?')}</a>` : nothing}</label>`;
  }
  private musicFlowPanel(flow: NonNullable<typeof this.musicFlow>) {
    const { service, step } = flow;
    const head = html`<div class="flow-head">${this.serviceMark(service, 36)}<b>${service.name}</b><button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${() => this.closeFlow()}>${mpIcon('close', 15)}</button></div>`;
    let body: TemplateResult;
    if (flow.error) body = html`<p class="note" role="alert">${flow.error}</p><button class="btn primary big" @click=${() => void this.connectService(service, flow.reconnect)}>${tr('Réessayer')}</button>`;
    else if (!step) body = html`<p class="muted">${tr('Ouverture de {name}…', { name: service.name })}</p><div class="bar busy"><i></i></div>`;
    else if (step.type === 'form') {
      const entries = (step.entries ?? []).filter(entry => entryVisible(entry, flow.values));
      body = html`<form class="flow-form" @submit=${(event: Event) => { event.preventDefault(); void this.submitFlow(); }}>
        ${step.description ? html`<p class="muted flow-text">${step.description}</p>` : nothing}
        ${service.domain === 'deezer' && step.entries?.some(entry => entry.type === 'secure_string') ? html`<ol class="flow-guide"><li>${tr('Ouvrez deezer.com sur un ordinateur et connectez-vous.')}</li><li>${tr('Ouvrez les outils de développement (F12), onglet Application, puis Cookies de deezer.com.')}</li><li>${tr('Copiez la valeur « arl » et collez-la ci-dessous. Elle reste dans votre Home Assistant.')}</li></ol>` : nothing}
        ${entries.map(entry => this.flowField(entry, flow))}
        ${step.errors?.base ? html`<p class="note" role="alert">${step.errors.base}</p>` : nothing}
        <button class="btn primary big" type="submit" ?disabled=${flow.busy}>${flow.busy ? tr('Connexion…') : step.last_step === false ? tr('Continuer') : tr('Connecter {name}', { name: service.name })}</button></form>`;
    } else if (step.type === 'external') body = html`
      <p class="muted flow-text">${step.description || tr('La connexion se fait sur la page officielle de {name}. Aucun mot de passe ne passe par MP Nexus.', { name: service.name })}</p>
      ${step.url ? html`<a class="btn primary big" href=${step.url} target="_blank" rel="noopener noreferrer">${mpIcon('link', 16)}${tr('Se connecter avec {name}', { name: service.name })}</a>` : nothing}
      ${step.copy_text ? html`<button class="btn" @click=${() => void navigator.clipboard?.writeText(step.copy_text!)}>${mpIcon('copy', 15)}${step.copy_text}</button>` : nothing}
      <small class="muted">${tr('Revenez ici une fois connecté : MP Nexus continue tout seul.')}</small><div class="bar busy"><i></i></div>`;
    else if (step.type === 'progress') body = html`<p class="muted flow-text">${step.progress_text || step.description || tr('Un instant…')}</p>${step.image ? html`<img class="flow-qr" src=${step.image} alt="">` : nothing}<div class="bar ${typeof step.progress === 'number' ? '' : 'busy'}"><i style=${typeof step.progress === 'number' ? `width:${Math.round(step.progress * 100)}%` : ''}></i></div>`;
    else if (step.type === 'finish') body = html`<div class="flow-done">${mpIcon('check', 22)}<b class="serif">${tr('{name} est connecté', { name: service.name })}</b><small class="muted">${tr('Votre bibliothèque arrive dans quelques minutes, vous pouvez déjà écouter.')}</small></div>
      <button class="btn primary big" @click=${() => { this.closeFlow(); }}>${mpIcon('play', 16)}${tr('Commencer à écouter')}</button>
      <button class="btn" @click=${() => { this.closeFlow(); this.musicServicesOpen = true; }}>${mpIcon('plus', 15)}${tr('Ajouter un autre service')}</button>`;
    else body = html`<p class="note" role="alert">${step.reason || tr('La connexion à {name} n’a pas abouti. Réessayez.', { name: service.name })}</p><button class="btn" @click=${() => this.closeFlow()}>${tr('Fermer')}</button>`;
    return html`<div class="music-flow glass">${head}${body}</div>`;
  }
  /** What to play: a search, the favourites of this screen, the shelves of the music, the apps and inputs, then the services. */
  private forYou(id: string) {
    const state = this.state(id), tv = mediaIsTv(state);
    const sources = Array.isArray(state?.attributes.source_list) ? (state!.attributes.source_list as unknown[]).map(String) : [];
    const browsing = this.browsing, level = browsing?.player === id ? browsing.stack[browsing.stack.length - 1] : undefined;
    const playItem = (item: Pick<BrowseItem, 'media_content_id'|'media_content_type'>) => void this.mediaCall('play_media', { entity_id: id, media_content_id: item.media_content_id, media_content_type: item.media_content_type });
    const target = this.musicTarget(id), bridged = this.musicBridge !== 'loading' && !!this.musicBridge?.connected;
    const addFavorite = (item: BrowseItem) => { const mediaId = safeFavoriteContentId(item.media_content_id); if (!mediaId) return; this.favoriteItem({ key: `${id}|${item.media_content_type}|${mediaId}`, title: item.title, artist: '', media_content_id: mediaId, media_content_type: item.media_content_type, ...(safeFavoriteImage(item.thumbnail, location.origin) ? { image: safeFavoriteImage(item.thumbnail, location.origin) } : {}), player: id }); };
    const clear = () => { this.mediaSearchRequest++; this.mediaSearching = false; this.mediaSearch = ''; this.mediaResults = undefined; };
    const where = target && target !== id ? html`<p class="muted music-target">${mpIcon('speaker', 13)}${tr('La musique choisie ici joue sur {player}.', { player: this.playerLabel(target) })}</p>` : nothing;
    const search = this.isMusicAssistantPlayer(id) || target ? html`<form class="media-search" role="search" @submit=${(event: Event) => { event.preventDefault(); void this.searchMusicAssistant(id); }}>
        <label class="sr" for="mp-ma-search">${tr('Rechercher dans Music Assistant')}</label>
        <span class="inp">${mpIcon('search', 16)}<input id="mp-ma-search" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" .value=${this.mediaSearch} placeholder=${tr('Titre, artiste, album ou radio')} @input=${(event: Event) => { this.mediaSearch = (event.target as HTMLInputElement).value; }}>
          ${this.mediaSearch || this.mediaResults ? html`<button type="button" class="clr" aria-label=${tr('Effacer la recherche')} title=${tr('Effacer la recherche')} @click=${clear}>${mpIcon('close', 14)}</button>` : nothing}</span>
        <button class="btn" type="submit" aria-label=${tr('Rechercher')} ?disabled=${this.mediaSearching || this.mediaReadOnlyGuest || !this.mediaSearch.trim()}>${mpIcon('arrow', 16)}<span class="lb">${this.mediaSearching ? tr('Recherche…') : tr('Rechercher')}</span></button>
      </form>` : nothing;
    // A search takes the page: its answers sorted by kind, and a way back.
    if (this.mediaResults || this.mediaSearching) {
      const found = this.mediaResults ?? [];
      return html`${search}${where}
        <div class="sec"><b>${tr('Résultats')}</b><button @click=${clear}>${tr('Fermer')}</button></div>
        ${this.mediaSearching ? html`<p class="empty">${tr('Recherche…')}</p>` : !found.length ? html`<p class="empty">${tr('Aucun résultat pour cette recherche.')}</p>`
          : target ? resultGroups(found as MusicHubItem[]).map(group => html`<div class="rlab">${tr(RESULT_LABELS[group.kind])}</div>${this.musicList(target, group.items, group.kind === 'track' || group.kind === 'other' ? 'rows' : group.kind === 'artist' ? 'faces' : 'strip')}`)
            : html`<div class="lib">${found.map(item => html`<div class="li"><button class="library-open" ?disabled=${!item.can_play && !item.can_expand} @click=${() => item.can_expand ? void this.browseInto(id, item) : item.can_play ? playItem(item) : undefined}><span class="th">${mpIcon(item.can_expand ? 'grid' : 'music', 20)}${this.mediaImage(item.thumbnail)}</span><b>${item.title}</b></button>${item.can_play && safeFavoriteContentId(item.media_content_id) ? html`<button class="favorite-add" aria-label=${tr('Garder sur cet écran')} title=${tr('Garder sur cet écran')} @click=${() => addFavorite(item)}>${mpIcon(this.mediaFavorites.some(saved => saved.key === `${id}|${item.media_content_type}|${item.media_content_id}`) ? 'check' : 'plus', 14)}</button>` : nothing}</div>`)}</div>`}`;
    }
    // One shelf of the music, opened from the front page.
    if (target && this.musicShelf) {
      const shelf = this.musicShelf, items = this.musicItems ?? [];
      return html`${search}${where}
        <div class="shelf-head"><button class="ib" aria-label=${tr('Retour')} title=${tr('Retour')} @click=${() => { this.musicShelf = undefined; this.requestUpdate(); }}>${mpIcon('back', 16)}</button><b class="serif">${tr(MUSIC_SHELVES.find(s => s.kind === shelf)!.label)}</b>${this.musicLoading ? nothing : html`<small>${items.length}</small>`}</div>
        <div class="houses music-kinds">${MUSIC_SHELVES.map(({ kind, label }) => html`<button class="pill" aria-pressed=${shelf === kind} @click=${() => this.openShelf(kind)}>${tr(label)}</button>`)}</div>
        ${this.musicLoading ? html`<p class="empty">${tr('Chargement…')}</p>` : items.length ? this.musicList(target, items, shelf === 'tracks' ? 'rows' : shelf === 'artists' ? 'round' : 'grid') : html`<p class="empty">${tr('Aucun média dans cette section.')}</p>`}`;
    }
    const favorites = this.mediaFavorites.length ? html`<div class="sec"><b>${tr('Favoris MP Nexus · cet écran')}</b><span>${this.mediaFavorites.length}</span></div>
      <div class="media-favorites">${this.mediaFavorites.map(item => html`<div class="media-favorite">
        <button class="favorite-play" @click=${() => playItem(item)}><span class="th">${mpIcon('music', 20)}${this.mediaImage(item.image || (this.state(item.player)?.attributes.media_content_id === item.media_content_id ? this.state(item.player)?.attributes.entity_picture : undefined))}<i class="pl">${mpIcon('play', 14)}</i></span><b>${item.title}</b><small>${item.source ? this.mediaSourceBadge(item.source) : nothing}<span>${item.artist || item.source || item.media_content_type}</span></small></button>
        <button class="favorite-remove" aria-label=${tr('Retirer des favoris')} title=${tr('Retirer des favoris')} @click=${() => this.favoriteItem(item)}>${mpIcon('close', 12)}</button>
      </div>`)}</div>` : nothing;
    const shelves = target && this.musicFor ? this.musicFrontPage(target) : target ? html`<div class="sec"><b>${tr('Ma musique')}</b></div>
      <div class="shelves">${MUSIC_SHELVES.map(({ kind, label, icon }) => html`<button class=${`shelf-tile k-${kind}`} @click=${() => this.openShelf(kind)}><span class="si">${mpIcon(icon, 20)}</span><b>${tr(label)}</b>${mpIcon('arrow', 13)}</button>`)}</div>` : nothing;
    const inputs = sources.length && canMedia(state, 'select_source') ? html`<div class="sec"><b>${tv ? tr('Applis et entrées') : tr('Sources')}</b></div>
      <div class="srcs">${sources.map(s => html`<button class="src" aria-pressed=${s === state?.attributes.source} @click=${() => void this.mediaCall('select_source', { entity_id: id, source: s })}>${this.mediaSourceBadge(s)}<b>${s}</b></button>`)}</div>` : nothing;
    // Without the music engine, the player's own library, as Home Assistant browses it.
    const library = bridged ? nothing : canMedia(state, 'browse_media') ? html`<div class="sec"><b>${level && browsing!.stack.length > 1 ? level.title : tr('Bibliothèque')}</b>${browsing && browsing.stack.length > 1 ? html`<button @click=${() => { this.browsing = { ...browsing, stack: browsing.stack.slice(0, -1) }; }}>${tr('Retour')}</button>` : nothing}</div>
        ${browsing?.player === id && browsing.state === 'loading' ? html`<p class="empty">${tr('Chargement…')}</p>`
          : browsing?.player === id && browsing.state === 'error' ? html`<p class="empty">${tr('La bibliothèque de ce lecteur ne répond pas.')} <button class="btn" @click=${() => { this.browsing = undefined; }}>${tr('Réessayer')}</button></p>`
            : level?.children?.length ? html`${!level.children.some(item => displayMediaImage(item.thumbnail)) ? html`<p class="media-art-hint">${tr('Ce dossier ne fournit aucune pochette. Ouvrez un album ou choisissez un lecteur Music Assistant pour voir les pochettes disponibles.')}</p>` : nothing}<div class="lib">${level.children.map(item => html`<div class="li">
              <button class="library-open" ?disabled=${!item.can_expand && !item.can_play} @click=${() => item.can_expand ? void this.browseInto(id, item) : item.can_play ? playItem(item) : undefined}>
                <span class="th">${mpIcon(item.can_expand ? 'grid' : 'music', 20)}${this.mediaImage(item.thumbnail)}${item.can_play ? html`<i class="pl">${mpIcon('play', 14)}</i>` : nothing}</span><b>${item.title}</b></button>
      ${item.can_play && safeFavoriteContentId(item.media_content_id) ? html`<button class="favorite-add" aria-label=${tr('Garder sur cet écran')} title=${tr('Garder sur cet écran')} @click=${() => addFavorite(item)}>${mpIcon(this.mediaFavorites.some(saved => saved.key === `${id}|${item.media_content_type}|${item.media_content_id}`) ? 'check' : 'plus', 14)}</button>` : nothing}</div>`)}</div>`
              : html`<p class="empty">${tr('Rien à parcourir sur ce lecteur.')}</p>`}` : sources.length || target ? nothing : html`<p class="empty">${tr('Rien à parcourir sur ce lecteur.')}</p>`;
    // The services come first while there is something to do about them, and last once they simply work.
    const services = this.musicSetup(), settled = this.musicSettled;
    return html`${settled ? nothing : services}${search}${where}${favorites}${shelves}${inputs}${library}${settled ? services : nothing}`;
  }
  /** The music engine runs and at least one service is connected: nothing left to set up. */
  private get musicSettled() {
    const engine = this.engine, sources = this.musicSources;
    return typeof engine === 'object' && engine.phase === 'ready' && !this.musicFlow && !this.musicServicesOpen && typeof sources === 'object' && connectedServices(sources.providers, sources.manifests).length > 0;
  }
  /** The front of Nexus Music: the covers themselves, a line for each shelf, then the way to the others. */
  private musicFrontPage(target: string) {
    const fronts = this.musicFronts, loading = this.musicFrontState !== 'ready', label = (kind: MusicLibraryKind) => tr(MUSIC_SHELVES.find(s => s.kind === kind)!.label);
    const slide = (e: Event, way: number) => { const strip = (e.currentTarget as HTMLElement).closest('.front')?.querySelector<HTMLElement>('.lib'); strip?.scrollBy({ left: way * strip.clientWidth * .85, behavior: this.appearance.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const shown = MUSIC_FRONT.filter(kind => fronts[kind]?.length || loading && !fronts[kind]);
    return html`${shown.map((kind, i) => { const items = fronts[kind], big = !i && kind !== 'artists'; return html`<section class="front" aria-label=${label(kind)}>
        <div class="sec"><b>${label(kind)}</b><span class="fgo"><button class="slide" aria-label=${tr('Revenir au début')} title=${tr('Revenir au début')} @click=${(e: Event) => slide(e, -1)}>${mpIcon('back', 18)}</button><button class="slide" aria-label=${tr('Voir la suite')} title=${tr('Voir la suite')} @click=${(e: Event) => slide(e, 1)}>${mpIcon('arrow', 18)}</button><button @click=${() => this.openShelf(kind)}>${tr('Voir tout')}</button></span></div>
        ${items ? this.musicList(target, items, kind === 'artists' ? 'faces' : big ? 'covers big' : 'covers') : html`<div class=${`lib strip covers ${big ? 'big' : ''}`} aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(() => html`<div class="li"><span class="th wait"></span></div>`)}</div>`}</section>`; })}
      ${shown.length ? nothing : html`<p class="empty">${tr('Votre bibliothèque est encore vide. Ajoutez des titres dans vos services, ou cherchez ci-dessus.')}</p>`}
      <div class="shelves others">${MUSIC_SHELVES.filter(({ kind }) => !shown.includes(kind)).map(({ kind, label, icon }) => html`<button class=${`shelf-tile k-${kind}`} @click=${() => this.openShelf(kind)}><span class="si">${mpIcon(icon, 20)}</span><b>${tr(label)}</b>${mpIcon('arrow', 13)}</button>`)}</div>`;
  }
  private openShelf(kind: MusicLibraryKind) { this.musicShelf = kind; void this.loadMusicLibrary(kind); this.requestUpdate(); }
  /**
   * The Music Assistant player that plays what is picked on this one: itself, else the Music Assistant twin of the
   * same speaker (same name), else the first one. Music from the services only plays through Music Assistant.
   */
  private musicTarget(id: string) {
    if (this.musicBridge === 'loading' || !this.musicBridge?.connected) return undefined;
    if (this.isMusicAssistantPlayer(id)) return id;
    const own = Object.keys(this.hass?.states ?? {}).filter(player => player.startsWith('media_player.') && this.isMusicAssistantPlayer(player));
    const name = this.playerLabel(id).trim().toLowerCase();
    return own.find(player => this.playerLabel(player).trim().toLowerCase() === name) ?? own.find(player => this.hass?.entities?.[player]?.device_id && this.hass?.entities?.[player]?.device_id === this.hass?.entities?.[id]?.device_id) ?? own[0];
  }
  /** Music to play in one touch: covers in a grid or on one line, round faces for artists, rows for tracks. */
  private musicList(id: string, items: MusicHubItem[], look: 'grid'|'strip'|'round'|'faces'|'rows'|'covers'|'covers big' = 'grid') {
    const badge = (item: MusicHubItem) => { const provider = providerOf(item.media_content_id), brand = provider ? serviceBrand(provider.replace(/_/g, ' ')) : undefined; return brand ? html`<span class=${`source-logo tiny ${brand.tone}`} title=${provider!}><img src=${brand.image} alt=""></span>` : nothing; };
    const round = look === 'round' || look === 'faces';
    const more = (item: MusicHubItem) => html`<div class="media-item-actions">${look === 'rows' ? html`<button aria-label=${tr('Lire ensuite')} title=${tr('Lire ensuite')} @click=${() => void this.musicItemAction(id, item, 'play_next')}>${mpIcon('next', 13)}</button>` : html`<span></span>`}<button aria-label=${tr('Ajouter à la file')} title=${tr('Ajouter à la file')} @click=${() => void this.musicItemAction(id, item, 'add')}>${mpIcon('plus', 13)}</button></div>`;
    if (look === 'rows') return html`<div class="tracks">${items.map(item => html`<div class="trk">
        <button class="trk-play" @click=${() => void this.musicItemAction(id, item, 'play_now')}><span class="th">${mpIcon('music', 18)}${this.mediaImage(item.thumbnail)}</span><span class="tt"><b>${item.title}</b><small>${badge(item)}<span>${[item.artist, item.album].filter(Boolean).join(' · ') || item.media_content_type}</span></small></span>${item.duration ? html`<time>${clockTime(item.duration)}</time>` : nothing}</button>
        ${more(item)}</div>`)}</div>`;
    return html`<div class=${`lib music-hub ${look === 'faces' ? 'strip round' : look.startsWith('covers') ? `strip ${look}` : look}`}>${items.map(item => html`<div class="li music-item">
        <button class="library-open" @click=${() => void this.musicItemAction(id, item, 'play_now')}><span class="th">${mpIcon(round ? 'user' : 'music', 20)}${this.mediaImage(item.thumbnail)}<i class="pl">${mpIcon('play', 14)}</i></span><b>${item.title}</b><small>${badge(item)}<span>${item.artist || item.album || ''}</span></small></button>
        ${more(item)}
      </div>`)}</div>`;
  }
  private musicQueuePanel() {
    const queue = this.musicQueueData!;
    return html`<div class="sec"><b>${tr('File de lecture')}</b><button @click=${() => void this.musicQueueAction('clear', {})}>${tr('Vider')}</button></div><div class="queue-list">${queue.items.map(item => html`<div class=${`queue-row ${item.index === queue.current_index ? 'current' : ''}`}><span class="art">${this.mediaImage(item.thumbnail)}</span><button class="queue-title" @click=${() => void this.musicItemAction(queue.player, item, 'play_now')}><b>${item.title}</b><small>${item.artist}</small></button></div>`)}</div>`;
  }
  private async browseInto(player: string, item?: BrowseItem) {
    const hass = this.hass;
    if (!hass) return;
    const request = ++this.browseRequest;
    const stack = item && this.browsing?.player === player ? this.browsing.stack : [];
    this.browsing = { player, stack, state: 'loading' };
    try {
      const level = await browse(hass, player, item);
      if (request !== this.browseRequest || player !== this.currentPlayer) return;
      this.browsing = { player, stack: [...stack, level], state: 'ready' };
    } catch { if (request === this.browseRequest && player === this.currentPlayer) this.browsing = { player, stack, state: 'error' }; }
  }
  /** Adds a room to the zone or takes it out, and shows it as moving until Home Assistant says it is done. */
  private groupToggle(leader: string, player: string, join: boolean) {
    this.groupBusy.set(player, join);
    window.setTimeout(() => { if (this.groupBusy.delete(player)) this.requestUpdate(); }, 8000);
    void (join ? this.mediaCall('join', { entity_id: leader, group_members: [player] }) : this.mediaCall('unjoin', { entity_id: player })).then(ok => { if (!ok) this.groupBusy.delete(player); this.requestUpdate(); });
    this.requestUpdate();
  }
  /** Which rooms play together: the zone being listened to, a tick on each room that plays with it, and one volume for each. */
  // ——— Nexus Music: all the music, opened from a room without leaving the house ———
  private openMusic(id: string) {
    // What was played since the last time comes first again; the covers already there stay meanwhile.
    this.musicFor = id; this.mediaTab = 'foryou'; this.musicShelf = undefined; this.mediaNotice = ''; if (this.musicFrontState === 'ready') this.musicFrontState = '';
    this.selectPlayer(id);
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.nmusic .nclose')?.focus());
  }
  /** The television whose remote is laid over its room. */
  private remoteFor = '';
  private remoteRoom = '';
  private openRemote(id: string) {
    this.remoteFor = id; this.remoteRoom = this.room; this.mediaNotice = ''; this.remoteMore = false; this.remoteExtra = undefined; this.requestUpdate();
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.sremote .rclose')?.focus());
  }
  private closeRemote = () => { this.remoteFor = ''; this.remotePointer = undefined; this.remoteSourceMenu = false; this.requestUpdate(); };
  private remotePage() {
    const id = this.remoteFor, room = this.room ? this.find(this.room)?.room.name : undefined;
    return html`<section class="sremote" role="dialog" aria-modal="true" aria-label=${tr('Télécommande')} @click=${(e: Event) => { if (e.target === e.currentTarget) this.closeRemote(); }}><div>
      <header><b>${this.name(id, room)}</b><button class="rclose" @click=${this.closeRemote}>${mpIcon('close', 20)}${tr('Fermer')}</button></header>
      ${this.remote(id)}${this.mediaNotice ? html`<p class="hint" role="status">${this.mediaNotice}</p>` : nothing}</div></section>`;
  }
  private closeMusic() {
    this.musicFor = ''; this.mediaTab = mediaTab;
    this.browseRequest++; this.mediaSearchRequest++; this.browsing = undefined; this.mediaResults = undefined; this.mediaSearching = false; this.mediaSearch = '';
    this.requestUpdate();
  }
  private musicPage() {
    const id = this.currentPlayer, state = id ? this.state(id) : undefined;
    if (!id) return nothing;
    const zones = this.zones, art = mediaOn(state) && !this.tvArtwork(state) ? state?.attributes.entity_picture : undefined, rooms = this.mediaTab === 'rooms';
    const face = (tab: 'foryou'|'rooms', label: string) => html`<button role="tab" aria-selected=${tab === 'rooms' ? rooms : !rooms} @click=${() => { this.mediaTab = tab; this.requestUpdate(); }}>${label}</button>`;
    return html`<section class="nmusic" role="dialog" aria-modal="true" aria-label="Nexus Music">
      <div class="nback" aria-hidden="true">${art ? this.mediaImage(art, true) : nothing}</div>
      <header class="nhead"><div><h2 class="serif">Nexus Music</h2><p>${this.zoneLabel(zoneOf(zones, id) ?? { leader: id, members: [id] })}</p></div><button class="nclose" aria-label=${tr('Fermer Nexus Music')} title=${tr('Fermer')} @click=${() => this.closeMusic()}>${mpIcon('close', 24)}</button></header>
      <div class="nbody"><div class="nplay">${this.playing(id)}</div>
        <div class="nshelf">${this.players.length > 1 ? html`<div class="ntabs" role="tablist" aria-label="Nexus Music">${face('foryou', tr('Pour vous'))}${face('rooms', tr('Pièces et groupes'))}</div>` : nothing}
          ${this.mediaNotice ? html`<p class="note" role="status">${this.mediaNotice}</p>` : nothing}
          ${rooms ? html`${zones.length > 1 ? this.zoneBar(zones, id) : nothing}${this.speakers(id)}` : this.forYou(id)}</div></div>
    </section>`;
  }
  /** The picture a player shows, ready for an image outside this page; a protected one arrives a moment later. */
  private artOf = (id: string): string | undefined => {
    const state = this.state(id), url = displayMediaImage(state?.attributes.entity_picture);
    if (!url || !this.protectedArt(url)) return url;
    const cached = this.protectedImages.get(url);
    if (!cached && !this.artAsked.has(url)) { this.artAsked.add(url); void this.loadProtectedImage(url).then(found => { if (found) { this.artwork++; this.requestUpdate(); } }); }
    return cached;
  };
  private artAsked = new Set<string>();
  /** Home Assistant proxies and MP Nexus' own artwork route both want the session token, which an <img> cannot send. */
  private protectedArt(url: string) { return (url.startsWith('/api/media_player_proxy/') && !new URL(url, location.origin).searchParams.has('token') || url.startsWith('/api/mp_glass/music/artwork/')) && !!this.hass?.fetchWithAuth; }
  private speakers(id: string) {
    const states = this.hass?.states ?? {}, zones = this.zones, zone = zoneOf(zones, id) ?? { leader: id, members: [id] };
    const leader = zone.leader, lead = states[leader], canGroup = canMedia(lead, 'grouping');
    const groupable = canGroup ? this.players.filter(p => p !== leader && canMedia(states[p], 'grouping')) : [];
    const others = this.players.filter(p => p !== leader && !groupable.includes(p));
    for (const [player, join] of [...this.groupBusy]) if (zone.members.includes(player) === join) this.groupBusy.delete(player);
    const levels = this.zoneLevels(zone), master = zoneVolume(Object.values(levels)), several = Object.keys(levels).length > 1;
    const playingNow = this.players.filter(p => mediaPlaying(states[p]) && canMedia(states[p], 'pause'));
    const free = groupable.filter(p => !zone.members.includes(p)), joined = zone.members.filter(p => p !== leader);
    const room = this.roomOf(leader) ?? this.name(leader), art = mediaOn(lead) && !this.tvArtwork(lead) ? zone.members.map(p => states[p]?.attributes.entity_picture).find(Boolean) : undefined;
    const slider = (p: string) => { const s = states[p], volume = mediaVolume(s); return volume !== undefined && canMedia(s, 'volume_set') ? html`<label class="vol mini">${mpIcon('volume', 15)}<input type="range" min="0" max="100" .value=${String(volume)} aria-label=${`${tr('Volume')} · ${this.playerLabel(p)}`} @change=${(e: Event) => void this.mediaCall('volume_set', { entity_id: p, volume_level: Number((e.target as HTMLInputElement).value) / 100 })}><span class="muted">${volume} %</span></label>` : nothing; };
    const tick = (p: string) => {
      const s = states[p], inside = zone.members.includes(p), moving = this.groupBusy.get(p), elsewhere = !inside ? zoneOf(zones, p) : undefined;
      const status = moving === true ? tr('Ajout au groupe…') : moving === false ? tr('Retrait du groupe…') : inside ? tr('Joue avec {room}', { room })
        : elsewhere && elsewhere.members.length > 1 ? tr('Dans un autre groupe : {group}', { group: this.zoneLabel(elsewhere) }) : mediaPlaying(s) ? tr('Joue autre chose : {title}', { title: nowPlaying(s) ?? stateLabel(p, s) }) : tr('Disponible');
      return html`<div class=${`grp ${inside ? 'in' : ''} ${moving !== undefined ? 'moving' : ''}`}>
        <button class="grp-tick" role="checkbox" aria-checked=${moving ?? inside} aria-label=${this.playerLabel(p)} ?disabled=${moving !== undefined || this.mediaReadOnlyGuest} @click=${() => this.groupToggle(leader, p, !inside)}>
          <span class="ck">${(moving ?? inside) ? mpIcon('check', 15) : mpIcon('plus', 15)}</span><span class="gt"><b>${this.playerLabel(p)}</b><small>${status}</small></span></button>
        ${inside ? slider(p) : nothing}</div>`;
    };
    return html`
      <div class="zone-card glass">
        <span class=${`art ${this.tvArtwork(lead) ? 'tv' : ''}`}>${this.tvArtwork(lead) ? this.tvScreen(30) : art ? this.mediaImage(art) : mpIcon(entityIcon(leader, lead), 20)}</span>
        <div class="zc"><small class="lbl">${zone.members.length > 1 ? tr('{n} pièces jouent ensemble', { n: zone.members.length }) : tr('Écoute en cours')}</small><b>${this.zoneLabel(zone)}</b><small>${nowPlaying(lead) || stateLabel(leader, lead)}</small></div>
        ${canMedia(lead, 'pause') || canMedia(lead, 'play') ? html`<button class="ib round" aria-label=${mediaPlaying(lead) ? tr('Pause') : tr('Lecture')} @click=${() => void this.mediaCall('media_play_pause', { entity_id: leader })}>${mpIcon(mediaPlaying(lead) ? 'pause' : 'play', 20)}</button>` : nothing}
        ${several && master !== undefined ? html`<label class="vol zone-vol"><span class="vl">${tr('Volume du groupe')}</span><input type="range" min="0" max="100" .value=${String(master)} aria-label=${tr('Volume du groupe')} @change=${(e: Event) => this.setZoneVolume(levels, Number((e.target as HTMLInputElement).value))}><span class="muted">${master} %</span></label>` : nothing}
      </div>
      ${canGroup ? html`
        <div class="sec"><b>${tr('Pièces')}</b>${free.length > 1 || (free.length === 1 && joined.length) ? html`<button @click=${() => { for (const p of free) this.groupToggle(leader, p, true); }}>${tr('Jouer partout')}</button>` : joined.length > 1 ? html`<button @click=${() => { for (const p of joined) this.groupToggle(leader, p, false); }}>${tr('Tout séparer')}</button>` : nothing}</div>
        <div class="grps">
          <div class="grp in lead"><div class="grp-tick"><span class="ck">${mpIcon('check', 15)}</span><span class="gt"><b>${this.playerLabel(leader)}</b><small>${zone.members.length > 1 ? tr('Pièce principale du groupe') : tr('Pièce écoutée')}</small></span></div>${slider(leader)}</div>
          ${groupable.length ? [...joined.filter(p => groupable.includes(p)), ...free].map(tick) : nothing}
        </div>
        ${groupable.length ? html`<p class="hint">${tr('Cochez une pièce pour qu’elle joue la même chose que {room}. Décochez-la pour qu’elle reprenne son indépendance.', { room })}</p>` : html`<p class="hint">${tr('Aucune autre enceinte de la maison ne peut se grouper avec celle-ci.')}</p>`}`
        : html`<p class="hint">${tr('Ce lecteur joue seul : il ne se groupe pas avec les enceintes.')}</p>`}
      ${others.length ? html`<div class="sec"><b>${canGroup ? tr('Autres lecteurs') : tr('Lecteurs')}</b></div>
        <div class="grps">${zones.filter(z => z.members.some(p => others.includes(p))).map(z => { const p = z.leader, s = states[z.members.find(m => mediaPlaying(states[m])) ?? p]; return html`<div class="grp other">
          <button class="grp-tick" @click=${() => this.selectPlayer(p)}><span class="ck">${mpIcon(entityIcon(p, states[p]), 15)}</span><span class="gt"><b>${this.zoneLabel(z)}</b><small>${nowPlaying(s) || stateLabel(p, s)}</small></span><span class="go">${tr('Choisir')}${mpIcon('arrow', 12)}</span></button>
          ${z.members.length === 1 ? slider(p) : nothing}</div>`; })}</div>` : nothing}
      ${playingNow.length > 1 ? html`<button class="btn" @click=${() => void this.mediaCall('media_pause', { entity_id: playingNow })}>${mpIcon('pause', 16)}${tr('Tout mettre en pause')}</button>` : nothing}`;
  }
  /** The remote of a television: the same arrows or trackpad for every brand, then the keys its brand and integration really have. */
  private remote(tv: string) {
    // A television with several inputs (Canal+, Apple TV, Kaleidescape, Blu-ray…) opens the remote of the one that plays.
    const tvState = this.state(tv), sources = tvSources(tvState), reported = typeof tvState?.attributes.source === 'string' ? tvState.attributes.source : undefined;
    if (this.remoteSourcePick[tv] !== undefined && this.remoteSourcePick[tv] === reported) delete this.remoteSourcePick[tv];
    // Any media player can be a box behind the television, even one the dashboard does not list on its own.
    const pool = Object.keys(this.hass?.states ?? {}).filter(p => p.startsWith('media_player.') && available(this.state(p))).sort((a, b) => this.name(a).localeCompare(this.name(b), locale()));
    const active = this.remoteSourcePick[tv] ?? reported, links = this.sourceLinks(tv);
    const device = sourceDevice(this.hass?.states ?? {}, tv, active, pool, links), id = device ?? tv;
    const linkable = pool.filter(p => p !== tv);
    const state = this.state(id), routes = remoteRoutes(this.hass, id), muted = tvState?.attributes.is_volume_muted === true;
    const profile = remoteProfile(this.hass, id), keyboard = remoteKeyboard(this.hass, id);
    const send = (key: RemoteKey) => { const route = routes[key]; if (route && !this.mediaReadOnlyGuest) { tap(); void this.remoteCall(route); } else if (this.mediaReadOnlyGuest) { this.mediaNotice = tr('Cet accès invité est en lecture seule.'); this.requestUpdate(); } };
    const canTrackpad = trackpadAvailable(routes), trackpad = canTrackpad && this.remoteTrackpad(tv);
    const media = (service: string, data: Record<string, unknown> = {}, target = id) => { tap(); return this.call('media_player', service, { entity_id: target, ...data }); };
    /** A round key of the remote, its name written under it like on the real one. */
    const rkey = (label: string, icon: MPIconName, click: () => unknown, options: { cls?: string; disabled?: boolean; pressed?: boolean; text?: string } = {}) => html`<div class=${`rkey-wrap ${options.cls ?? ''}`}><button class="rkey" aria-label=${label} title=${label} aria-pressed=${options.pressed ?? nothing} ?disabled=${options.disabled} @click=${click}>${options.text ? html`<b>${options.text}</b>` : mpIcon(icon, 20)}</button><small>${label}</small></div>`;
    // The sound stays the television's, whichever box plays on it.
    const volume = mediaVolume(tvState), step = (by: number) => canMedia(tvState, 'volume_step') ? media(by > 0 ? 'volume_up' : 'volume_down', {}, tv) : volume !== undefined ? media('volume_set', { volume_level: Math.min(100, Math.max(0, volume + by)) / 100 }, tv) : undefined;
    const canStep = canMedia(tvState, 'volume_step') || (volume !== undefined && canMedia(tvState, 'volume_set'));
    const apps = (['netflix', 'youtube', 'prime'] as const).filter(k => routes[k]);
    const colors = (['red', 'green', 'yellow', 'blue'] as const).filter(k => routes[k]);
    const hasDigits = DIGITS.every(n => routes[n]);
    const focused = !!keyboard?.focus && this.state(keyboard.focus)?.state === 'on';
    if (!focused) { this.remoteFocusClosed = false; this.remoteFocusShown = false; }
    const asked = this.remoteExtra === 'digits' && !hasDigits || this.remoteExtra === 'keyboard' && !keyboard ? undefined : this.remoteExtra;
    const extra = focused && !this.remoteFocusClosed && !this.mediaReadOnlyGuest ? 'keyboard' : asked;
    if (extra === 'keyboard' && focused && !this.remoteFocusShown) { this.remoteFocusShown = true; void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>('.remote-keyboard input')?.focus()); }
    const drawer = (which: 'digits'|'keyboard') => {
      if (extra === which) { this.remoteExtra = undefined; if (focused) this.remoteFocusClosed = true; }
      else { this.remoteExtra = which; if (which === 'keyboard') this.remoteFocusClosed = false; else if (focused) this.remoteFocusClosed = true; }
      this.requestUpdate();
    };
    const type = (e: Event) => {
      e.preventDefault();
      const text = this.remoteText.trim() && this.remoteText.slice(0, 250);
      if (!keyboard || !text) return;
      if (this.mediaReadOnlyGuest) { this.mediaNotice = tr('Cet accès invité est en lecture seule.'); return; }
      void this.remoteCall(keyboard.send(text)).then(() => { if (!this.mediaNotice) { this.remoteText = ''; this.mediaNotice = keyboard.mode === 'search' ? tr('Recherche lancée sur le téléviseur.') : tr('Texte envoyé au téléviseur.'); } });
    };
    const guarded = (route: RemoteRoute) => { if (this.mediaReadOnlyGuest) { this.mediaNotice = tr('Cet accès invité est en lecture seule.'); return; } void this.remoteCall(route); };
    const on = mediaOn(state), playing = mediaPlaying(state);
    const layout = REMOTE_LAYOUTS[remoteSystem(this.hass, id)] ?? DEFAULT_LAYOUT;
    const face = (k: RemoteKey): [MPIconName, string] => { const [icon, label] = layout.faces?.[k] ?? REMOTE_FACES[k] ?? ['dots', 'Menu']; return [icon, tr(label)]; };
    const top = layout.top.filter(k => k === 'power' || routes[k]), under = layout.under.filter(k => routes[k]);
    // Back and forward: the television's own keys, else a ten-second jump on the player.
    const at = elapsed(state), duration = finite(state?.attributes.media_duration), canSeek = canMedia(state, 'seek') && at !== undefined;
    const jump = (by: number) => routes[by < 0 ? 'rewind' : 'forward'] ? send(by < 0 ? 'rewind' : 'forward') : canSeek ? media('media_seek', { seek_position: Math.max(0, Math.min(duration ?? Infinity, at! + by)) }) : undefined;
    const ten = layout.skip === 'ten' || !routes.rewind;
    const canJump = (by: number) => !!routes[by < 0 ? 'rewind' : 'forward'] || canSeek;
    // Four keys within reach of the thumb: back, home, the brand's own menu key, power. Every other key waits in the drawer.
    const spare = [...top, ...under].find(k => k !== 'power' && k !== 'back' && k !== 'home' && routes[k]);
    const dock = (['back', 'home', ...(spare ? [spare] : [])] as RemoteKey[]).filter(k => routes[k]);
    const drawerKeys = (['back', 'home', 'menu', ...top, ...under, ...REMOTE_SHORTCUTS.map(([k]) => k)] as RemoteSlot[]).filter((k, i, all): k is RemoteKey => k !== 'power' && all.indexOf(k) === i && !!routes[k] && !dock.includes(k) && k !== 'rewind' && k !== 'forward');
    const hasRoutes = Object.keys(routes).length > 0, more = sources.length > 1 || hasDigits || !!keyboard || colors.length > 0 || apps.length > 0 || drawerKeys.length > 0;
    const open = this.remoteMore || extra !== undefined;
    const mode = (value: boolean) => html`<button role="radio" aria-checked=${trackpad === value} ?disabled=${this.mediaReadOnlyGuest || (value && !canTrackpad)} title=${value && !canTrackpad ? tr('Le trackpad n’est pas pris en charge par ce lecteur.') : ''} aria-label=${value ? tr('Trackpad') : tr('Navigation classique')} @click=${() => this.toggleRemoteTrackpad(tv, value)}>${mpIcon(value ? 'hand' : 'target', 16)}<span>${value ? tr('Trackpad') : tr('Flèches')}</span></button>`;
    const arrow = (k: 'up'|'down'|'left'|'right', icon: MPIconName, label: string, cls: string) => html`<button class=${`arrow ${cls}`} aria-label=${label} title=${label} ?disabled=${!routes[k]} @click=${() => send(k)}>${mpIcon(icon, 28)}</button>`;
    const vol = volume ?? 0;
    // The remote is named after what it commands: the box behind the chosen input, else the television's own make.
    const title = device ? this.playerLabel(device) : profile ? (profile.brand && !profile.system.startsWith(profile.brand) ? `${profile.brand} · ${profile.system}` : profile.system) : this.playerLabel(tv);
    const link = active !== undefined && sources.includes(active) ? html`<label class="rc-link"><span>${tr('Télécommande de « {source} »', { source: active })}</span>
        <select aria-label=${tr('Télécommande de « {source} »', { source: active })} ?disabled=${this.mediaReadOnlyGuest} @change=${(e: Event) => this.linkSource(tv, active, (e.target as HTMLSelectElement).value)}>
          <option value="" ?selected=${links[active] === undefined}>${device ? tr('Automatique ({name})', { name: this.playerLabel(device) }) : tr('Automatique')}</option>
          <option value="tv" ?selected=${links[active] === 'tv'}>${tr('Celle du téléviseur')}</option>
          ${linkable.map(p => html`<option value=${p} ?selected=${links[active] === p}>${this.playerLabel(p)}</option>`)}</select></label>` : nothing;
    return html`<div class="remote-body">
      <div class="rc-head">
        <button class="rc-title" aria-haspopup=${sources.length > 1 ? 'listbox' : nothing} aria-expanded=${sources.length > 1 ? this.remoteSourceMenu : nothing} ?disabled=${sources.length < 2} @click=${() => { this.remoteSourceMenu = !this.remoteSourceMenu; this.requestUpdate(); }}>
          <span class="rt"><small>${sources.length > 1 && active ? active : tr('Télécommande')}</small><b>${title}</b></span>${sources.length > 1 ? mpIcon('down', 16) : nothing}</button>
        ${hasRoutes ? html`<div class="rc-modes" role="radiogroup" aria-label=${tr('Mode de la télécommande')}>${mode(true)}${mode(false)}</div>` : nothing}
        ${sources.length > 1 && this.remoteSourceMenu ? html`<div class="rc-menu" role="listbox" aria-label=${tr('Source du téléviseur')}>${sources.map(source => { const target = sourceDevice(this.hass?.states ?? {}, tv, source, pool, links); return html`<button role="option" aria-selected=${source === active} class=${source === active ? 'on' : ''} @click=${() => void this.pickSource(tv, source)}>${mpIcon(target ? entityIcon(target, this.state(target)) : 'tv', 17)}<span class="mt"><b>${source}</b><small>${target ? this.playerLabel(target) : tr('Télécommande du téléviseur')}</small></span>${source === active ? mpIcon('check', 15) : nothing}</button>`; })}</div>` : nothing}</div>
      ${hasRoutes ? trackpad ? html`<div class="rc-nav" role="group" aria-label=${tr('Télécommande')}>
          <div class="track-surface" role="button" tabindex="0" aria-label=${tr('Trackpad télécommande')} @pointerdown=${(e: PointerEvent) => this.remotePointerDown(e, tv)} @pointermove=${this.remotePointerMove} @pointerup=${(e: PointerEvent) => this.remotePointerUp(e, tv, send)} @pointercancel=${this.remotePointerCancel} @lostpointercapture=${this.remotePointerCancel} @touchstart=${this.remoteTouchBoundary} @touchmove=${this.remoteTouchMove} @touchend=${this.remoteTouchBoundary} @touchcancel=${this.remoteTouchBoundary} @click=${this.remoteClick} @keydown=${(e: KeyboardEvent) => { const k: Partial<Record<string, RemoteKey>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', ' ': 'select' }; const key = k[e.key]; if (key) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) send(key); } }}>
            <span class="edge u">${mpIcon('up', 20)}</span><span class="edge d">${mpIcon('down', 20)}</span><span class="edge l">${mpIcon('back', 20)}</span><span class="edge r">${mpIcon('arrow', 20)}</span>
            <div class="hint"><span class="rc-ok">OK</span><b>${tr('Glissez dans le sens voulu · Touchez pour OK')}</b></div></div></div>`
        : html`<div class="rc-nav classic" role="group" aria-label=${tr('Télécommande')}><div class="ring">
          ${arrow('up', 'up', tr('Haut'), 'u')}${arrow('left', 'back', tr('Gauche'), 'l')}${arrow('right', 'arrow', tr('Droite'), 'r')}${arrow('down', 'down', tr('Bas'), 'd')}
          <button class="rc-ok" aria-label=${tr('OK')} style="position:absolute;inset:33%;width:auto;height:auto" ?disabled=${!routes.select} @click=${() => send('select')}>OK</button></div></div>`
        : html`<p class="empty">${tr('Aucune touche fléchée pour ce téléviseur : elles apparaissent avec les intégrations Apple TV, Android TV, Roku, Samsung, LG webOS, Philips, Sony, Panasonic et Kodi.')}</p>`}
      <div class="rc-vol" role="group" aria-label=${tr('Volume')}>
        <button class=${`mute ${muted ? 'on' : ''}`} aria-label=${muted ? tr('Rétablir le son') : tr('Couper le son')} title=${muted ? tr('Rétablir le son') : tr('Couper le son')} aria-pressed=${muted} ?disabled=${!canMedia(tvState, 'volume_mute')} @click=${() => media('volume_mute', { is_volume_muted: !muted }, tv)}>${mpIcon(muted ? 'mute' : 'volume', 20)}</button>
        <button aria-label=${tr('Baisser le volume')} title=${tr('Baisser le volume')} ?disabled=${!canStep} @click=${() => step(-5)}>${mpIcon('minus', 20)}</button>
        <div class="lvl" role="presentation"><i style=${`width:${vol}%`}></i></div>
        <button aria-label=${tr('Monter le volume')} title=${tr('Monter le volume')} ?disabled=${!canStep} @click=${() => step(5)}>${mpIcon('plus', 20)}</button>
        <small>${volume ?? ''}</small></div>
      <div class="rc-dock" style=${`--n:${dock.length + 1 + (more ? 1 : 0)}`}>
        ${dock.map(k => { const [icon, label] = face(k); return html`<button aria-label=${label} @click=${() => send(k)}>${mpIcon(icon, 22)}<span>${label}</span></button>`; })}
        <button class=${`power ${on ? 'on' : ''}`} aria-label=${on ? tr('Éteindre') : tr('Allumer')} ?disabled=${!canMedia(state, on ? 'turn_off' : 'turn_on')} @click=${() => media(on ? 'turn_off' : 'turn_on')}>${mpIcon('power', 22)}<span>${on ? tr('Éteindre') : tr('Allumer')}</span></button>
        ${more ? html`<button class="more" aria-expanded=${open} aria-label=${tr('Plus de touches')} title=${tr('Plus de touches')} @click=${() => { this.remoteMore = !open; if (open) this.remoteExtra = undefined; this.requestUpdate(); }}>${mpIcon('grid', 22)}<span>${tr('Plus')}</span></button>` : nothing}
      </div>
      <div class="rc-play" role="group" aria-label=${tr('Lecture')}>
        <button class="skip" aria-label=${ten ? tr('Reculer de 10 s') : tr('Reculer')} title=${ten ? tr('Reculer de 10 s') : tr('Reculer')} ?disabled=${!canJump(-10)} @click=${() => jump(-10)}>${mpIcon(ten ? 'rewind10' : 'rewind', 24)}</button>
        <button class="go" aria-label=${playing ? tr('Pause') : tr('Lecture')} title=${playing ? tr('Pause') : tr('Lecture')} ?disabled=${!canMedia(state, 'pause') && !canMedia(state, 'play')} @click=${() => media('media_play_pause')}>${mpIcon(playing ? 'pause' : 'play', 24)}</button>
        <button class="skip" aria-label=${ten ? tr('Avancer de 10 s') : tr('Avancer')} title=${ten ? tr('Avancer de 10 s') : tr('Avancer')} ?disabled=${!canJump(10)} @click=${() => jump(10)}>${mpIcon(ten ? 'forward10' : 'forward', 24)}</button>
      </div>
      ${open && more ? html`<div class="rc-sheet">
        ${link}
        ${hasDigits || keyboard ? html`<div class="remote-tools">${hasDigits ? html`<button aria-pressed=${extra === 'digits'} @click=${() => drawer('digits')}>${mpIcon('grid', 15)}<span>123</span></button>` : nothing}${keyboard ? html`<button aria-pressed=${extra === 'keyboard'} @click=${() => drawer('keyboard')}>${mpIcon(keyboard.mode === 'search' ? 'search' : 'text', 15)}<span>${tr('Clavier')}</span></button>` : nothing}</div>` : nothing}
        ${extra === 'keyboard' && keyboard ? html`<form class="remote-keyboard" @submit=${type}>
          <input type="text" enterkeyhint="send" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="250" .value=${this.remoteText} placeholder=${keyboard.mode === 'search' ? tr('Rechercher sur le téléviseur') : tr('Texte à taper sur le téléviseur')} aria-label=${tr('Clavier')} @input=${(e: Event) => { this.remoteText = (e.target as HTMLInputElement).value; }} @keydown=${(e: KeyboardEvent) => e.stopPropagation()}>
          <button class="btn primary" type="submit" ?disabled=${!this.remoteText.trim()}>${mpIcon('arrow', 16)}${tr('Envoyer')}</button>
          ${keyboard.enter ? html`<button class="btn" type="button" @click=${() => guarded(keyboard.enter!)}>${mpIcon('check', 16)}${tr('Valider')}</button>` : nothing}
          ${keyboard.clear ? html`<button class="btn" type="button" @click=${() => guarded(keyboard.clear!)}>${mpIcon('close', 16)}${tr('Effacer')}</button>` : nothing}
          <small>${focused ? tr('Le téléviseur attend du texte.') + ' ' : ''}${keyboard.mode === 'search' ? tr('Le texte part directement dans la recherche du téléviseur.') : tr('Le texte s’écrit dans le champ ouvert sur le téléviseur.')}</small>
        </form>` : nothing}
        ${extra === 'digits' ? html`<div class="remote-digits" role="group" aria-label=${tr('Pavé numérique')}>${DIGITS.map(n => html`<button class=${`rkey ${n === '0' ? 'zero' : ''}`} @click=${() => send(n)}><b>${n}</b></button>`)}</div>` : nothing}
        ${colors.length ? html`<div class="remote-colors" role="group" aria-label=${tr('Touches de couleur')}>${colors.map(k => html`<button class=${k} aria-label=${tr(COLOR_NAMES[k])} title=${tr(COLOR_NAMES[k])} @click=${() => send(k)}><i></i></button>`)}</div>` : nothing}
        ${apps.length ? html`<div class="rlab">${tr('Applis')}</div><div class="remote-apps">${apps.map(k => { const brand = serviceBrand(APP_NAMES[k]); return html`<button class=${`remote-app ${k}`} @click=${() => send(k)}>${brand ? html`<span class=${`source-logo ${brand.tone}`}><img src=${brand.image} alt=""></span>` : html`<span class="source-logo prime"><b>prime</b></span>`}<small>${APP_NAMES[k]}</small></button>`; })}</div>` : nothing}
        ${drawerKeys.length ? html`<div class="rlab">${tr('Autres touches')}</div><div class="remote-shortcuts">${drawerKeys.map(k => { const [icon, label] = face(k); return rkey(label, icon, () => send(k)); })}</div>` : nothing}
      </div>` : nothing}
    </div>`;
  }
  /** What Music Assistant plays next on a player, the one integration that tells it. */
  private loadQueue(id: string) {
    const hass = this.hass, state = this.state(id), key = queueSignature(id, state), now = Date.now();
    if (this.queueKey !== key) { this.queueKey = key; this.queue = undefined; this.queueFetchedAt = 0; this.queueRequest++; this.queueLoading = false; }
    if (!hass || !this.isMusicAssistantPlayer(id) || !mediaOn(state)) { this.queue = undefined; return; }
    if (this.queueLoading || now - this.queueFetchedAt < 15_000) return;
    const request = ++this.queueRequest;
    this.queueLoading = true;
    const domain = this.hass?.entities?.[id]?.platform === 'mass' ? 'mass' : 'music_assistant';
    hass.callWS<{ response?: Record<string, { next_item?: { name?: string; media_item?: { name?: string; artists?: { name?: string }[]; image?: unknown; metadata?: { images?: { path?: string }[] } } } }> }>({ type: 'call_service', domain, service: 'get_queue', target: { entity_id: id }, return_response: true })
      .then(answer => {
        if (request !== this.queueRequest || this.currentPlayer !== id || this.mediaTab !== 'play' && !this.musicFor) return;
        const next = answer.response?.[id]?.next_item;
        const image = next?.media_item?.image, path = typeof image === 'string' ? image : (image as { path?: string } | undefined)?.path ?? next?.media_item?.metadata?.images?.[0]?.path;
        this.queue = next ? { player: id, next: { title: next.media_item?.name ?? next.name ?? '', artist: next.media_item?.artists?.map(a => a.name).filter(Boolean).join(', ') ?? '', image: typeof path === 'string' && /^(https?:|\/)/.test(path) ? path : '' } } : undefined;
        this.queueFetchedAt = Date.now();
      }).catch(() => { if (request === this.queueRequest) { this.queue = undefined; this.queueFetchedAt = 0; this.mediaNotice = tr('La file Music Assistant ne répond pas. Réessayez dans quelques instants.'); } }).finally(() => { if (request === this.queueRequest) this.queueLoading = false; });
  }

  // ——— Climate and covers, opened over the page ———
  private saunaList(): Sauna[] { return this.read.saunas ??= saunas(this.placedAll.map(p => p.room), this.hass?.states ?? {}).filter(s => !s.ids.every(id => this.setAside.has(id))); }
  private saunaOwned(): Set<string> { return new Set(this.saunaList().flatMap(s => [s.power, s.thermometer, s.setpoint].filter((id): id is string => !!id))); }
  private climateIds(includeUnknown = false) {
    const owned = this.saunaOwned(), states = this.hass?.states ?? {};
    const saunaRooms = new Set(this.placedAll.filter(p => isSaunaRoom(p.room, states)).flatMap(p => roomEntityIds(p.room)));
    return Object.keys(states).filter(id => id.startsWith('climate.') && !owned.has(id) && !saunaRooms.has(id) && !this.setAside.has(id) && (includeUnknown || available(states[id])) && !isSaunaThermostat(states[id]!)).sort((a, b) => this.name(a).localeCompare(this.name(b), locale()));
  }
  private heatEstimates = new Map<string, HeatEstimate>();
  private saunaLabel(sa: Sauna) { return sa.status === 'unavailable' ? tr('Sauna indisponible') : sa.status === 'off' ? tr('À l’arrêt') : sa.status === 'ready' ? tr('Prêt') : tr('En chauffe'); }
  private saunaEta(sa: Sauna) {
    let estimate = this.heatEstimates.get(sa.room.id);
    if (!estimate) this.heatEstimates.set(sa.room.id, estimate = new HeatEstimate());
    return estimate.update(sa, Date.now());
  }
  private saunaSession(sa: Sauna) {
    const since = sa.power && sa.status !== 'off' && sa.status !== 'unavailable' ? Date.parse(String(this.state(sa.power)?.last_changed ?? '')) : NaN;
    return Number.isFinite(since) ? Math.max(0, Math.round((Date.now() - since) / 60_000)) : undefined;
  }
  private saunaToggle(sa: Sauna) {
    const id = sa.power;
    if (!id) return;
    const on = sa.status === 'heating' || sa.status === 'ready', domain = domainOf(id);
    if (domain === 'climate') {
      const modes = Array.isArray(this.state(id)?.attributes.hvac_modes) ? (this.state(id)!.attributes.hvac_modes as unknown[]).map(String) : [];
      this.call('climate', 'set_hvac_mode', { entity_id: id, hvac_mode: on ? 'off' : (['heat', 'auto', 'heat_cool'].find(m => modes.includes(m)) ?? 'heat') });
    } else this.call(domain, on ? 'turn_off' : 'turn_on', { entity_id: id });
  }
  private saunaSetpoint(sa: Sauna, value: number) {
    const id = sa.setpoint;
    if (!id) return;
    const clamped = Math.min(sa.max, Math.max(sa.min, Math.round(value)));
    if (id.startsWith('climate.')) this.call('climate', 'set_temperature', { entity_id: id, temperature: clamped });
    else this.call(domainOf(id), 'set_value', { entity_id: id, value: clamped });
  }
  /** A row of the Climat list: the sauna, with what it does now. */
  private saunaSummary(sa: Sauna) {
    const eta = this.saunaEta(sa), reading = sa.current !== undefined && sa.status !== 'off' ? `${this.format(sa.current, 0)} °C` : '';
    const detail = [this.saunaLabel(sa), reading, sa.status === 'heating' && eta ? tr('Prêt dans environ {n} min', { n: eta }) : ''].filter(Boolean).join(' · ');
    return html`<div class="sg"><button class="rw" @click=${() => { this.sub = { type: 'sauna', id: sa.room.id }; }}><span class="ib" style=${sa.status === 'off' || sa.status === 'unavailable' ? '' : `color:${SAUNA_COLOR}`}>${mpIcon('flame', 16)}</span><div><b>${sa.room.name}</b><small>${detail}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button></div>`;
  }
  /** The sauna is started, waited for and stopped, not regulated: a gauge, one big button, its light and its session. */
  private saunaPanel(roomId: string) {
    const close = () => { this.sub = undefined; };
    const sa = this.saunaList().find(s => s.room.id === roomId);
    if (!sa) return html`${this.head(tr('Sauna'), tr('Sauna et bien-être'), nothing, close)}<div class="body"><p class="empty">${tr('Sauna indisponible')}</p></div>`;
    const on = sa.status === 'heating' || sa.status === 'ready', eta = this.saunaEta(sa), session = this.saunaSession(sa);
    const share = on && sa.current !== undefined && sa.target ? Math.max(0, Math.min(1, (sa.current - 20) / (sa.target - 20))) : 0;
    const radius = 70, length = 2 * Math.PI * radius;
    const tone = sa.status === 'ready' ? 'var(--ok,#7de0b0)' : SAUNA_COLOR;
    const light = sa.light && this.state(sa.light);
    return html`${this.head(sa.room.name, tr('Sauna et bien-être'), nothing, close)}<div class="body">
      ${this.layout === 'phone' && this.plan ? this.banner(120, this.viewer({ key: 'sauna', focus: sa.room.id, quiet: true, layer: 'climate' })) : nothing}
      <div class="sauna-gauge" role="img" aria-label=${`${this.saunaLabel(sa)} ${sa.current !== undefined ? `${this.format(sa.current, 0)} °C` : ''}`}>
        <svg viewBox="0 0 180 180" width="190" height="190"><circle cx="90" cy="90" r=${radius} fill="none" stroke="rgba(213,234,255,.14)" stroke-width="10"/><circle cx="90" cy="90" r=${radius} fill="none" stroke=${tone} stroke-width="10" stroke-linecap="round" stroke-dasharray=${`${(share * length).toFixed(1)} ${length.toFixed(1)}`} transform="rotate(-90 90 90)" style="transition:stroke-dasharray .8s ease;filter:drop-shadow(0 0 8px ${tone})"/></svg>
        <div class="sauna-read"><span class="ib" style=${`color:${on ? tone : 'inherit'}`}>${mpIcon('flame', 18)}</span><b>${sa.current !== undefined ? `${this.format(sa.current, 0)}°` : '—'}</b><small>${this.saunaLabel(sa)}</small></div>
      </div>
      <p class="sauna-sub">${[sa.status === 'heating' && eta ? tr('Prêt dans environ {n} min', { n: eta }) : '', sa.target !== undefined ? tr('Consigne {n} °C', { n: this.format(sa.target, 0) }) : '', session !== undefined && on ? tr('Séance : {n} min', { n: session }) : ''].filter(Boolean).join(' · ')}</p>
      ${sa.setpoint && sa.target !== undefined ? html`<div class="dialrow" style="grid-template-columns:auto auto auto">
        <button class="ib round" aria-label=${tr('Baisser la température du sauna')} ?disabled=${sa.target <= sa.min} @click=${() => this.saunaSetpoint(sa, sa.target! - 5)}>${mpIcon('minus', 20)}</button>
        <b style="font-size:22px;min-width:64px;text-align:center">${this.format(sa.target, 0)} °C</b>
        <button class="ib round" aria-label=${tr('Monter la température du sauna')} ?disabled=${sa.target >= sa.max} @click=${() => this.saunaSetpoint(sa, sa.target! + 5)}>${mpIcon('plus', 20)}</button></div>` : nothing}
      ${sa.power ? html`<button class="btn big primary" ?disabled=${sa.status === 'unavailable'} @click=${() => this.saunaToggle(sa)}>${mpIcon('power', 18)}${on ? tr('Arrêter') : tr('Démarrer')}</button>` : nothing}
      ${light ? html`<div class="rlab">${tr('Éclairage')}</div><div class="tgrid">${this.tile(sa.light!, sa.room.name)}</div>` : nothing}
    </div>`;
  }
  private openThermostat(id: string) {
    const sauna = this.saunaList().find(s => s.power === id || s.setpoint === id || s.thermometer === id);
    if (sauna) this.sub = { type: 'sauna', id: sauna.room.id };
    else this.detail = id;
  }
  private openClimate() {
    const ids = this.climateIds(true);
    if (ids.length === 1 && available(this.state(ids[0]!)) && !this.saunaList().length) this.openThermostat(ids[0]!);
    else this.sub = this.sub?.type === 'climate' ? undefined : { type: 'climate', id: '' };
  }
  private climatePanel() {
    const close = () => { this.sub = undefined; };
    const ids = this.climateIds(true), saunaRows = this.saunaList();
    return html`${this.head(tr('Climat'), tr('Toute la maison'), nothing, close)}<div class="body">
      ${saunaRows.map(sa => this.saunaSummary(sa))}
      ${ids.length ? html`<div class="sg">${ids.map(id => { const s = this.state(id); return html`<button class="rw" @click=${() => this.openThermostat(id)}><span class="ib">${mpIcon(entityIcon(id, s), 16)}</span><div><b>${this.name(id)}</b><small>${stateLabel(id, s)} · ${stateDetail(id, s)}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`; })}</div>` : (saunaRows.length ? nothing : html`<p class="empty">${tr('Aucun thermostat détecté pour le moment.')}</p>`)}
    </div>`;
  }
  /** Every shutter, blind and curtain, room by room: where it stands, a bar to move it, and all of them at once. */
  private coversPanel(roomId: string) {
    const close = () => { this.sub = undefined; };
    const rooms = this.placedAll.filter(p => !roomId || p.room.id === roomId), states = this.hass?.states ?? {}, seen = new Set<string>();
    const groups = rooms.map(p => ({ p, ids: roomEntityIds(p.room).filter(id => id.startsWith('cover.') && !seen.has(id) && !!seen.add(id)) })).filter(g => g.ids.length);
    const rest = roomId ? [] : [...new Set(this.entities)].filter(id => id.startsWith('cover.') && !seen.has(id));
    const all = [...groups.flatMap(g => g.ids), ...rest], together = all.filter(id => groupCover(states[id]));
    const counts = tally(all, states);
    const row = (id: string, room = '') => {
      const s = states[id], position = coverPosition(s), features = finite(s?.attributes.supported_features) ?? 0, cover = (service: string, data: Record<string, unknown> = {}) => this.call('cover', service, { entity_id: id, ...data });
      return html`<div class="cv">
        <button class="rw" @click=${() => { this.detail = id; }}><span class="ib">${mpIcon(entityIcon(id, s), 16)}</span><div><b>${this.name(id, room)}</b><small>${stateLabel(id, s)}</small></div></button>
        <span class="end">${features & 1 ? html`<button class="ib" aria-label=${tr('Ouvrir')} title=${tr('Ouvrir')} @click=${() => cover('open_cover')}>${mpIcon('up', 16)}</button>` : nothing}${features & 8 ? html`<button class="ib" aria-label=${tr('Arrêter')} title=${tr('Arrêter')} @click=${() => cover('stop_cover')}>${mpIcon('stop', 14)}</button>` : nothing}${features & 2 ? html`<button class="ib" aria-label=${tr('Fermer#cover')} title=${tr('Fermer#cover')} @click=${() => cover('close_cover')}>${mpIcon('down', 16)}</button>` : nothing}</span>
        ${features & 4 && position !== undefined ? html`<mp-glass-bar horizontal icon="shutter" label=${this.name(id, room)} .min=${0} .max=${100} .step=${1} .value=${position} @mp-control-change=${(e: Event) => cover('set_cover_position', { position: Math.round((e as CustomEvent<{ value: number }>).detail.value) })}></mp-glass-bar>` : nothing}
      </div>`;
    };
    const title = roomId ? rooms[0]?.room.name ?? tr('Ouvrants') : tr('Ouvrants');
    return html`${this.head(title, all.length ? countText(counts, 'covers') : tr('Ouvrants'), nothing, close)}
      <div class="body">
        ${together.length > 1 ? html`<div class="acts"><button class="btn" @click=${() => this.call('cover', 'open_cover', { entity_id: together })}>${tr('Tout ouvrir')}</button><button class="btn" @click=${() => this.call('cover', 'set_cover_position', { entity_id: together.filter(id => (finite(states[id]?.attributes.supported_features) ?? 0) & 4), position: 50 })}>${tr('Mi-ombre')}</button><button class="btn" @click=${() => this.call('cover', 'close_cover', { entity_id: together })}>${tr('Tout fermer')}</button></div>` : nothing}
        ${groups.map(g => html`${roomId ? nothing : html`<div class="rh"><b>${g.p.room.name}</b><small>${(this.spatial?.floors.length ?? 0) > 1 ? g.p.floor.name : ''}</small></div>`}<div class="sg">${g.ids.map(id => row(id, g.p.room.name))}</div>`)}
        ${rest.length ? html`<div class="rh"><b>${tr('Hors du plan')}</b></div><div class="sg">${rest.map(id => row(id))}</div>` : nothing}
        ${all.length ? nothing : html`<p class="empty">${tr('Aucun volet ni store détecté pour le moment.')}</p>`}
      </div>`;
  }
  private subPanel() {
    const sub = this.sub!;
    const body = sub.type === 'shortcuts' ? this.shortcutsPanel() : sub.type === 'bar' ? this.barPanel() : sub.type === 'climate' ? this.climatePanel() : sub.type === 'sauna' ? this.saunaPanel(sub.id) : sub.type === 'covers' ? this.coversPanel(sub.id) : sub.type === 'routines' ? this.routinesPanel() : sub.type === 'routine' ? this.routinePanel()
      : sub.type === 'energy' ? this.energyPanel() : sub.type === 'outdoor' ? this.outdoorPanel() : sub.type === 'access' ? this.accessPanel() : sub.type === 'history' ? this.historyPanel() : sub.type === 'backup' ? this.backupPanel() : sub.type === 'users' ? this.usersPanel() : sub.type === 'guest' ? this.guestPanel() : sub.type === 'appearance' ? this.appearancePanel() : sub.type === 'customize' ? this.customizePanel() : sub.type === 'educate' ? this.educatePanel() : this.saverPanel();
    return html`<section class=${`${this.layout === 'phone' ? 'main' : 'side'} panel card glass`}>${body}</section>`;
  }

  // ——— Who is home, search and voice, alerts ———
  private setPrefs(change: Partial<NexusPrefs>) {
    this.prefs = { ...this.prefs, ...change };
    writePrefs(this.prefs);
    this.toggleAttribute('comfort', this.prefs.comfort);
  }
  private get persons(): Person[] { return this.prefs.people ? people(this.hass?.states ?? {}) : []; }
  private avatar(person: Person, size: number, index: number) {
    const gradient = AVATAR_TONES[index % AVATAR_TONES.length]!;
    return html`<span class="av" style=${`width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px;${person.picture ? `background-image:url("${person.picture.replace(/"/g, '%22')}")` : `background:${gradient}`}`}>${person.picture ? nothing : person.name.trim().charAt(0).toLocaleUpperCase(locale())}</span>`;
  }
  /** The faces of those at home, side by side in the header of the home page. */
  private whoStack() {
    const home = this.persons.filter(p => p.home), all = this.persons;
    if (!home.length) return nothing;
    const label = tr('À la maison : {names}', { names: home.map(p => p.name).join(', ') });
    return html`<span class="who stack" role="img" aria-label=${label} title=${label}>${home.slice(0, 4).map(p => this.avatar(p, 28, all.indexOf(p)))}</span>`;
  }
  private whoRow() {
    const all = this.persons;
    if (!all.length) return nothing;
    return html`<div class="rlab">${tr('À la maison')}</div><div class="who row">${all.map((p, i) => html`<button class=${`p ${p.home ? '' : 'away'}`} @click=${() => { this.detail = p.id; }}>${this.avatar(p, 44, i)}<i class="d"></i><small>${p.name.split(/\s+/)[0]}</small></button>`)}</div>`;
  }
  private roomOfEntity = (id: string) => this.placeOf(id)?.room.name;
  /** The most serious thing to look at on each floor, for the lift of the plan. */
  private get floorNotes(): Record<string, string> {
    const notes: Record<string, string> = {}, plan = this.plan;
    if (!plan || plan.floors.length < 2) return notes;
    const alerts = this.alerts.filter(a => a.level === 'alarm' || a.level === 'security' || a.kind === 'sauna' || a.kind === 'heating-open');
    for (const floor of plan.floors) {
      const ids = new Set(floor.rooms.flatMap(roomEntityIds)), found = (['alarm', 'security', 'house'] as const).map(level => alerts.find(a => a.level === level && ids.has(a.entity))).find(Boolean);
      if (found) notes[floor.id] = this.name(found.entity);
    }
    return notes;
  }
  private get alerts(): Alert[] { return this.read.alerts ??= this.readAlerts(); }
  private readAlerts(): Alert[] {
    const states = this.hass?.states ?? {};
    const ready = this.saunaList().filter(s => s.status === 'ready' && s.power).map((s): Alert => ({ key: `sauna|${s.power}|${states[s.power!]?.last_changed ?? ''}`, level: 'house', kind: 'sauna', entity: s.power!, room: s.room.name }));
    return [...houseAlerts(states, this.roomOfEntity, this.entrances), ...ready];
  }
  private checkAnnouncements() {
    if (this.announceMode === 'off' || !this.hass) { this.announcements.reset(); return; }
    const alerts = this.alerts.filter(a => this.announceMode === 'all' || a.level === 'alarm');
    const ready = document.visibilityState === 'visible' && !this.overlay && !this.announcementSpeech && this.spoken.speak !== 'off' && !(this.prefs.quietNight && inQuietHours());
    const alert = this.announcements.next(alerts, Date.now(), ready);
    if (!alert) return;
    const message = alert.kind === 'battery' ? tr('Batterie faible') : alert.kind === 'heating-open' ? tr('En marche avec une fenêtre ouverte') : alert.kind === 'open' ? tr('Ouvert') : alert.kind === 'unlocked' ? tr('Déverrouillé') : alert.kind === 'update' ? tr('Mise à jour disponible') : alert.kind === 'sauna' ? tr('Le sauna est prêt') : tr('Alerte');
    const speech = this.announcementSpeech = speakOnDevice(alert.kind === 'sauna' ? `${message}.` : `${message} : ${this.name(alert.entity)}.`, locale());
    void speech.done.then(() => { if (this.announcementSpeech === speech) this.announcementSpeech = undefined; });
  }
  private headerActions() {
    const count = unseen(this.alerts, this.prefs).length;
    const bell = count ? tr('Alertes : {n} à voir', { n: count }) : tr('Alertes');
    const next = this.timerSnap.timers[0];
    const chip = next ? html`<button class="tchip" aria-label=${tr('Minuteurs et réveils')} title=${tr('Minuteurs et réveils')} @click=${() => { this.overlay = 'timers'; }}>${mpIcon(next.kind === 'alarm' ? 'bell' : 'clock', 15)}<span>${next.kind === 'alarm' && !next.snoozed ? clockLabel(next, locale()) : countdown(this.timerFeed?.left(next) ?? 0)}</span></button>` : nothing;
    return html`${chip}<button class=${`ib orbb ${this.wakeState === 'armed' && !this.wakeGuard.remaining() ? 'armed' : ''}`} aria-label=${tr('Parler à Nexus')} title=${this.wakeGuard.remaining() ? tr('Mot d’éveil en pause après plusieurs réveils sans demande. Il reprend dans une minute.') : this.wakeState === 'armed' ? tr('À l’écoute de « {word} »', { word: this.wakeName() }) : tr('Parler à Nexus')} @click=${() => this.openVoice()}><i class="orb"></i></button>
      <button class="ib" aria-label=${tr('Rechercher')} title=${tr('Rechercher')} @click=${() => this.openOverlay('search')}>${mpIcon('search', 17)}</button>
      <button class="ib bell" aria-label=${bell} title=${bell} @click=${() => this.openOverlay('alerts')}>${mpIcon('bell', 17)}${count ? html`<span class="bdg">${count > 9 ? '9+' : count}</span>` : nothing}</button>`;
  }
  private openOverlay(which: 'search'|'alerts') {
    this.overlay = which; this.query = ''; this.answer = undefined; this.conversationId = undefined;
    if (which === 'search') void this.updateComplete.then(() => (this.renderRoot.querySelector('.srch input') as HTMLInputElement | null)?.focus());
  }
  private closeOverlay = () => {
    if (this.overlay === 'voice' && this.wakeAttempt && this.handsFreeTurns === 0 && !this.voiceHeard && !this.answer) {
      const wait = this.wakeGuard.unanswered();
      if (wait) { clearTimeout(this.wakeCooldownTimer); this.wakeCooldownTimer = window.setTimeout(() => { this.wakeCooldownTimer = undefined; this.requestUpdate(); }, wait); }
    }
    this.wakeAttempt = false;
    // Closed while Nexus still waited for the request it was woken for: a false wake, which the word learns.
    if (this.overlay === 'voice' && this.handsFree && this.handsFreeTurns === 0 && this.voiceState === 'listening' && !this.voiceHeard) this.teachWake('cancelled');
    if (this.overlay === 'enroll') { this.enrollStop.stop?.(); this.enroll = undefined; }
    if (this.overlay === 'ring' && this.hass) void stopRing(this.hass).catch(() => undefined);
    this.wakeLesson = undefined;
    this.overlay = ''; this.invitation = undefined; this.stopListening(); this.endVoice();
  };
  /** The rooms, devices and actions whose name holds what was typed, then Assist for anything else. */
  private searchPanel() {
    const q = fold(this.query.trim()), states = this.hass?.states ?? {};
    const rooms = q ? this.placedAll.filter(p => fold(p.room.name).includes(q)).slice(0, 4) : [];
    const devices = q ? Object.values(states).filter(s => available(s) && !this.setAside.has(s.entity_id) && ['light', 'switch', 'cover', 'climate', 'media_player', 'fan', 'lock', 'scene', 'script', 'sensor', 'binary_sensor', 'input_boolean', 'vacuum'].includes(domainOf(s.entity_id))
      && fold(String(s.attributes.friendly_name ?? s.entity_id)).includes(q)).sort((a, b) => Number(SWITCHED.includes(domainOf(b.entity_id))) - Number(SWITCHED.includes(domainOf(a.entity_id)))).slice(0, 10) : [];
    const offRooms = rooms.filter(p => this.lightsIn(roomEntityIds(p.room)).some(id => this.on(id)));
    const voice = !!speechRecognition(), nexus = !!nexusAgent(this.hass);
    const roomRow = (p: PlacedRoom) => { const lit = this.lightsIn(roomEntityIds(p.room)).filter(id => this.on(id)).length, t = this.temperature(p.room); return html`<button class="rw" @click=${() => { this.closeOverlay(); const path = this.areaPath(p.room.areaId); if (path) this.go(path); else this.room = p.room.id; }}><span class="ib">${mpIcon(roomIcon(p.room.name), 16)}</span><div><b>${p.room.name}</b><small>${[lit ? tr('{n} lumière|{n} lumières', { n: lit }) : '', t ? `${this.format(t.value)}°` : '', p.floor.name].filter(Boolean).join(' · ')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`; };
    const deviceRow = (s: HAState) => { const id = s.entity_id, switched = SWITCHED.includes(domainOf(id)), run = !!RUN_SERVICES[domainOf(id)]; return html`<div class="rw"><span class="ib">${mpIcon(entityIcon(id, s), 16)}</span><button class="txt" @click=${() => { this.detail = id; }}><b>${this.name(id)}</b><small>${[stateLabel(id, s), this.roomOfEntity(id) ?? ''].filter(Boolean).join(' · ')}</small></button>
      <span class="end">${switched ? html`<button role="switch" aria-checked=${this.on(id)} aria-label=${this.name(id)} @click=${() => this.act(id)}><span class=${`tgl ${this.on(id) ? '' : 'off'}`}></span></button>` : run ? html`<button class="pill" @click=${() => this.act(id)}>${mpIcon('play', 13)}${tr('Lancer')}</button>` : mpIcon('arrow', 16)}</span></div>`; };
    return html`<div class="hd srch">
        <label class="inp">${mpIcon('search', 17)}<input type="search" .value=${this.query} placeholder=${tr('Pièce, appareil, question…')} aria-label=${tr('Rechercher')} @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value; this.answer = undefined; }} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter' && this.query.trim()) void this.ask(this.query.trim()); }}></label>
        <button class=${`ib micb ${this.listening ? 'on' : ''}`} aria-label=${nexus ? tr('Parler à Nexus') : tr('Parler à Assist')} title=${voice || canRecord() ? (nexus ? tr('Parler à Nexus') : tr('Parler à Assist')) : tr('La dictée n’est pas disponible dans ce navigateur.')} ?disabled=${!voice && !canRecord()} @click=${() => canRecord() ? this.openVoice() : this.listening ? this.stopListening() : this.listen()}>${mpIcon('mic', 18)}</button>
        <button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button>
      </div>
      <div class="body">
        ${this.listening ? html`<div class="voice"><div class="mic">${mpIcon('mic', 30)}</div><div class="muted">${tr('J’écoute…')}</div><div class="serif">${this.query}</div></div>` : nothing}
        ${this.answer ? html`<div class="live glass answer"><span class="ib">${mpIcon('sparkle', 16)}</span><div><small>${nexus ? 'Nexus' : tr('Assist · Home Assistant')}</small><b>${this.answer.text}</b>${this.answer.touched?.length ? html`<div class="houses touched">${this.answer.touched.slice(0, 8).map(id => html`<button class="pill" @click=${() => { this.detail = id; }}>${mpIcon(entityIcon(id, states[id]), 13)}${[this.name(id), this.roomOfEntity(id)].filter(Boolean).join(' · ')}</button>`)}</div>` : nothing}</div></div>` : nothing}
        ${rooms.length ? html`<div class="rlab">${tr('Pièces')}</div><div class="sg">${rooms.map(roomRow)}</div>` : nothing}
        ${devices.length ? html`<div class="rlab">${tr('Appareils')}</div><div class="sg">${devices.map(deviceRow)}</div>` : nothing}
        ${offRooms.length ? html`<div class="rlab">${tr('Actions')}</div><div class="sg">${offRooms.map(p => html`<button class="rw" @click=${() => this.allOff(roomEntityIds(p.room))}><span class="ib">${mpIcon('power', 16)}</span><div><b>${tr('Éteindre : {room}', { room: p.room.name })}</b><small>${tr('Toutes les lumières de la pièce')}</small></div></button>`)}</div>` : nothing}
        ${q ? html`<button class="rw ask" @click=${() => void this.ask(this.query.trim())}><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${nexus ? tr('Demander à Nexus : « {text} »', { text: this.query.trim() }) : tr('Demander à Assist : « {text} »', { text: this.query.trim() })}</b><small>${tr('Entrée pour envoyer')}</small></div></button>`
          : html`<p class="muted" style="margin:0">${nexus ? tr('Cherchez une pièce ou un appareil, ou parlez à Nexus :') : tr('Cherchez une pièce ou un appareil, ou parlez à Assist :')}</p><div class="houses">${[tr('Éteins tout au salon'), tr('Quelle température fait-il ?'), tr('Mets de la musique dans la cuisine')].map(text => html`<button class="pill" @click=${() => { this.query = text; void this.ask(text); }}>« ${text} »</button>`)}</div>`}
      </div>`;
  }
  private async ask(text: string, voice = false) {
    const hass = this.hass;
    if (!hass || !this.online) return;
    if (voice && language() === 'fr' && this.pendingVoiceRoutine) {
      const pending = this.pendingVoiceRoutine;
      this.pendingVoiceRoutine = undefined;
      const result = confirmation(text);
      if (result === 'yes') {
        if (Date.now() > pending.expires) { this.answer = { text: 'La proposition a expiré. Redemandez-moi de créer la routine.' }; return; }
        if (this.mediaReadOnlyGuest) { this.answer = { text: 'Cet accès invité est en lecture seule.' }; return; }
        if (!hass.user?.is_admin || !hass.fetchWithAuth) { this.answer = { text: 'Un compte administrateur est nécessaire pour enregistrer cette routine.' }; return; }
        try {
          const response = await hass.fetchWithAuth(`/api/config/automation/config/${automationId()}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(voiceRoutineAutomation(pending.routine)) });
          this.answer = { text: response.ok ? `La routine « ${pending.routine.phrase} » est enregistrée dans Home Assistant.` : 'Home Assistant a refusé la routine ; elle n’a pas été enregistrée.' };
        } catch { this.answer = { text: 'Je n’ai pas pu joindre Home Assistant. Vérifiez les routines avant de réessayer.' }; }
        return;
      }
      if (result === 'no') { this.answer = { text: 'D’accord, la routine est annulée.' }; return; }
      this.answer = { text: 'La proposition est annulée. Redemandez-moi de créer la routine si vous le souhaitez.' };
      return;
    }
    if (voice && language() === 'fr' && isVoiceRoutineRequest(text)) {
      if (this.mediaReadOnlyGuest) { this.answer = { text: 'Cet accès invité est en lecture seule.' }; return; }
      if (!hass.user?.is_admin) { this.answer = { text: 'Un compte administrateur est nécessaire pour créer une routine.' }; return; }
      const placed = this.placedAll;
      const scope = (name: string, ids: string[]): VoiceScope => ({ name, lights: ids.filter(id => id.startsWith('light.') && !!hass.states[id] && !this.setAside.has(id)), covers: ids.filter(id => id.startsWith('cover.') && !!hass.states[id] && !this.setAside.has(id)) });
      const scopes: VoiceScope[] = placed.map(p => scope(p.room.name, roomEntityIds(p.room)));
      const floors = new Map<string, { name: string; ids: string[] }>();
      for (const p of placed) { const floor = floors.get(p.floor.id) ?? { name: p.floor.name, ids: [] }; floor.ids.push(...roomEntityIds(p.room)); floors.set(p.floor.id, floor); }
      for (const floor of floors.values()) scopes.push(scope(floor.name, floor.ids));
      const routine = parseVoiceRoutine(text, scopes);
      if (!routine) { this.answer = { text: 'Je ne peux pas préparer cette routine sans ambiguïté. Dites par exemple : quand je dis bonne nuit, éteins les lumières du salon. Chaque action doit préciser sa pièce.' }; return; }
      this.pendingVoiceRoutine = { routine, expires: Date.now() + 60_000 };
      this.handsFree = true;
      this.answer = { text: `Je propose : quand vous dites « ${routine.phrase} », ${routine.summary}. Confirmez-vous l’enregistrement ? Dites oui pour confirmer ou non pour annuler.` };
      return;
    }
    if (language() === 'fr' && wantsHouseSummary(text)) {
      const report = houseSummary(hass.states, this.alerts);
      const lights = tally(Object.keys(hass.states).filter(id => id.startsWith('light.')), hass.states);
      const incomplete = !Object.keys(hass.states).length || report.unavailable > 0 || this.entrances.unknown.length > 0;
      const descriptions: Record<Alert['kind'], string> = { sauna: 'sauna prêt', alarm: 'alarme détectée', open: 'ouvert', unlocked: 'serrure non verrouillée', battery: 'batterie faible', 'heating-open': 'chauffage ou climatisation en marche avec une ouverture', update: 'mise à jour disponible' };
      const details = report.alerts.slice(0, 4).map(a => `${this.name(a.entity)} : ${descriptions[a.kind]}${a.room ? `, ${a.room}` : ''}`);
      const messages = [!lights.total || lights.unknown === lights.total ? 'État des lumières indisponible.' : report.lights ? `${report.lights} lumière${report.lights > 1 ? 's sont allumées' : ' est allumée'}.` : 'Aucune lumière allumée signalée.'];
      if (details.length) messages.push(`Points à vérifier : ${details.join(' ; ')}${report.alerts.length > details.length ? ` ; et ${report.alerts.length - details.length} autre(s)` : ''}.`);
      else if (!incomplete) messages.push('Aucune alerte détectée par les capteurs disponibles.');
      if (incomplete) messages.push('Bilan incomplet.');
      if (report.unavailable) messages.push(`${report.unavailable} entité${report.unavailable > 1 ? 's sont indisponibles ou sans état' : ' est indisponible ou sans état'}.`);
      this.answer = { text: messages.join(' ') };
      return;
    }
    const roomRequest = language() === 'fr' && this.spatial?.enabled ? roomOverviewRequest(text, this.placedAll) : undefined;
    if (roomRequest && (roomRequest.matches.length || /ce qui se passe|la situation|la pi[eè]ce|le plan/i.test(text))) {
      if (roomRequest.matches.length !== 1) {
        this.answer = { text: roomRequest.matches.length ? 'Plusieurs pièces portent ce nom. Choisissez la pièce sur le plan pour éviter toute confusion.' : 'Je ne trouve pas cette pièce sur le plan.' };
        return;
      }
      const placed = roomRequest.matches[0]!;
      const house = planBuildings(this.spatial!).find(h => h.floors.some(f => f.id === placed.floor.id));
      if (!house || house.floors.flatMap(f => f.rooms).filter(r => r.id === placed.room.id).length !== 1) {
        this.answer = { text: 'Je ne peux pas repérer cette pièce sans ambiguïté sur le plan. Sélectionnez-la directement.' };
        return;
      }
      this.stopReplay();
      if (house) this.chooseHouse(house.building.id);
      this.room = placed.room.id;
      this.full = true;
      if (this.saving) this.wake();
      const report = roomOverview(placed.room, hass.states, hass.config?.unit_system?.temperature ?? '°C');
      const details: string[] = [];
      if (report.temperature) details.push(`température ${this.format(report.temperature.value)} ${report.temperature.unit}`);
      if (report.lights) details.push(`${report.lights} lumière${report.lights > 1 ? 's allumées' : ' allumée'}`);
      if (report.open) details.push(`${report.open} ouverture${report.open > 1 ? 's signalées ouvertes' : ' signalée ouverte'}`);
      for (const climate of report.climate.slice(0, 2)) {
        const action = climate.action === 'heating' ? 'chauffe' : climate.action === 'cooling' ? 'refroidit' : climate.action === 'idle' ? 'en attente' : undefined;
        details.push(`${this.name(climate.id)} : ${action ?? stateLabel(climate.id, hass.states[climate.id])}`);
      }
      if (report.unavailable) details.push(`${report.unavailable} équipement${report.unavailable > 1 ? 's indisponibles' : ' indisponible'}`);
      this.answer = { text: details.length ? `${placed.room.name} : ${details.join(' ; ')}.` : `${placed.room.name} est affiché sur le plan. Aucun état utile n’est disponible pour le moment.` };
      return;
    }
    const diagnosis = language() === 'fr' ? diagnosticTarget(text, hass.states) : undefined;
    if (diagnosis) {
      const unavailable = diagnosis.state === 'unavailable' || diagnosis.state === 'unknown';
      this.answer = { text: unavailable
        ? `${this.name(diagnosis.entity_id)} est signalé sans état disponible par Home Assistant. Je ne peux pas déterminer la cause ; vérifiez son alimentation et sa connexion.`
        : `Home Assistant indique pour ${this.name(diagnosis.entity_id)} : ${stateLabel(diagnosis.entity_id, diagnosis)}. Cet état seul ne permet pas de déterminer la cause du problème.` };
      return;
    }
    const voicePlayers = voice && language() === 'fr' ? this.players.map(id => hass.states[id]).filter((state): state is HAState => !!state) : [];
    const transfer = voicePlayers.length ? voiceTransfer(text, voicePlayers, this.roomOfEntity, id => this.isMusicAssistantPlayer(id)) : undefined;
    if (transfer) {
      if (this.mediaReadOnlyGuest) { this.answer = { text: 'Cet accès invité est en lecture seule.' }; return; }
      if (typeof transfer === 'string') { this.answer = { text: transfer === 'ambiguous' ? 'Plusieurs lecteurs correspondent. Précisez le lecteur ou la pièce.' : 'Je ne trouve pas de source et de destination Music Assistant disponibles.' }; return; }
      try { await hass.callService('music_assistant', 'transfer_queue', { entity_id: transfer.target, source_player: transfer.source, auto_play: true }); this.answer = { text: `Lecture transférée vers ${this.name(transfer.target)}.`, touched: [transfer.target] }; }
      catch { this.answer = { text: 'Le transfert a échoué. Vérifiez Music Assistant et les lecteurs.' }; }
      return;
    }
    const mediaCommand = voicePlayers.length ? voiceMedia(text, voicePlayers) : undefined;
    if (mediaCommand) {
      if (this.mediaReadOnlyGuest) { this.answer = { text: 'Cet accès invité est en lecture seule.' }; return; }
      if (mediaCommand.kind !== 'action') { this.answer = { text: mediaCommand.kind === 'ambiguous' ? 'Plusieurs lecteurs sont actifs. Précisez le lecteur ou la pièce.' : 'Aucun lecteur disponible ne permet cette commande.' }; return; }
      const { service, entity_id, volume_level, message } = mediaCommand.action;
      try { await hass.callService('media_player', service, { entity_id, ...(volume_level !== undefined ? { volume_level } : {}) }); this.answer = { text: message, touched: [entity_id] }; }
      catch { this.answer = { text: 'La commande multimédia a échoué. Vérifiez le lecteur et les autorisations.' }; }
      return;
    }
    this.answer = { text: tr('Je réfléchis…') };
    const householdAnswer = await householdRequest(hass, text, language(), this.mediaReadOnlyGuest);
    if (householdAnswer !== undefined) { this.answer = { text: householdAnswer }; return; }
    try {
      const query = voice ? withScreenArea(text, language(), this.prefs.screenArea, this.areas) : text;
      const reply = await askAssist(hass, query, language(), this.conversationId);
      this.conversationId = reply.conversationId;
      this.answer = { text: reply.text || (reply.failed ? tr('Je n’ai pas compris.') : tr('C’est fait.')), touched: reply.touched };
    } catch (error) {
      // Home Assistant says why it refused: showing it beats a message that sends the household looking in the wrong place.
      const said = (error as { message?: string } | undefined)?.message?.trim();
      this.answer = { text: said || (nexusAgent(hass) ? tr('Nexus ne répond pas. Vérifiez l’intégration MP Nexus dans Home Assistant.') : tr('Assist ne répond pas. Vérifiez qu’il est activé dans Home Assistant.')) };
    }
  }
  private recognition?: { stop(): void };
  private listen() {
    const Recognition = speechRecognition();
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = locale(); recognition.interimResults = true;
    recognition.onresult = (event: SpeechEvent) => {
      const result = event.results[event.results.length - 1];
      this.query = Array.from(event.results).map(r => r[0]?.transcript ?? '').join(' ');
      if (result?.isFinal) { this.stopListening(); void this.ask(this.query.trim()); }
    };
    recognition.onend = () => { this.listening = false; };
    recognition.onerror = () => { this.listening = false; };
    this.recognition = recognition; this.listening = true; this.answer = undefined;
    recognition.start();
  }
  private stopListening() { this.recognition?.stop(); this.recognition = undefined; this.listening = false; }
  /** The alerts of the house, the most serious first, with a silent night that lets only alarms through. */
  private alertsPanel() {
    const alerts = this.alerts, states = this.hass?.states ?? {}, fresh = new Set(unseen(alerts, this.prefs).map(a => a.key));
    const groups: [AlertLevel, 'Alarmes'|'Sécurité'|'Maison'|'Infos'][] = [['alarm', 'Alarmes'], ['security', 'Sécurité'], ['house', 'Maison'], ['info', 'Infos']];
    const row = (a: Alert) => {
      const s = states[a.entity], name = this.name(a.entity), when = since(s);
      const detail = a.kind === 'battery' ? tr('Batterie faible · {n} %', { n: this.format(a.value ?? 0, 0) }) : a.kind === 'heating-open' ? tr('En marche avec une fenêtre ouverte') : a.kind === 'update' ? tr('Mise à jour disponible') : a.kind === 'sauna' ? tr('Le sauna est prêt') : stateLabel(a.entity, s);
      const icon: MPIconName = a.kind === 'alarm' ? 'alarm' : a.kind === 'open' ? 'window' : a.kind === 'unlocked' ? 'lock' : a.kind === 'battery' ? 'battery' : a.kind === 'heating-open' ? 'thermo' : a.kind === 'sauna' ? 'flame' : 'download';
      return html`<div class=${`al ${a.level} ${fresh.has(a.key) ? 'new' : ''}`}><span class="ib">${mpIcon(icon, 16)}</span><div><b>${name}</b><small>${[detail, a.room ?? '', a.kind === 'battery' ? '' : when ?? ''].filter(Boolean).join(' · ')}</small></div>
        ${a.kind === 'heating-open' ? html`<button class="pill" @click=${() => this.call('climate', 'set_hvac_mode', { entity_id: a.entity, hvac_mode: 'off' })}>${tr('Couper')}</button>` : a.kind === 'update' && this.hass?.user?.is_admin ? html`<a class="pill" href="/config/updates">${tr('Voir')}</a>` : html`<button class="pill" @click=${() => { this.detail = a.entity; }}>${tr('Voir')}</button>`}</div>`;
    };
    return html`${this.head(tr('Alertes'), alerts.length ? tr('{n} à voir|{n} à voir', { n: fresh.size }) : tr('Tout va bien'), html`<button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button>`)}
      <div class="body">
        ${alerts.length ? groups.map(([level, label]) => { const list = alerts.filter(a => a.level === level); return list.length ? html`<div class="rlab">${tr(label)}</div>${list.map(row)}` : nothing; }) : html`<p class="empty">${tr('Aucune alerte : tout est en ordre à la maison.')}</p>`}
        <div class="live glass"><span class="ib" style="color:#c9b8ff">${mpIcon('moon', 16)}</span><div><b>${tr('Nuit silencieuse')}</b><small>${tr('{from} – {to} · seules les alarmes comptent', { from: `${QUIET_FROM}:00`, to: `${QUIET_TO}:00` })}</small></div>
          <button class="end" role="switch" aria-checked=${this.prefs.quietNight} aria-label=${tr('Nuit silencieuse')} @click=${() => this.setPrefs({ quietNight: !this.prefs.quietNight })}><span class=${`tgl ${this.prefs.quietNight ? '' : 'off'}`}></span></button></div>
        ${fresh.size ? html`<button class="btn" @click=${() => this.setPrefs({ seen: [...new Set([...this.prefs.seen, ...alerts.map(a => a.key)])] })}>${mpIcon('check', 16)}${tr('Tout marquer comme lu')}</button>` : nothing}
      </div>`;
  }
  // ——— Timers and alarms: counted by Home Assistant, rung on every open screen ———
  private keepTimers() {
    const hass = this.hass;
    if (!hass) return;
    if (this.timerFeedFor !== hass.connection) {
      this.stopTimers();
      this.timerFeedFor = hass.connection;
      const feed = this.timerFeed = new TimerFeed(hass, snapshot => { this.timerSnap = snapshot; this.syncRing(); });
      void feed.start();
    }
    const counting = this.timerSnap.timers.length > 0;
    if (counting && !this.timerTicker) this.timerTicker = window.setInterval(() => { this.timerTick++; }, 1000);
    else if (!counting && this.timerTicker) { clearInterval(this.timerTicker); this.timerTicker = undefined; }
    if (this.overlay === 'timers' && !counting) this.overlay = '';
  }
  private stopTimers() {
    this.timerFeed?.stop(); this.timerFeed = undefined; this.timerFeedFor = undefined;
    clearInterval(this.timerTicker); this.timerTicker = undefined;
    this.ringing?.sound.stop(); this.ringing = undefined;
  }
  /** Rings while something rings, on whatever page is open; stops when it was stopped on any screen. */
  private syncRing() {
    const rings = this.timerSnap.ringing, key = rings.map(r => r.id).join(',');
    if (!rings.length) {
      this.ringing?.sound.stop(); this.ringing = undefined;
      this.ringBlocked = false;
      if (this.overlay === 'ring') this.overlay = '';
      return;
    }
    if (this.overlay === 'voice') this.endVoice();
    if (this.ringing?.key !== key) {
      this.ringing?.sound.stop();
      this.ringBlocked = false;
      this.ringing = { key, sound: ringSound(rings.some(r => r.kind === 'alarm') ? 'alarm' : 'timer', blocked => { this.ringBlocked = blocked; this.requestUpdate(); }) };
    }
    if (this.overlay !== 'ring' && this.overlay !== 'enroll') {
      this.overlay = 'ring';
    }
  }
  private ringPanel() {
    const hass = this.hass, rings = this.timerSnap.ringing;
    const ring: Ring | undefined = rings.find(r => r.kind === 'alarm') ?? rings[0];
    if (!ring || !hass) return nothing;
    const alarm = ring.kind === 'alarm';
    return html`<div class="hd"><b class="vtitle">${alarm ? tr('Réveil') : tr('Minuteur')}</b></div>
      <div class="body nexus-voice ringp">
        <div class="ringbell">${mpIcon(alarm ? 'bell' : 'clock', 40)}</div>
        <div class="said serif">${ring.label || (alarm ? tr('C’est l’heure !') : tr('Minuteur terminé'))}</div>
        ${rings.length > 1 ? html`<p class="muted small">${tr('{n} sonneries en cours', { n: rings.length })}</p>` : nothing}
        ${this.ringBlocked ? html`<p class="note warn">${tr('La lecture a été bloquée sur cet écran.')}</p><button class="btn" @click=${() => this.ringing?.sound.retry()}>${tr('Activer la sonnerie')}</button>` : nothing}
        <button class="btn primary" @click=${() => { void stopRing(hass).catch(() => undefined); }}>${tr('Arrêter')}</button>
        <button class="btn" @click=${() => { for (const r of rings) void snoozeRing(hass, r, alarm ? 9 * 60 : 60).catch(() => undefined); }}>${alarm ? tr('Reporter de 9 min') : tr('+ 1 min')}</button>
      </div>`;
  }
  private timersPanel() {
    const hass = this.hass, items = this.timerSnap.timers;
    const days = (item: TimerItem) => !item.days?.length ? '' : item.days.length === 7 ? tr('tous les jours') : item.days.length === 5 && item.days.every(d => d < 5) ? tr('en semaine')
      : item.days.map(d => new Date(2024, 0, 1 + d).toLocaleDateString(locale(), { weekday: 'short' })).join(', ');
    const row = (item: TimerItem) => {
      const alarm = item.kind === 'alarm' && !item.snoozed;
      const title = item.label || (alarm ? tr('Réveil') : tr('Minuteur'));
      const sub = alarm ? [clockLabel(item, locale()), days(item)].filter(Boolean).join(' · ') : `${tr('Il reste {time}', { time: countdown(this.timerFeed?.left(item) ?? 0) })}${item.snoozed ? ` · ${tr('Reporté')}` : ''}`;
      return html`<div class="al"><span class="ib">${mpIcon(item.kind === 'alarm' ? 'bell' : 'clock', 16)}</span><div><b>${title}</b><small>${sub}</small></div>
        <button class="pill" @click=${() => { if (hass) void cancelTimer(hass, item).catch(() => undefined); }}>${tr('Annuler')}</button></div>`;
    };
    return html`${this.head(tr('Minuteurs et réveils'), '', html`<button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button>`)}
      <div class="body">${items.length ? items.map(row) : html`<p class="empty">${tr('Aucun minuteur ni réveil. Dites : « Nexus, mets un minuteur de 10 minutes ».')}</p>`}</div>`;
  }
  private overlayPanel() {
    return html`<div class="scrim" @click=${this.closeOverlay}></div><section class=${`modal panel glass ${this.overlay}`} role="dialog" aria-modal="true" aria-label=${this.overlay === 'search' ? tr('Rechercher') : this.overlay === 'invite' ? tr('Invitation') : this.overlay === 'voice' ? 'Nexus' : this.overlay === 'enroll' ? tr('Créer un mot d’éveil') : this.overlay === 'timers' ? tr('Minuteurs et réveils') : this.overlay === 'ring' ? tr('Minuteur') : tr('Alertes')}>${this.overlay === 'search' ? this.searchPanel() : this.overlay === 'invite' ? this.invitePanel() : this.overlay === 'voice' ? this.voicePanel() : this.overlay === 'enroll' ? this.enrollPanel() : this.overlay === 'timers' ? this.timersPanel() : this.overlay === 'ring' ? this.ringPanel() : this.alertsPanel()}</section>`;
  }

  // ——— Éduquer Nexus: guided lessons, and what the home taught it ———
  private async refreshFacts() {
    if (this.hass) { try { this.facts = await loadFacts(this.hass); } catch { /* An older integration has no lessons. */ } }
    this.requestUpdate();
  }
  /** A lesson is a conversation Nexus leads: it asks, the person answers aloud, and each useful answer becomes a fact. */
  private startLesson(id: string) {
    const hass = this.hass;
    if (!hass) return;
    unlockAudio();
    this.handsFree = true; this.handsFreeTurns = 0; this.lesson = id;
    this.overlay = 'voice'; this.query = ''; this.answer = undefined; this.conversationId = undefined; this.voiceHeard = '';
    const turn = ++this.voiceTurn;
    this.voiceState = 'thinking';
    void (async () => {
      await this.ask(lessonMarker(id));
      const reply = this.answer as { text: string } | undefined;
      if (turn !== this.voiceTurn || !reply) { if (turn === this.voiceTurn) this.voiceState = 'idle'; return; }
      await this.say(reply.text, turn);
      void this.refreshFacts();
    })();
  }
  private async teach() {
    const hass = this.hass, text = this.factText.trim();
    if (!hass || !text) return;
    try { this.facts = await addFact(hass, text); this.factText = ''; this.factNote = ''; }
    catch { this.factNote = tr('Nexus ne garde pas les mots de passe ni les codes.'); }
    this.requestUpdate();
  }
  private educatePanel() {
    const hass = this.hass, listing = this.facts;
    const names: Record<string, string> = { maison: tr('Maison'), pieces: tr('Pièces'), appareils: tr('Appareils'), habitudes: tr('Habitudes'), ambiances: tr('Ambiances'), style: tr('Style'), autre: tr('Autre') };
    return html`${this.head(tr('Éduquer Nexus'), tr('Nexus apprend ce que vous lui dites'), nothing, this.back)}
      <div class="body">
        <p class="note info">${tr('Chaque réponse utile devient un fait retenu pour la maison. Une leçon utilise quelques requêtes IA.')}</p>
        <div class="rlab">${tr('Leçons')}</div>
        <div class="sg">${(listing?.lessons ?? []).map(l => { const known = listing?.progress[l.id] ?? 0; return html`<button class="rw" @click=${() => this.startLesson(l.id)}><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr(l.title as Parameters<typeof tr>[0])}</b><small>${tr(l.blurb as Parameters<typeof tr>[0])}${known ? ` · ${tr('{n} fait|{n} faits', { n: known })}` : ''}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`; })}</div>
        <div class="rlab">${tr('Ajouter un fait')}</div>
        <form class="sg" style="display:flex;gap:8px" @submit=${(e: Event) => { e.preventDefault(); void this.teach(); }}>
          <input style="flex:1" maxlength="200" .value=${this.factText} placeholder=${tr('Ex. : le salon, c’est la pièce Living')} @input=${(e: Event) => { this.factText = (e.target as HTMLInputElement).value; }}>
          <button class="btn primary" type="submit" ?disabled=${!hass}>${tr('Retenir')}</button>
        </form>
        ${this.factNote ? html`<p class="note warn">${this.factNote}</p>` : nothing}
        <div class="rlab">${tr('Ce que Nexus sait')}</div>
        ${listing?.facts.length ? TOPICS.map(topic => { const facts = factsOf(listing, topic); return facts.length ? html`<div class="rh"><b>${names[topic]}</b><small>${facts.length}</small></div><div class="sg">${facts.map(f => html`<div class="al"><div><b>${f.text}</b></div><button class="pill" @click=${() => { if (hass) void removeFact(hass, f).then(l => { this.facts = l; this.requestUpdate(); }).catch(() => undefined); }}>${tr('Oublier')}</button></div>`)}</div>` : nothing; })
          : html`<p class="empty">${tr('Nexus ne sait encore rien de votre maison. Lancez une leçon : il vous posera quelques questions.')}</p>`}
      </div>`;
  }

  // ——— The voice of Nexus: touch the orb, speak, hear the answer ———
  private openVoice(handsFree = false) {
    if (!handsFree) unlockAudio();
    this.handsFree = handsFree; this.handsFreeTurns = 0; this.lesson = '';
    this.overlay = 'voice'; this.query = ''; this.answer = undefined; this.conversationId = undefined; this.voiceHeard = '';
    void this.talk();
  }
  /** Listens to one request, sends it, then speaks the answer. Touching the orb while Nexus speaks cuts it short and listens again. */
  private async talk() {
    this.announcementSpeech?.stop(); this.announcementSpeech = undefined;
    clearTimeout(this.voiceCloseTimer); this.voiceCloseTimer = undefined;
    const hass = this.hass;
    if (!hass) return;
    // Do not treat the wait for transcription availability as an idle, finished conversation.
    if (this.voiceState !== 'listening') this.voiceState = 'thinking';
    this.speech?.stop(); this.speech = undefined;
    this.recorder?.cancel(); this.stopListening();
    audioSession('auto');
    const turn = ++this.voiceTurn;
    this.answer = undefined; this.voiceHeard = ''; this.voiceSoundError = '';
    this.transcription ??= await canTranscribe(hass);
    if (turn !== this.voiceTurn) return;
    let text = '';
    if (this.transcription && canRecord()) {
      const recorder = this.recorder = new Recorder(level => { this.voiceLevel = level; }, this.handsFree && this.handsFreeTurns > 0 ? (this.voicePrefs.followWait ?? 7) * 1000 : undefined);
      this.voiceState = 'listening';
      // One recording at a time: phones silence the first when a second one starts.
      if (this.wakeListener) { this.wakeListener.paused = true; await this.wakeListener.mic(false); }
      if (turn !== this.voiceTurn) return;
      if (this.handsFree && this.handsFreeTurns > 0) { await this.listenSignal(); if (turn !== this.voiceTurn) return; }
      try { await recorder.start(); }
      catch { if (turn === this.voiceTurn) { this.voiceState = 'idle'; this.answer = { text: tr('Le micro n’est pas accessible. Autorisez-le pour cette page dans le navigateur.') }; this.scheduleVoiceClose(); } return; }
      const audio = await recorder.done;
      if (turn !== this.voiceTurn) return;
      this.recorder = undefined; this.voiceLevel = 0;
      if (!audio) { this.voiceState = 'idle'; if (this.handsFree && this.overlay === 'voice') this.closeOverlay(); else this.scheduleVoiceClose(); return; }
      this.voiceState = 'thinking';
      try { text = await transcribe(hass, audio, locale()); }
      catch (error) { if (turn === this.voiceTurn) { this.voiceState = 'idle'; this.answer = { text: (error as { message?: string })?.message || tr('Je n’ai pas pu entendre la demande.') }; this.scheduleVoiceClose(); } return; }
    } else if (speechRecognition()) {
      if (this.wakeListener) { this.wakeListener.paused = true; await this.wakeListener.mic(false); }
      if (turn !== this.voiceTurn) return;
      text = await new Promise<string>(resolve => {
        const recognition = new (speechRecognition()!)();
        recognition.lang = locale(); recognition.interimResults = true;
        let heard = '';
        recognition.onresult = (event: SpeechEvent) => { heard = Array.from(event.results).map(r => r[0]?.transcript ?? '').join(' '); this.voiceHeard = heard; };
        recognition.onend = () => resolve(heard); recognition.onerror = () => resolve(heard);
        this.recognition = recognition; this.voiceState = 'listening';
        recognition.start();
      });
      this.recognition = undefined;
    } else {
      this.voiceState = 'idle';
      this.answer = { text: tr('Pour parler à Nexus ici, ajoutez une clé IA dans les options de l’intégration MP Nexus, ou écrivez votre demande dans la recherche.') };
      this.scheduleVoiceClose();
      return;
    }
    if (turn !== this.voiceTurn) return;
    text = text.trim();
    if (!text) { this.voiceState = 'idle'; if (this.handsFree && this.overlay === 'voice') this.closeOverlay(); else this.scheduleVoiceClose(); return; }
    if (onlyWakeWord(text, this.wakeName())) {
      // « Nexus » said again while it listened: it listens afresh, after its tone.
      this.handsFree = true; this.handsFreeTurns = Math.max(1, this.handsFreeTurns);
      void this.talk();
      return;
    }
    this.teachWake('confirmed');
    this.wakeAttempt = false; this.wakeGuard.reset(); clearTimeout(this.wakeCooldownTimer); this.wakeCooldownTimer = undefined;
    this.voiceHeard = text; this.voiceState = 'thinking';
    await this.ask(text, true);
    // Read again: `ask` set it meanwhile, which the type checker cannot see.
    const reply = this.answer as { text: string } | undefined;
    if (turn !== this.voiceTurn || !reply) return;
    await this.say(reply.text, turn);
  }
  private applyVoicePrefs(prefs: VoicePrefs) {
    this.voicePrefs = { ...prefs };
    if (!prefs.wake || prefs.nativeWake === 'android') {
      this.wakeGuard.reset(); clearTimeout(this.wakeCooldownTimer); this.wakeCooldownTimer = undefined;
      this.stopWake();
      if (this.wakeAttempt && this.overlay === 'voice') { this.wakeAttempt = false; this.wakeLesson = undefined; this.closeOverlay(); }
    }
  }
  private voicePrefsChanged = (e: Event) => { const prefs = (e as CustomEvent<VoicePrefs>).detail; if (prefs) this.applyVoicePrefs(prefs); };
  private voicePrefsStored = (e: StorageEvent) => { if (e.key === null || e.key === 'mp-nexus.voice') this.applyVoicePrefs(readVoicePrefs()); };
  private async say(text: string, turn: number) {
    const hass = this.hass, prefs = this.spoken;
    if (!hass || prefs.speak === 'off') { this.voiceState = 'idle'; this.followUp(); return; }
    await this.tabletVolume.beforeReply();
    if (turn !== this.voiceTurn) return;
    this.voiceState = 'speaking';
    // The page lets go of the microphone first: on iPhones, a page that listens speaks quietly, in the earpiece.
    // Elsewhere it keeps hearing the wake word, so that « Nexus » cuts the answer short and listens.
    if (this.wakeListener && !micWhileSpeaking()) { this.wakeListener.paused = true; await this.wakeListener.mic(false); }
    else if (this.wakeListener) { this.wakeListener.paused = false; void this.wakeListener.mic(true); }
    if (turn !== this.voiceTurn) return;
    audioSession('playback');
    const engine = mediaVoiceEngine(hass, prefs);
    const wanted = () => turn === this.voiceTurn && this.overlay === 'voice';
    const failed = (error?: unknown) => { if (wanted()) { this.voiceSoundError = voiceErrorMessage(error); this.requestUpdate(); } };
    try { this.speech = engine ? await speakWithHomeAssistant(hass, text, language(), engine, prefs.speak === 'ha' ? prefs.voice : undefined, prefs.effect, failed, wanted) : speakOnDevice(text, locale(), prefs.voice); }
    catch (error) { if (!wanted()) return; console.warn('MP Nexus: voice', error); if (isAndroid() && engine) { failed(error); this.voiceState = 'idle'; this.scheduleVoiceClose(); return; } this.speech = speakOnDevice(text, locale(), prefs.speak === 'device' ? prefs.voice : undefined); }
    await this.speech.done;
    audioSession('auto');
    if (turn !== this.voiceTurn) return;
    this.voiceState = 'idle'; this.speech = undefined;
    this.followUp();
  }
  /** Hands free, the conversation goes on: Nexus listens for a follow-up, and closes after a silence or a few requests. */
  private followUp() {
    if (this.overlay !== 'voice') return;
    if (!this.handsFree) { this.scheduleVoiceClose(); return; }
    if (++this.handsFreeTurns < (this.lesson ? LESSON_TURNS : 100)) void this.talk();
    else this.closeOverlay();
  }
  private voiceCloseTimer?: number;
  private scheduleVoiceClose() {
    clearTimeout(this.voiceCloseTimer);
    this.voiceCloseTimer = window.setTimeout(() => {
      this.voiceCloseTimer = undefined;
      if (this.overlay === 'voice' && this.voiceState === 'idle') this.closeOverlay();
    }, 5000);
  }
  private orbTouched() {
    this.handsFree = false;
    if (this.voiceState === 'listening') { if (this.recorder) this.recorder.stop(); else this.recognition?.stop(); }
    else if (this.voiceState !== 'thinking') { unlockAudio(); void this.talk(); }
  }
  private endVoice() {
    this.pendingVoiceRoutine = undefined;
    void this.tabletVolume.set(false);
    clearTimeout(this.voiceCloseTimer); this.voiceCloseTimer = undefined;
    audioSession('auto');
    this.voiceTurn++;
    this.handsFree = false; this.lesson = '';
    this.recorder?.cancel(); this.recorder = undefined;
    this.speech?.stop(); this.speech = undefined;
    this.voiceState = 'idle'; this.voiceLevel = 0;
  }
  private voicePanel() {
    const state = this.voiceState, states = this.hass?.states ?? {};
    const status = state === 'listening' ? tr('J’écoute…') : state === 'thinking' ? tr('Je réfléchis…') : state === 'speaking' ? tr('Touchez l’orbe pour m’interrompre') : tr('Touchez l’orbe pour parler');
    return html`<div class="hd"><b class="vtitle">Nexus</b><button class="ib vclose" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button></div>
      <div class="body nexus-voice">
        <button class=${`vorb ${state}`} style=${`--lvl:${this.voiceLevel.toFixed(2)}`} aria-label=${state === 'listening' ? tr('Envoyer') : tr('Parler à Nexus')} @click=${() => this.orbTouched()}><i></i><i></i><i></i></button>
        <div class="muted" aria-live="polite">${status}</div>
        ${this.wakeLesson && state === 'listening' ? html`<div class="muted small">${tr('Réveillé par erreur ? Fermez : Nexus apprendra.')}</div>` : nothing}
        ${this.voiceHeard ? html`<div class="heard">« ${this.voiceHeard} »</div>` : nothing}
        ${this.answer && state !== 'thinking' ? html`<div class="said serif" aria-live="polite">${this.answer.text}</div>
          ${this.answer.touched?.length ? html`<div class="houses touched">${this.answer.touched.slice(0, 8).map(id => html`<button class="pill" @click=${() => { this.detail = id; }}>${mpIcon(entityIcon(id, states[id]), 13)}${[this.name(id), this.roomOfEntity(id)].filter(Boolean).join(' · ')}</button>`)}</div>` : nothing}` : nothing}
        ${this.voiceSoundError ? html`<p class="note warn" role="alert">${this.voiceSoundError}</p>` : nothing}
      </div>`;
  }
  /** The choices this screen keeps for itself: who is home, comfort mode, silent night. */
  private screenPrefs() {
    const toggle = (on: boolean, label: string, change: () => void) => html`<button class="end" role="switch" aria-checked=${on} aria-label=${label} @click=${change}><span class=${`tgl ${on ? '' : 'off'}`}></span></button>`;
    const row = (icon: MPIconName, title: string, sub: string, on: boolean, change: () => void) => html`<div class="rw"><span class="ib">${mpIcon(icon, 16)}</span><div><b>${title}</b><small>${sub}</small></div>${toggle(on, title, change)}</div>`;
    const count = unseen(this.alerts, this.prefs).length;
    return html`<div class="sg">
      <button class="rw" @click=${() => this.openOverlay('alerts')}><span class="ib">${mpIcon('bell', 16)}</span><div><b>${tr('Alertes')}</b><small>${count ? tr('{n} à voir|{n} à voir', { n: count }) : tr('Tout va bien')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>
      <button class="rw" @click=${() => this.openOverlay('search')}><span class="ib">${mpIcon('search', 16)}</span><div><b>${tr('Rechercher')}</b><small>${tr('Pièces, appareils et Assist à la voix')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>
    </div>
    <div class="rlab">${tr('Sur cet écran')}</div>
    <div class="sg">
      ${row('user', tr('Qui est à la maison'), this.prefs.people ? tr('Affiché sur l’accueil') : tr('Masqué'), this.prefs.people, () => this.setPrefs({ people: !this.prefs.people }))}
      ${row('text', tr('Mode confort'), tr('Grand texte, contraste renforcé'), this.prefs.comfort, () => this.setPrefs({ comfort: !this.prefs.comfort }))}
      ${row('moon', tr('Nuit silencieuse'), tr('{from} – {to} · seules les alarmes comptent', { from: `${QUIET_FROM}:00`, to: `${QUIET_TO}:00` }), this.prefs.quietNight, () => this.setPrefs({ quietNight: !this.prefs.quietNight }))}
      <label class="rw"><span class="ib">${mpIcon('bell', 16)}</span><div><b>${tr('Annonces vocales')}</b><small>${tr('Nouvelles alertes persistantes, avec la voix de cet appareil.')}</small></div><select class="end" aria-label=${tr('Annonces vocales')} @change=${(e: Event) => { const mode = (e.target as HTMLSelectElement).value; this.announceMode = mode === 'alarm' || mode === 'all' ? mode : 'off'; this.announcements.reset(); try { localStorage.setItem('mp-nexus.announcements', this.announceMode); } catch { /* This screen keeps it until closed. */ } this.requestUpdate(); }}><option value="off" .selected=${this.announceMode === 'off'}>${tr('Aucune')}</option><option value="alarm" .selected=${this.announceMode === 'alarm'}>${tr('Alarmes')}</option><option value="all" .selected=${this.announceMode === 'all'}>${tr('Toutes les alertes')}</option></select></label>
      <label class="rw"><span class="ib">${mpIcon('home', 16)}</span><div><b>${tr('Pièce de cet écran')}</b><small>${tr('Utilisée pour les commandes vocales de lumière sans pièce précisée.')}</small></div><select class="end" aria-label=${tr('Pièce de cet écran')} @change=${(e: Event) => this.setPrefs({ screenArea: (e.target as HTMLSelectElement).value || undefined })}><option value="" .selected=${!this.prefs.screenArea}>${tr('Aucun')}</option>${this.areas.map(a => html`<option value=${a.id} .selected=${this.prefs.screenArea === a.id}>${a.name}</option>`)}</select></label>
      ${this.voiceChoice()}
      ${this.voiceSoundError ? html`<p class="note warn" role="alert">${this.voiceSoundError}</p>` : nothing}
      <button class="rw" @click=${() => this.testRing()}><span class="ib">${mpIcon('bell', 16)}</span><div><b>${tr('Tester la sonnerie')}</b><small>${tr('Son de minuteur sur la sortie média de cet écran')}</small></div></button>
      ${this.ringTestNote ? html`<p class="note info" role="status">${this.ringTestNote}</p>` : nothing}
      <label class="rw"><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr('Temps pour continuer la conversation')}</b><small>${tr('Après une réponse, Nexus attend votre prochaine demande puis se ferme en cas de silence.')}</small></div><select class="end" aria-label=${tr('Temps pour continuer la conversation')} @change=${(e: Event) => { this.voicePrefs = { ...this.voicePrefs, followWait: Number((e.target as HTMLSelectElement).value) as 5|7|10|15 }; writeVoicePrefs(this.voicePrefs); }}>${[5, 7, 10, 15].map(n => html`<option value=${n} .selected=${(this.voicePrefs.followWait ?? 7) === n}>${n} s</option>`)}</select></label>
      ${this.tabletVolumeChoice()}
      ${this.wakeChoice()}
    </div>`;
  }
  private testRing() {
    this.ringTestNote = tr('Écoutez la sonnerie sur la sortie média de cet écran.');
    const sound = ringSound('timer', blocked => { if (blocked) { this.ringTestNote = tr('La lecture a été bloquée sur cet écran.'); this.requestUpdate(); } });
    window.setTimeout(() => sound.stop(), 3000);
    this.requestUpdate();
  }

  // ——— The wake word: heard on this screen, nothing leaves it before ———
  /** The list of words; asked again a little later when Home Assistant did not answer (it was restarting after an update). */
  private wakeListRetry?: number;
  private loadWakeList(delay = 5000) {
    const hass = this.hass;
    if (!hass) return;
    this.wakeList = this.wakeList?.length ? this.wakeList : [];
    void wakeWords(hass).then(list => {
      this.wakeList = list;
      if (list.failed && this.isConnected) { clearTimeout(this.wakeListRetry); this.wakeListRetry = window.setTimeout(() => this.loadWakeList(Math.min(delay * 2, 60000)), delay); }
    });
  }
  private wakeName() { return this.wakeList?.find(w => w.id === this.voicePrefs.wake)?.name ?? 'Nexus'; }
  /** Starts, follows or stops listening for the word as the choice, the page and the voice change. */
  private keepWake() {
    const word = this.voicePrefs.wake, wanted = this.online && this.voicePrefs.nativeWake !== 'android' && !!word && !!this.hass && canRecord() && document.visibilityState === 'visible' && this.overlay !== 'enroll';
    if (!wanted) { if (this.wakeListener || this.wakeState !== 'off') this.stopWake(); return; }
    if (!this.wakeList) this.loadWakeList();
    const key = `${word}:${this.voicePrefs.wakeSensitivity ?? 'normal'}:${this.voicePrefs.wakeLearn !== false}`;
    if (this.wakeFor !== key) { this.stopWake(); this.wakeFor = key; void this.startWake(word!, ++this.wakeGen); return; }
    if (this.wakeListener) {
      const cooldown = !!this.wakeGuard.remaining();
      const busy = cooldown || (this.overlay === 'voice' && (this.voiceState === 'listening' || this.voiceState === 'thinking' || (this.voiceState === 'speaking' && !micWhileSpeaking()))) || this.overlay === 'ring';
      this.wakeListener.paused = busy;
      if (cooldown) void this.wakeListener.mic(false);
      else if (!busy) void this.wakeListener.mic(true);
    }
  }
  /** Each start of the listening has its number: a start overtaken while it loaded (stopped, then started again) gives up. */
  private wakeGen = 0;
  private async startWake(word: string, gen: number) {
    const hass = this.hass;
    if (!hass) return;
    this.wakeState = 'loading';
    try {
      const model = await wakeModel(hass, word, id => {
        // Removed from another screen, its twin of the same name took its place: this screen follows.
        if (gen !== this.wakeGen || this.voicePrefs.wake !== word || !this.isConnected) return;
        word = id; this.voicePrefs = { ...this.voicePrefs, wake: id }; writeVoicePrefs(this.voicePrefs); this.wakeList = undefined;
        this.wakeFor = `${id}:${this.voicePrefs.wakeSensitivity ?? 'normal'}:${this.voicePrefs.wakeLearn !== false}`;
      }), voice = typeof model === 'object' && !(model instanceof Uint8Array);
      if (gen !== this.wakeGen || !this.isConnected) return;
      const models = await loadWakeModels(model, undefined, this.voicePrefs.wakeSensitivity ?? 'normal');
      if (gen !== this.wakeGen || !this.isConnected) return;
      const listener = this.wakeListener = new WakeListener(models, () => { void this.woke(); });
      // Unlabelled room audio may contain an unsuccessful attempt at the wake word; do not teach it as noise.
      listener.onScore = score => this.showWakeScore(score);
      this.wakeOld = voice && !((model as { version?: number }).version! >= 2);
      this.wakeTries = 0;
      await this.armWake();
    } catch (error) {
      if (gen !== this.wakeGen) return;
      console.warn('MP Nexus: wake word', error);
      if (wakeGone(error)) {
        // The word no longer exists: the screen says so instead of failing at every page.
        this.voicePrefs = { ...this.voicePrefs, wake: undefined }; writeVoicePrefs(this.voicePrefs); this.wakeList = undefined;
        this.wakeState = 'gone';
        return;
      }
      this.wakeState = 'error';
      // Most often Home Assistant was restarting (after an update): the screen tries again by itself.
      const tries = this.wakeTries = (this.wakeTries ?? 0) + 1;
      if (tries <= 6) window.setTimeout(() => {
        if (gen !== this.wakeGen || !this.isConnected || this.wakeState !== 'error' || this.voicePrefs.wake !== word) return;
        if (this.wakeList?.length && !this.wakeList.some(w => w.custom)) this.loadWakeList();
        this.wakeGen++; void this.startWake(word, this.wakeGen);
      }, Math.min(5000 * 2 ** (tries - 1), 60000));
    }
  }
  private wakeTries?: number;
  /** Browsers start the microphone's sound only after a touch on the page: until then, the first touch does it. */
  private armWake = async () => {
    const wake = this.wakeListener;
    if (!wake) return;
    // The same touch lets the page speak the answers later (phones need it).
    unlockAudio();
    try {
      await wake.start();
      if (this.wakeListener !== wake) return;
      if (wake.running) { this.wakeState = 'armed'; removeEventListener('pointerdown', this.armWake); return; }
    } catch (error) {
      if (this.wakeListener !== wake || !this.voicePrefs.wake) return;
      if ((error as { name?: string })?.name === 'NotAllowedError' || (error as { name?: string })?.name === 'NotFoundError') { this.wakeState = 'error'; return; }
    }
    if (this.wakeListener !== wake || !this.voicePrefs.wake) return;
    this.wakeState = 'touch';
    addEventListener('pointerdown', this.armWake, { once: true });
  };
  private stopWake() {
    this.wakeGen++;
    removeEventListener('pointerdown', this.armWake);
    this.wakeListener?.stop(); this.wakeListener = undefined; this.wakeFor = undefined;
    if (this.wakeState !== 'off') this.wakeState = 'off';
  }
  private wakeVisibility = () => { if (document.visibilityState !== 'visible') { this.stopWake(); visits.leave(this); } else visits.come(this); this.requestUpdate(); };
  private woke = async () => {
    const listenerAtWake = this.wakeListener, generation = this.wakeGen, wordAtWake = this.voicePrefs.wake;
    if (!listenerAtWake || !wordAtWake || this.wakeGuard.remaining()) return;
    // While Nexus speaks, its name cuts the answer short and it listens again.
    if (this.overlay === 'voice' && this.voiceState === 'speaking') { this.speech?.stop(); this.speech = undefined; this.voiceTurn++; }
    else if (this.overlay === 'voice' && this.voiceState !== 'idle') return;
    if (this.overlay === 'enroll' || this.overlay === 'ring' || this.waking || !this.isConnected) return;
    // Two tabs of the dashboard on this device both hear the word: the first one answers, the others stay quiet.
    this.waking = true;
    const release = await claimVoice();
    this.waking = false;
    if (!release) return;
    if (generation !== this.wakeGen || this.wakeListener !== listenerAtWake || this.voicePrefs.wake !== wordAtWake || !this.isConnected || document.visibilityState !== 'visible') { release(); return; }
    this.wakeAttempt = true;
    this.voiceRelease?.(); this.voiceRelease = release;
    const word = this.voicePrefs.wake, heard = this.wakeListener?.heard;
    this.wakeLesson = word && heard && this.voicePrefs.wakeLearn !== false && this.wakeList?.find(w => w.id === word)?.kind === 'voice' ? { word, heard } : undefined;
    // On the screensaver, Nexus answers over it: the screensaver stays.
    // The sphere shows at once; then the page lets go of the microphone (an iPhone plays quietly while it is held),
    // a short tone says « I listen », and the recording starts.
    this.handsFree = true; this.handsFreeTurns = 0; this.lesson = '';
    this.overlay = 'voice'; this.query = ''; this.answer = undefined; this.conversationId = undefined; this.voiceHeard = '';
    this.voiceState = 'listening';
    const turn = ++this.voiceTurn;
    const listener = this.wakeListener;
    if (listener) { listener.paused = true; await listener.mic(false); }
    if (turn !== this.voiceTurn || this.overlay !== 'voice' || !this.voicePrefs.wake) return;
    await this.listenSignal();
    if (turn !== this.voiceTurn || this.overlay !== 'voice') return;
    void this.talk();
  };
  /** The short tone before each time Nexus listens (it can be turned off in the wake word's settings). */
  private async listenSignal() {
    if (this.voicePrefs.wakeChime === false) return;
    audioSession('playback');
    await listenTone();
    audioSession('auto');
  }
  /** How close the word came lately, drawn straight into the settings' meter (no new render 12 times a second). */
  private showWakeScore(score: number) {
    const now = performance.now();
    if (score >= this.wakePeak || now - this.wakePeakAt > 2500) { this.wakePeak = score; this.wakePeakAt = now; }
    const meter = this.renderRoot.querySelector<HTMLElement>('.wmeter');
    if (!meter) return;
    const share = Math.min(1, this.wakePeak / 0.5);
    meter.style.setProperty('--v', share.toFixed(3));
    meter.classList.toggle('hit', this.wakePeak >= 0.5);
    const label = meter.querySelector('small');
    if (label) label.textContent = this.wakePeak >= 0.5 ? tr('Reconnu') : `${Math.round(share * 100)} %`;
  }
  /** What woke Nexus becomes a lesson for the word: the word itself when a request followed, a false wake when closed at once. */
  private teachWake(kind: 'confirmed'|'cancelled') {
    const lesson = this.wakeLesson, hass = this.hass;
    this.wakeLesson = undefined;
    if (!lesson || !hass) return;
    void learnWake(hass, lesson.word, { [kind]: [lesson.heard] }).catch(error => console.warn('MP Nexus: wake word lesson', error));
  }

  // ——— A wake word made from the voice: the name, said five times, then two ordinary sentences ———
  /** `again`: a word of this home recorded once more (same name and settings, new recordings). */
  private startEnroll(again?: { id: string; name: string }) {
    unlockAudio();
    this.stopWake();
    this.enroll = { step: 'name', name: again?.name ?? 'Nexus', words: [], sentences: [], recording: false, level: 0, again: again?.id };
    this.overlay = 'enroll';
  }
  private async enrollRecord() {
    const e = this.enroll;
    if (!e || e.recording) { this.enrollStop.stop?.(); return; }
    const sentence = e.step === 'sentence';
    this.enroll = { ...e, recording: true, note: undefined, level: 0 };
    this.enrollStop = {};
    let samples: Float32Array;
    try { samples = await recordSamples(sentence ? SENTENCE_MS : WORD_MS, level => { if (this.enroll) this.enroll = { ...this.enroll, level }; }, this.enrollStop); }
    catch { if (this.enroll) this.enroll = { ...this.enroll, recording: false, level: 0, note: tr('Le micro n’est pas accessible. Autorisez-le pour cette page dans le navigateur.') }; return; }
    const now = this.enroll;
    if (!now || this.overlay !== 'enroll') return;
    const span = speechSpan(samples);
    if (!span || (!sentence && span.end - span.start > 16000 * 1.8)) {
      this.enroll = { ...now, recording: false, level: 0, note: !span ? tr('Je n’ai rien entendu, ou le mot a été coupé. Recommencez, un peu plus près.') : tr('C’était un peu long : dites seulement « {word} ».', { word: now.name }) };
      return;
    }
    if (sentence) {
      const sentences = [...now.sentences, samples];
      this.enroll = { ...now, sentences, recording: false, level: 0 };
      if (sentences.length >= ENROLL_SENTENCES.length) void this.enrollSave();
      return;
    }
    const words = [...now.words, samples];
    this.enroll = { ...now, words, recording: false, level: 0, step: words.length >= WORD_TIMES ? 'sentence' : 'word' };
    if (words.length < WORD_TIMES) window.setTimeout(() => { if (this.enroll?.step === 'word' && !this.enroll.recording) void this.enrollRecord(); }, 700);
  }
  private async enrollSave() {
    const e = this.enroll, hass = this.hass;
    if (!e || !hass) return;
    this.enroll = { ...e, step: 'saving' };
    try {
      const made = await createVoiceWord(hass, e.name, e.words, e.sentences, undefined, e.again);
      if (this.overlay !== 'enroll') return;
      this.wakeList = [{ id: made.id, name: made.name, custom: true, kind: 'voice' }, ...(this.wakeList ?? []).filter(w => w.id !== made.id)];
      this.voicePrefs = { ...this.voicePrefs, nativeWake: undefined, wake: made.id };
      writeVoicePrefs(this.voicePrefs);
      this.wakeFor = undefined;
      this.enroll = { ...e, step: 'done', id: made.id };
    } catch (error) {
      if (this.overlay !== 'enroll') return;
      this.enroll = { ...e, step: 'error', note: (error as { message?: string })?.message || tr('Le mot n’a pas pu être créé.') };
    }
  }
  private enrollPanel() {
    const e = this.enroll;
    if (!e) return nothing;
    const close = html`<button class="ib vclose" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button>`;
    const orb = (label: string) => html`<button class=${`vorb ${e.recording ? 'listening' : e.step === 'saving' ? 'thinking' : 'idle'}`} style=${`--lvl:${e.level.toFixed(2)}`} aria-label=${label} ?disabled=${e.step === 'saving'} @click=${() => this.enrollRecord()}><i></i><i></i><i></i></button>`;
    const dots = (done: number, total: number) => html`<div class="edots" aria-hidden="true">${Array.from({ length: total }, (_, i) => html`<i class=${i < done ? 'on' : ''}></i>`)}</div>`;
    let body;
    if (e.step === 'name') {
      const begin = () => { const name = e.name.trim().replace(/\s+/g, ' ').slice(0, 40); if (name) this.enroll = { ...e, name, step: 'word' }; };
      body = html`<p class="muted">${tr('Choisissez le nom qui réveillera Nexus. Un mot de deux ou trois syllabes, peu courant, marche le mieux.')}</p>
        <input class="ename" maxlength="40" .value=${e.name} aria-label=${tr('Nom du mot d’éveil')} @input=${(ev: Event) => { if (this.enroll) this.enroll = { ...this.enroll, name: (ev.target as HTMLInputElement).value }; }} @keydown=${(ev: KeyboardEvent) => { if (ev.key === 'Enter') begin(); }}>
        <p class="muted small">${tr('Vous le direz cinq fois, puis vous lirez deux phrases. Rien n’est enregistré en son : seule l’empreinte de votre voix est gardée dans Home Assistant.')}</p>
        <button class="btn primary" ?disabled=${!e.name.trim()} @click=${begin}>${tr('Commencer')}</button>`;
    } else if (e.step === 'word') {
      body = html`${orb(tr('Enregistrer'))}${dots(e.words.length, WORD_TIMES)}
        <div class="said serif">${e.recording ? tr('Dites « {word} »', { word: e.name }) : e.words.length ? tr('Encore une fois…') : tr('Touchez l’orbe, puis dites « {word} »', { word: e.name })}</div>
        <div class="muted">${e.note ?? tr('Comme vous l’appelleriez depuis le canapé.')}</div>`;
    } else if (e.step === 'sentence') {
      const text = ENROLL_SENTENCES[Math.min(e.sentences.length, ENROLL_SENTENCES.length - 1)]!;
      body = html`${orb(tr('Enregistrer'))}${dots(e.sentences.length, ENROLL_SENTENCES.length)}
        <div class="muted">${e.note ?? (e.recording ? tr('Lisez la phrase, puis touchez l’orbe.') : tr('Touchez l’orbe, puis lisez cette phrase à voix haute :'))}</div>
        <div class="said serif">« ${tr(text)} »</div>`;
    } else if (e.step === 'saving') {
      body = html`${orb(tr('Préparation…'))}<div class="said serif">${tr('Nexus apprend votre voix…')}</div><div class="muted">${tr('Quelques secondes.')}</div>`;
    } else if (e.step === 'done') {
      body = html`<div class="said serif">${tr('C’est prêt ! Dites « {word} » pour essayer.', { word: e.name })}</div>
        <p class="muted">${tr('Il apprend des réveils confirmés et de ceux fermés par erreur.')}</p>
        <button class="btn primary" @click=${this.closeOverlay}>${tr('Terminer')}</button>`;
    } else {
      body = html`<div class="said serif">${e.note}</div><button class="btn" @click=${() => { this.enroll = { step: 'name', name: e.name, words: [], sentences: [], recording: false, level: 0, again: e.again }; }}>${tr('Recommencer')}</button>`;
    }
    return html`<div class="hd"><b class="vtitle">${tr('Créer un mot d’éveil')}</b>${close}</div><div class="body nexus-voice enroll">${body}</div>`;
  }

  private wakeChoice() {
    const hass = this.hass, admin = !!hass?.user?.is_admin;
    if (!canRecord() && !isAndroid()) return nothing;
    if (hass && !this.wakeList?.length) this.loadWakeList();
    const native = this.voicePrefs.nativeWake === 'android';
    const current = native ? '@android' : this.voicePrefs.wake ?? '';
    const custom = this.wakeList?.find(w => w.id === current && w.custom);
    const status = native ? tr('La détection est confiée à l’application Android.') : this.wakeGuard.remaining() ? tr('Mot d’éveil en pause après plusieurs réveils sans demande. Il reprend dans une minute.') : this.wakeState === 'armed' ? tr('À l’écoute de « {word} »', { word: this.wakeName() }) : this.wakeState === 'loading' ? tr('Préparation…') : this.wakeState === 'touch' ? tr('Touchez l’écran pour activer le micro')
      : this.wakeState === 'error' ? tr('Le mot d’éveil n’a pas pu démarrer.') : this.wakeState === 'gone' ? tr('Ce mot d’éveil a été retiré depuis un autre écran : choisissez-en un dans la liste.') : current ? tr('Le micro reste sur cet écran tant que le mot n’est pas entendu.') : tr('Dites-le pour parler à Nexus sans toucher l’écran');
    const change = async (e: Event) => {
      const value = (e.target as HTMLSelectElement).value;
      const paired = this.voicePrefs.nativeWakeService ?? this.voicePrefs.tabletVolume?.service;
      let sentOff = false;
      if (native && value !== '@android' && paired && hass) {
        try { await setAndroidWake(hass, paired, false); sentOff = true; }
        catch { this.nativeWakeNote = tr('La commande n’a pas pu être envoyée. Réessayez.'); this.requestUpdate(); (e.target as HTMLSelectElement).value = current; return; }
      }
      if (native && value && value !== '@android' && (!paired || !hass)) { this.nativeWakeNote = tr('Choisissez cet appareil Android pour arrêter son écoute avant de changer de moteur.'); this.requestUpdate(); (e.target as HTMLSelectElement).value = current; return; }
      if (value === '+') { (e.target as HTMLSelectElement).value = current; this.renderRoot.querySelector<HTMLInputElement>('input.wakefile')?.click(); return; }
      if (value === '*') { (e.target as HTMLSelectElement).value = current; this.startEnroll(); return; }
      this.nativeWakeNote = native && value !== '@android' ? sentOff ? tr('Commande envoyée. Vérifiez que la détection Android est arrêtée avant d’utiliser un autre moteur.') : tr('Vérifiez que la détection est arrêtée dans l’application Android.') : '';
      this.voicePrefs = { ...this.voicePrefs, nativeWake: value === '@android' ? 'android' : undefined, wake: value && value !== '@android' ? value : undefined };
      writeVoicePrefs(this.voicePrefs);
      if (value && value !== '@android') unlockAudio();
    };
    const add = async (e: Event) => {
      const input = e.target as HTMLInputElement, file = input.files?.[0];
      input.value = '';
      if (!file || !hass) return;
      try {
        const word = await addWakeWord(hass, file);
        this.wakeList = [word, ...(this.wakeList ?? []).filter(w => w.id !== word.id)];
        this.voicePrefs = { ...this.voicePrefs, nativeWake: undefined, wake: word.id };
        writeVoicePrefs(this.voicePrefs);
      } catch (error) { this.wakeState = 'error'; console.warn('MP Nexus: wake word', error); }
    };
    const remove = async () => {
      if (!hass || !custom) return;
      try { await removeWakeWord(hass, custom.id); } catch { return; }
      this.wakeList = (this.wakeList ?? []).filter(w => w.id !== custom.id);
      this.voicePrefs = { ...this.voicePrefs, wake: undefined };
      writeVoicePrefs(this.voicePrefs);
    };
    const labels = wakeLabels(this.wakeList ?? []), label = labels.find(([w]) => w.id === custom?.id)?.[1] ?? custom?.name ?? '';
    const twins = custom ? (this.wakeList ?? []).filter(w => w.custom && w.id !== custom.id && w.name.toLowerCase() === custom.name.toLowerCase()) : [];
    const keepOnly = async () => {
      if (!hass) return;
      const gone = new Set<string>();
      for (const w of twins) { try { await removeWakeWord(hass, w.id); gone.add(w.id); } catch { /* Kept; it can be removed by itself. */ } }
      this.wakeList = (this.wakeList ?? []).filter(w => !gone.has(w.id));
    };
    return html`<label class="rw"><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr('Mot d’éveil')}</b><small>${status}</small></div>
      <select class="end" aria-label=${tr('Mot d’éveil')} .value=${live(current)} @change=${change}>
        <option value="" .selected=${!current}>${tr('Aucun')}</option>
        ${isAndroid() ? html`<option value="@android" .selected=${native}>${tr('Application Home Assistant Android')}</option>` : nothing}
        ${labels.map(([w, label]) => html`<option value=${w.id} .selected=${current === w.id}>${label}</option>`)}
        ${admin ? html`<option value="*">${tr('+ Créer un mot avec ma voix…')}</option><option value="+">${tr('Ajouter un mot entraîné (.onnx)')}</option>` : nothing}
      </select></label>
      ${native ? this.nativeWakeChoice() : nothing}
      ${this.nativeWakeNote ? html`<p class="note info" role="status">${this.nativeWakeNote}</p>` : nothing}
      ${this.wakeGuard.remaining() ? html`<button class="btn" @click=${() => { this.wakeGuard.reset(); clearTimeout(this.wakeCooldownTimer); this.wakeCooldownTimer = undefined; this.requestUpdate(); }}>${tr('Réactiver le mot d’éveil')}</button>` : nothing}
      ${custom?.kind === 'voice' ? this.voiceWordPrefs() : nothing}
      ${current && !native ? html`<div class="rw"><span class="ib">${mpIcon('bell', 16)}</span><div><b>${tr('Bip d’écoute')}</b><small>${tr('Un petit son dit que Nexus vous écoute après son nom')}</small></div>
        <button class="end" role="switch" aria-checked=${this.voicePrefs.wakeChime !== false} aria-label=${tr('Bip d’écoute')} @click=${() => { this.voicePrefs = { ...this.voicePrefs, wakeChime: this.voicePrefs.wakeChime === false ? undefined : false }; writeVoicePrefs(this.voicePrefs); if (this.voicePrefs.wakeChime !== false) { unlockSound(); void listenTone(); } }}><span class=${`tgl ${this.voicePrefs.wakeChime !== false ? '' : 'off'}`}></span></button></div>` : nothing}
      ${admin && custom?.kind === 'voice' ? html`<button class="rw" @click=${() => this.startEnroll({ id: custom.id, name: custom.name })}><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr('Réenregistrer « {word} »', { word: custom.name })}</b><small>${tr('Nouvelles prises de votre voix, mêmes réglages. Ce que la maison lui a appris est gardé.')}</small></div></button>` : nothing}
      ${admin ? html`<input class="wakefile" type="file" accept=".onnx" hidden @change=${add}>` : nothing}
      ${admin && custom && twins.length ? html`<button class="rw" @click=${keepOnly}><span class="ib">${mpIcon('check', 16)}</span><div><b>${tr('Garder seulement ce « {word} »', { word: custom.name })}</b><small>${tr('Retire les autres mots du même nom. Un écran qui en utilisait un devra choisir celui-ci.')}</small></div></button>` : nothing}
      ${admin && custom ? html`<button class="rw" @click=${remove}><span class="ib">${mpIcon('close', 16)}</span><div><b>${tr('Retirer « {word} »', { word: label })}</b></div></button>` : nothing}`;
  }

  private nativeWakeChoice() {
    const hass = this.hass, service = this.voicePrefs.nativeWakeService ?? this.voicePrefs.tabletVolume?.service ?? '';
    const services = [...new Set([...(this.tabletServices ?? []), ...(service ? [service] : [])])];
    const send = async (enabled: boolean) => {
      if (!hass || !service || this.nativeWakeBusy) return;
      this.nativeWakeBusy = true; this.nativeWakeNote = ''; this.requestUpdate();
      try { await setAndroidWake(hass, service, enabled); this.nativeWakeNote = tr('Commande envoyée. Vérifiez son application sur cet appareil.'); }
      catch { this.nativeWakeNote = tr('La commande n’a pas pu être envoyée. Réessayez.'); }
      finally { this.nativeWakeBusy = false; this.requestUpdate(); }
    };
    return html`<p class="note info">${tr('Dans l’application Home Assistant : définissez-la comme assistant par défaut, puis choisissez le mot et Nexus comme assistant. Le mot personnalisé de MP Nexus ne peut pas être transféré automatiquement. La conversation s’ouvre dans Assist.')}</p>
      <label class="rw"><span class="ib">${mpIcon('user', 16)}</span><div><b>${tr('Appareil Android pour le mot d’éveil')}</b><small>${tr('Choisissez cet appareil Home Assistant, pas un autre écran.')}</small></div><select class="end" aria-label=${tr('Appareil Android pour le mot d’éveil')} @change=${(e: Event) => { this.voicePrefs = { ...this.voicePrefs, nativeWakeService: (e.target as HTMLSelectElement).value || undefined }; writeVoicePrefs(this.voicePrefs); }}><option value="" .selected=${!service}>${tr('Aucun')}</option>${services.map(id => html`<option value=${id} .selected=${service === id}>${id.replace(/^mobile_app_/, '').replace(/_/g, ' ')}</option>`)}</select></label>
      <div class="acts"><button class="btn" ?disabled=${!service || !hass || this.nativeWakeBusy} @click=${() => void send(true)}>${tr('Activer sur Android')}</button><button class="btn" ?disabled=${!service || !hass || this.nativeWakeBusy} @click=${() => void send(false)}>${tr('Désactiver sur Android')}</button></div>`;
  }

  /** For a word made from the voice: how readily it wakes, and whether this screen teaches it what it hears. */
  private voiceWordPrefs() {
    const prefs = this.voicePrefs, learn = prefs.wakeLearn !== false;
    const set = (patch: Partial<VoicePrefs>) => { this.voicePrefs = { ...this.voicePrefs, ...patch }; writeVoicePrefs(this.voicePrefs); };
    return html`${this.wakeOld ? html`<div class="rw"><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr('Enregistrez ce mot à nouveau')}</b><small>${tr('Depuis la 0.38.1, l’enregistrement apprend aussi votre voix de loin : recréez le mot pour qu’il vous entende partout dans la pièce.')}</small></div></div>` : ''}
      <div class="rw"><span class="ib">${mpIcon('motion', 16)}</span><div><b>${tr('Ce que l’écran entend')}</b><small>${tr('Dites le mot : la barre doit atteindre « Reconnu »')}</small></div>
        <span class="end wmeter" style="--v:0"><i></i><small .textContent=${this.wakeState === 'armed' ? '0 %' : tr('Touchez l’écran pour écouter')}></small></span></div>
      <label class="rw"><span class="ib">${mpIcon('motion', 16)}</span><div><b>${tr('Sensibilité')}</b><small>${tr('Plus sensible : il entend de plus loin, mais se trompe plus souvent')}</small></div>
        <select class="end" aria-label=${tr('Sensibilité')} @change=${(e: Event) => { const v = (e.target as HTMLSelectElement).value; set({ wakeSensitivity: v === 'high' || v === 'low' ? v : undefined }); }}>
          <option value="high" .selected=${prefs.wakeSensitivity === 'high'}>${tr('Sensible')}</option>
          <option value="" .selected=${!prefs.wakeSensitivity}>${tr('Normale')}</option>
          <option value="low" .selected=${prefs.wakeSensitivity === 'low'}>${tr('Stricte')}</option>
        </select></label>
      <div class="rw"><span class="ib">${mpIcon('moon', 16)}</span><div><b>${tr('Apprendre en arrière-plan')}</b><small>${tr('Les réveils confirmés et ceux fermés par erreur servent à améliorer le mot.')}</small></div>
        <button class="end" role="switch" aria-checked=${learn} aria-label=${tr('Apprendre en arrière-plan')} @click=${() => set({ wakeLearn: learn ? false : undefined })}><span class=${`tgl ${learn ? '' : 'off'}`}></span></button></div>`;
  }

  /** The Android companion controls its music stream; pair its notification service with that same device's sensor. */
  private tabletVolumeChoice() {
    const hass = this.hass;
    if (hass && (!this.tabletServices || Date.now() - this.tabletServicesAt > 30_000)) {
      this.tabletServicesAt = Date.now(); this.tabletServices ??= [];
      void hass.callWS<Record<string, Record<string, unknown>>>({ type: 'get_services' }).then(services => {
        this.tabletServices = Object.keys(services.notify ?? {}).filter(name => /^mobile_app_[a-z0-9_]+$/.test(name)).sort();
        this.requestUpdate();
      }).catch(() => undefined);
    }
    const choice = this.voicePrefs.tabletVolume ?? { service: '', sensor: '' };
    const set = (patch: Partial<typeof choice>) => { this.voicePrefs = { ...this.voicePrefs, tabletVolume: { ...choice, ...patch } }; writeVoicePrefs(this.voicePrefs); };
    const services = [...new Set([...(this.tabletServices ?? []), ...(choice.service ? [choice.service] : [])])];
    const sensors = Object.values(hass?.states ?? {}).filter(s => s.entity_id.startsWith('sensor.') && (/volume.*(music|media|multimedia|musique)/i.test(`${s.entity_id} ${String(s.attributes.friendly_name ?? '')}`) || s.entity_id === choice.sensor));
    return html`<div class="rw"><span class="ib">${mpIcon('volume', 16)}</span><div><b>${tr('Baisser le son pendant l’écoute')}</b><small>${tr('Le volume multimédia de cette tablette baisse pendant l’écoute et revient avant la réponse.')}</small></div></div>
      <label class="rw"><span class="ib">${mpIcon('user', 16)}</span><div><b>${tr('Tablette Android')}</b></div><select class="end" aria-label=${tr('Tablette Android')} @change=${(e: Event) => set({ service: (e.target as HTMLSelectElement).value })}><option value="" .selected=${!choice.service}>${tr('Aucun')}</option>${services.map(service => html`<option value=${service} .selected=${choice.service === service}>${service.replace(/^mobile_app_/, '').replace(/_/g, ' ')}</option>`)}</select></label>
      ${choice.service ? html`<label class="rw"><span class="ib">${mpIcon('volume', 16)}</span><div><b>${tr('Capteur de volume multimédia')}</b><small>${tr('Choisissez les deux éléments de la même tablette. Activez le capteur « Volume level music » dans l’application Home Assistant.')}</small></div><select class="end" aria-label=${tr('Capteur de volume multimédia')} @change=${(e: Event) => set({ sensor: (e.target as HTMLSelectElement).value })}><option value="" .selected=${!choice.sensor}>${tr('Aucun')}</option>${sensors.map(s => html`<option value=${s.entity_id} .selected=${choice.sensor === s.entity_id}>${String(s.attributes.friendly_name ?? s.entity_id)}</option>`)}</select></label>` : nothing}`;
  }

  /** How Nexus answers aloud on this screen: the device's voice, a Home Assistant voice, or silence; which voice, and its colour. */
  private enginesAt = 0;
  private voiceChoice() {
    const hass = this.hass, prefs = this.spoken, follows = !!this.houseVoice && followsHouse(this.voicePrefs);
    // The list is read again now and then: an engine added to Home Assistant shows up without reloading the page.
    if (hass && (!this.voiceEngines || Date.now() - this.enginesAt > 30_000)) {
      this.enginesAt = Date.now(); this.voiceEngines ??= [];
      void speechEngines(hass, language()).then(list => { this.voiceEngines = list; });
    }
    if (hass && !this.facts && !this.factsAsked && nexusAgent(hass)) { this.factsAsked = true; void this.refreshFacts(); }
    const value = follows ? 'house' : prefs.speak === 'ha' && prefs.engine ? `ha:${prefs.engine}` : prefs.speak;
    const keep = { wake: prefs.wake, nativeWake: prefs.nativeWake, nativeWakeService: prefs.nativeWakeService, wakeSensitivity: prefs.wakeSensitivity, wakeLearn: prefs.wakeLearn, wakeChime: prefs.wakeChime, tabletVolume: prefs.tabletVolume, followWait: prefs.followWait };
    const set = (patch: Partial<VoicePrefs>) => { this.voicePrefs = { ...this.voicePrefs, speak: prefs.speak, engine: prefs.engine, voice: prefs.voice, effect: prefs.effect, ...patch, own: true }; writeVoicePrefs(this.voicePrefs); };
    const change = (e: Event) => {
      const v = (e.target as HTMLSelectElement).value;
      this.voicePrefs = { ...keep, ...(v === 'house' ? { speak: 'device' as const } : { own: true as const, effect: prefs.effect, ...(v.startsWith('ha:') ? { speak: 'ha' as const, engine: v.slice(3) } : { speak: v === 'off' ? 'off' as const : 'device' as const }) }) };
      this.voiceList = undefined;
      writeVoicePrefs(this.voicePrefs);
    };
    const androidMediaVoice = isAndroid() && prefs.speak === 'device' && !!hass && !!mediaVoiceEngine(hass, prefs);
    const listKey = prefs.speak === 'ha' ? `ha:${prefs.engine}` : prefs.speak === 'device' && !androidMediaVoice ? 'device' : '';
    if (listKey && this.voiceList?.key !== listKey) {
      this.voiceList = { key: listKey, voices: [] };
      if (prefs.speak === 'device') {
        const load = () => { if (this.voiceList?.key === 'device') this.voiceList = { key: 'device', voices: deviceVoices(locale()).map(v => ({ id: v.name, name: v.name })) }; };
        load();
        if (typeof speechSynthesis !== 'undefined') speechSynthesis.onvoiceschanged = load;
      } else if (hass && prefs.engine) {
        void engineVoices(hass, prefs.engine, language()).then(voices => { if (this.voiceList?.key === listKey) this.voiceList = { key: listKey, voices }; });
      }
    }
    const voices = this.voiceList?.key === listKey ? this.voiceList.voices : [];
    const persona = this.facts?.persona ?? 'standard', butler = persona === 'majordome', holo = prefs.effect === 'holo';
    const setPersona = async (next: string) => {
      if (!hass) return;
      try { this.facts = await setPersonaWS(hass, next); } catch { /* An older integration. */ }
      // The butler comes with his colour; it can be taken off afterwards.
      if (next === 'majordome' && !prefs.effect && !follows) set({ effect: 'holo' });
      this.requestUpdate();
    };
    return html`<label class="rw"><span class="ib">${mpIcon('mic', 16)}</span><div><b>${tr('Voix de Nexus')}</b><small>${tr('Comment Nexus répond à voix haute')}</small></div>
      <select class="end" aria-label=${tr('Voix de Nexus')} @change=${change}>
        ${this.houseVoice ? html`<option value="house" .selected=${follows}>${tr('Comme la maison')}</option>` : nothing}
        <option value="device" .selected=${value === 'device'}>${tr('Voix de l’appareil')}</option>
        ${(this.voiceEngines ?? []).map(e => html`<option value=${`ha:${e.id}`} .selected=${value === `ha:${e.id}`}>${engineLabel(hass, e)}</option>`)}
        <option value="off" .selected=${value === 'off'}>${tr('Muette')}</option>
      </select></label>
      ${isAndroid() && prefs.speak === 'device' ? html`<p class="note info">${hass && mediaVoiceEngine(hass, prefs) ? tr('Sur Android, Voix Nexus utilise la même sortie média que la sonnerie.') : tr('Pour utiliser la sortie média avec la sonnerie, activez Voix Nexus dans Home Assistant.')}</p>` : nothing}
      ${voices.length > 1 ? html`<label class="rw"><span class="ib">${mpIcon('user', 16)}</span><div><b>${tr('Timbre')}</b><small>${tr('Une des voix proposées')}</small></div>
        <select class="end" aria-label=${tr('Timbre')} @change=${(e: Event) => set({ voice: (e.target as HTMLSelectElement).value || undefined })}>
          <option value="" .selected=${!prefs.voice}>${tr('Automatique')}</option>
          ${voices.map(v => html`<option value=${v.id} .selected=${prefs.voice === v.id}>${v.name}</option>`)}
        </select></label>` : nothing}
      ${this.facts ? html`<label class="rw"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Personnalité')}</b><small>${butler ? tr('Majordome : « Monsieur », flegme et humour pince-sans-rire') : tr('Pour toute la maison')}</small></div>
        <select class="end" aria-label=${tr('Personnalité')} @change=${(e: Event) => { void setPersona((e.target as HTMLSelectElement).value); }}>
          <option value="standard" .selected=${!butler}>${tr('Standard')}</option>
          <option value="majordome" .selected=${butler}>${tr('Majordome')}</option>
        </select></label>` : nothing}
      ${prefs.speak !== 'off' ? html`<div class="rw"><span class="ib">${mpIcon('volume', 16)}</span><div><b>${tr('Effet hologramme')}</b><small>${isAndroid() ? tr('Désactivé sur Android pour garder la sortie média.') : prefs.speak === 'ha' ? tr('Une voix un peu irréelle, comme projetée') : tr('Avec une voix Home Assistant seulement')}</small></div>
        <button class="end" role="switch" aria-checked=${holo && !isAndroid()} aria-label=${tr('Effet hologramme')} ?disabled=${prefs.speak !== 'ha' || isAndroid()} @click=${() => set({ effect: holo ? undefined : 'holo' })}><span class=${`tgl ${holo && !isAndroid() ? '' : 'off'}`}></span></button></div>
      <button class="rw" @click=${() => this.previewVoice()}><span class="ib">${mpIcon('play', 16)}</span><div><b>${tr('Écouter la voix')}</b><small>${tr('Une phrase, avec ces réglages')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>` : nothing}`;
  }
  /** A sentence in the chosen voice, style and colour. */
  private previewVoice() {
    const butler = this.facts?.persona === 'majordome';
    unlockAudio();
    this.speech?.stop();
    const text = butler ? tr('Bonjour Monsieur. Tout est en ordre dans la maison, à l’exception peut-être de la pile de linge.') : tr('Bonjour ! Je suis Nexus. Voici ma voix sur cet écran.');
    const prefs = this.spoken, hass = this.hass, sequence = ++this.previewSequence;
    this.voiceSoundError = '';
    void (async () => {
      const engine = hass ? mediaVoiceEngine(hass, prefs) : undefined;
      const wanted = () => sequence === this.previewSequence && !this.ringing && this.isConnected;
      const failed = (error?: unknown) => { if (wanted()) { this.voiceSoundError = voiceErrorMessage(error); this.requestUpdate(); } };
      try { this.speech = engine && hass ? await speakWithHomeAssistant(hass, text, language(), engine, prefs.speak === 'ha' ? prefs.voice : undefined, prefs.effect, failed, wanted) : speakOnDevice(text, locale(), prefs.voice); }
      catch (error) { if (!wanted()) return; console.warn('MP Nexus: voice', error); if (isAndroid() && engine) { failed(error); return; } this.speech = speakOnDevice(text, locale(), prefs.speak === 'device' ? prefs.voice : undefined); }
    })();
  }

  // ——— Plus: routines, energy, outdoor, access, history, backup, screensaver ———
  private back = () => { this.sub = undefined; };
  private ofDomain(domain: string, test: (s: HAState) => boolean = () => true) { const hidden = this.setAside; return Object.values(this.hass?.states ?? {}).filter(s => s.entity_id.startsWith(`${domain}.`) && !hidden.has(s.entity_id) && test(s)); }
  /** The entities of a domain in one room of the plan, or in the whole house. */
  private inScope(domain: string, roomId: string, test: (s: HAState) => boolean = () => true) {
    const room = this.placedAll.find(p => p.room.id === roomId)?.room;
    return this.ofDomain(domain, test).map(s => s.entity_id).filter(id => !room || roomEntityIds(room).includes(id));
  }
  private toggleRow(id: string, sub: string) {
    const s = this.state(id), on = this.on(id) || s?.state === 'open';
    return html`<div class="rw"><span class="ib">${mpIcon(entityIcon(id, s), 16)}</span><button class="txt" @click=${() => { this.detail = id; }}><b>${this.name(id)}</b><small>${sub}</small></button>
      <button class="end" role="switch" aria-checked=${on} aria-label=${this.name(id)} @click=${() => domainOf(id) === 'valve' ? this.call('valve', on ? 'close_valve' : 'open_valve', { entity_id: id }) : this.call(domainOf(id), 'toggle', { entity_id: id })}><span class=${`tgl ${on ? '' : 'off'}`}></span></button></div>`;
  }
  private routinesPanel() {
    const automations = this.ofDomain('automation', s => available(s)).sort((a, b) => this.name(a.entity_id).localeCompare(this.name(b.entity_id), locale()));
    const admin = !!this.hass?.user?.is_admin, active = automations.filter(s => s.state === 'on').length;
    const last = (s: HAState) => { const at = Date.parse(String(s.attributes.last_triggered ?? '')); return Number.isFinite(at) ? tr('Dernière fois : {when}', { when: new Intl.DateTimeFormat(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(at) }) : tr('Jamais déclenchée'); };
    return html`${this.head(tr('Routines'), tr('{n} active|{n} actives', { n: active }), admin ? html`<button class="btn primary sm" @click=${() => { this.routineRoom = ''; this.routineWhenRoom = ''; this.draft = { ...newRoutine(), then: { kind: 'covers-close', entities: this.inScope('cover', '', s => groupCover(s)) } }; this.routineState = ''; this.sub = { type: 'routine', id: '' }; }}>${mpIcon('plus', 15)}${tr('Nouvelle')}</button>` : nothing, this.back)}
      <div class="body">
        ${automations.length ? html`<div class="sg">${automations.map(s => html`<div class="rw"><span class="ib">${mpIcon('sparkle', 16)}</span><button class="txt" @click=${() => { this.detail = s.entity_id; }}><b>${this.name(s.entity_id)}</b><small>${last(s)}</small></button>
          <button class="end" role="switch" aria-checked=${s.state === 'on'} aria-label=${this.name(s.entity_id)} @click=${() => this.call('automation', s.state === 'on' ? 'turn_off' : 'turn_on', { entity_id: s.entity_id })}><span class=${`tgl ${s.state === 'on' ? '' : 'off'}`}></span></button></div>`)}</div>`
          : html`<p class="empty">${tr('Aucune routine pour le moment. Créez la première en deux touches.')}</p>`}
        ${admin ? html`<p class="muted" style="margin:0;font-size:13px">${tr('Les routines sont des automatisations Home Assistant : vous les retrouvez et les modifiez aussi dans Paramètres → Automatisations.')}</p>${this.habitSettings()}` : nothing}
      </div>`;
  }
  /** Builds a routine in two touches: what starts it, what it does, and a sentence that says it back. */
  private routinePanel() {
    const draft = this.draft, set = (change: Partial<Routine>) => { this.draft = { ...draft, ...change }; this.routineState = ''; };
    const rooms = this.placedAll, contacts = (roomId: string) => this.inScope('binary_sensor', roomId, s => contactSensor(s));
    const persons = people(this.hass?.states ?? {}), scenes = this.ofDomain('scene', s => available(s));
    const roomSelect = (value: string, change: (roomId: string) => void, has: (roomId: string) => boolean) => html`<select aria-label=${tr('Pièce')} @change=${(e: Event) => change((e.target as HTMLSelectElement).value)}>
      <option value="" .selected=${!value}>${tr('Toute la maison')}</option>${rooms.filter(p => has(p.room.id)).map(p => html`<option value=${p.room.id} .selected=${value === p.room.id}>${p.room.name}</option>`)}</select>`;
    const chip = (on: boolean, icon: MPIconName, label: string, pick: () => void) => html`<button class="pill" aria-pressed=${on} @click=${pick}>${mpIcon(icon, 13)}${label}</button>`;
    const w = draft.when, t = draft.then, scope = this.routineRoom;
    const thenScoped = (kind: 'climate-off'|'lights-on'|'covers-close', roomId: string) => ({ kind, entities: this.inScope(kind === 'climate-off' ? 'climate' : kind === 'lights-on' ? 'light' : 'cover', roomId) });
    const whenText = w.kind === 'opens' ? (this.routineWhenRoom ? tr('une fenêtre s’ouvre ({room})', { room: rooms.find(p => p.room.id === this.routineWhenRoom)?.room.name ?? '' }) : tr('une fenêtre s’ouvre')) : w.kind === 'sunset' ? tr('le soleil se couche') : w.kind === 'arrives' ? tr('quelqu’un arrive') : tr('il est {time}', { time: w.at || '—' });
    const where = scope ? rooms.find(p => p.room.id === scope)?.room.name ?? '' : tr('toute la maison');
    const thenText = t.kind === 'climate-off' ? tr('couper la climatisation ({where})', { where }) : t.kind === 'lights-on' ? tr('allumer les lumières ({where})', { where }) : t.kind === 'covers-close' ? tr('fermer les volets ({where})', { where }) : t.kind === 'notify' ? tr('m’envoyer une alerte') : tr('lancer la scène {scene}', { scene: t.scene ? this.name(t.scene) : '—' });
    const sentence = tr('Si {when}, alors {then}.', { when: whenText, then: thenText }), ready = routineReady({ ...draft, name: draft.name || sentence });
    return html`${this.head(tr('Nouvelle routine'), tr('Si… alors…'), html`<button class="btn primary sm" ?disabled=${!ready || this.routineState === 'saving'} @click=${() => void this.saveRoutine(sentence)}>${tr('Enregistrer')}</button>`, () => { this.sub = { type: 'routines', id: '' }; })}
      <div class="body">
        <div class="rlab">${tr('Si')}</div>
        <div class="houses wrap">
          ${chip(w.kind === 'opens', 'window', tr('Une fenêtre s’ouvre'), () => set({ when: { kind: 'opens', sensors: contacts(this.routineWhenRoom) } }))}
          ${chip(w.kind === 'sunset', 'moon', tr('Le soleil se couche'), () => set({ when: { kind: 'sunset', offsetMinutes: 0 } }))}
          ${chip(w.kind === 'arrives', 'motion', tr('Quelqu’un arrive'), () => set({ when: { kind: 'arrives', people: persons.map(p => p.id) } }))}
          ${chip(w.kind === 'time', 'sun', tr('À une heure'), () => set({ when: { kind: 'time', at: '07:00' } }))}
        </div>
        ${w.kind === 'opens' ? html`<label class="vol">${mpIcon('window', 16)}${roomSelect(this.routineWhenRoom, roomId => { this.routineWhenRoom = roomId; set({ when: { kind: 'opens', sensors: contacts(roomId) } }); }, roomId => contacts(roomId).length > 0)}<small class="muted">${tr('{n} capteur|{n} capteurs', { n: w.sensors.length })}</small></label>`
          : w.kind === 'arrives' ? html`<div class="houses wrap">${persons.map(p => chip(w.people.includes(p.id), 'user', p.name, () => set({ when: { kind: 'arrives', people: w.people.includes(p.id) ? w.people.filter(x => x !== p.id) : [...w.people, p.id] } })))}</div>`
            : w.kind === 'time' ? html`<label class="vol">${mpIcon('sun', 16)}<input type="time" .value=${w.at} aria-label=${tr('Heure')} @change=${(e: Event) => set({ when: { kind: 'time', at: (e.target as HTMLInputElement).value } })}><span></span></label>` : nothing}
        <div class="rlab">${tr('Alors')}</div>
        <div class="houses wrap">
          ${chip(t.kind === 'climate-off', 'thermo', tr('Couper la climatisation'), () => set({ then: thenScoped('climate-off', scope) }))}
          ${chip(t.kind === 'lights-on', 'bulb', tr('Allumer les lumières'), () => set({ then: thenScoped('lights-on', scope) }))}
          ${chip(t.kind === 'covers-close', 'shutter', tr('Fermer les volets'), () => set({ then: thenScoped('covers-close', scope) }))}
          ${chip(t.kind === 'notify', 'bell', tr('M’envoyer une alerte'), () => set({ then: { kind: 'notify', message: sentence } }))}
          ${scenes.length ? chip(t.kind === 'scene', 'sparkle', tr('Lancer une scène'), () => set({ then: { kind: 'scene', scene: scenes[0]!.entity_id } })) : nothing}
        </div>
        ${t.kind === 'climate-off' || t.kind === 'lights-on' || t.kind === 'covers-close' ? html`<label class="vol">${mpIcon('rooms', 16)}${roomSelect(scope, roomId => { this.routineRoom = roomId; set({ then: thenScoped(t.kind, roomId) }); }, roomId => this.inScope(t.kind === 'climate-off' ? 'climate' : t.kind === 'lights-on' ? 'light' : 'cover', roomId).length > 0)}<small class="muted">${tr('{n} équipement|{n} équipements', { n: t.entities.length })}</small></label>`
          : t.kind === 'notify' ? html`<label class="inp wide"><input .value=${t.message} aria-label=${tr('Message')} @input=${(e: Event) => set({ then: { kind: 'notify', message: (e.target as HTMLInputElement).value } })}></label>`
            : html`<label class="vol">${mpIcon('sparkle', 16)}<select aria-label=${tr('Scène')} @change=${(e: Event) => set({ then: { kind: 'scene', scene: (e.target as HTMLSelectElement).value } })}>${scenes.map(s => html`<option value=${s.entity_id} .selected=${t.scene === s.entity_id}>${this.name(s.entity_id)}</option>`)}</select><span></span></label>`}
        <div class="rlab">${tr('En résumé')}</div>
        <div class="live glass summary"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${sentence}</b><small>${tr('Tous les jours, dans toute la maison')}</small></div></div>
        <label class="inp wide">${mpIcon('text', 16)}<input .value=${draft.name} placeholder=${sentence} aria-label=${tr('Nom de la routine')} @input=${(e: Event) => set({ name: (e.target as HTMLInputElement).value })}></label>
        ${this.routineState === 'saved' ? html`<p class="note ok">${tr('Routine enregistrée dans Home Assistant.')}</p>` : this.routineState === 'error' ? html`<p class="note">${tr('Home Assistant a refusé la routine. Vérifiez que vous êtes administrateur.')}</p>` : nothing}
      </div>`;
  }
  private async saveRoutine(sentence: string) {
    const hass = this.hass;
    if (!hass?.fetchWithAuth) { this.routineState = 'error'; return; }
    this.routineState = 'saving';
    const routine = { ...this.draft, name: this.draft.name.trim() || sentence };
    try {
      const response = await hass.fetchWithAuth(`/api/config/automation/config/${automationId()}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(automationOf(routine)) });
      this.routineState = response.ok ? 'saved' : 'error';
      if (response.ok) window.setTimeout(() => { if (this.sub?.type === 'routine') this.sub = { type: 'routines', id: '' }; }, 1200);
    } catch { this.routineState = 'error'; }
  }
  private energyPanel() {
    const { power, energy } = energySummary(this.hass?.states ?? {});
    const watts = (w: number) => w >= 1000 ? `${this.format(w / 1000, 2)} kW` : `${this.format(w, 0)} W`;
    const bar = (value: number, max: number) => html`<i class="meter"><b style=${`width:${max ? Math.max(3, value / max * 100) : 0}%`}></b></i>`;
    return html`${this.head(tr('Énergie'), tr('En ce moment'), this.hass?.user?.is_admin ? html`<a class="pill" href="/energy">${tr('Tableau Énergie')}</a>` : nothing, this.back)}
      <div class="body">
        ${power.length || energy.length ? html`<p class="note info">${tr('Relevés indépendants : certains compteurs peuvent mesurer les mêmes usages.')}</p>` : nothing}
        ${power.length ? html`<div class="rlab">${tr('Puissance')}</div><div class="sg">${power.slice(0, 8).map(p => html`<button class="rw" @click=${() => { this.detail = p.id; }}><span class="ib">${mpIcon('gauge', 16)}</span><div style="flex:1"><b>${this.name(p.id)}</b>${this.roomOfEntity(p.id) ? html`<small>${this.roomOfEntity(p.id)}</small>` : nothing}${bar(p.watts, power[0]!.watts)}</div><span class="end"><b>${watts(p.watts)}</b></span></button>`)}</div>` : nothing}
        ${energy.length ? html`<div class="rlab">${tr('Compteurs d’énergie')}</div><div class="sg">${energy.slice(0, 8).map(e => html`<button class="rw" @click=${() => { this.detail = e.id; }}><span class="ib">${mpIcon('leaf', 16)}</span><div style="flex:1"><b>${this.name(e.id)}</b>${this.roomOfEntity(e.id) ? html`<small>${this.roomOfEntity(e.id)}</small>` : nothing}${bar(e.kwh, energy[0]!.kwh)}</div><span class="end"><b>${this.format(e.kwh, 1)} kWh</b></span></button>`)}</div>` : nothing}
        ${power.length || energy.length ? nothing : html`<p class="empty">${tr('Aucun capteur de puissance ou d’énergie pour le moment.')}</p>`}
      </div>`;
  }
  private outdoorPanel() {
    const states = this.hass?.states ?? {}, weather = this.ofDomain('weather', s => available(s))[0], sun = states['sun.sun'];
    const water = [...this.ofDomain('valve', s => available(s)), ...this.ofDomain('switch', s => available(s) && /arros|irrig|sprink|water|goutte|pelouse|jardin/i.test(`${s.entity_id} ${String(s.attributes.friendly_name ?? '')}`))].map(s => s.entity_id);
    const time = (value: unknown) => { const at = Date.parse(String(value ?? '')); return Number.isFinite(at) ? new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(at) : '—'; };
    const on = water.filter(id => this.on(id) || states[id]?.state === 'open').length;
    return html`${this.head(tr('Extérieur & arrosage'), water.length ? tr('{n} zone sur {total}|{n} zones sur {total}', { n: on, total: water.length }) : tr('Extérieur'), nothing, this.back)}
      <div class="body">
        ${weather ? html`<button class="live glass" @click=${() => { this.detail = weather.entity_id; }}><span class="ib">${mpIcon(weatherIcon(weather.state), 18)}</span><div><b>${finite(weather.attributes.temperature) === undefined ? weather.state : `${this.format(finite(weather.attributes.temperature)!)} ${String(weather.attributes.temperature_unit ?? '°')}`}</b><small>${[weatherName(weather.state), finite(weather.attributes.humidity) === undefined ? '' : `${this.format(finite(weather.attributes.humidity)!, 0)} %`, finite(weather.attributes.wind_speed) === undefined ? '' : `${this.format(finite(weather.attributes.wind_speed)!, 0)} ${String(weather.attributes.wind_speed_unit ?? 'km/h')}`].filter(Boolean).join(' · ')}</small></div></button>` : nothing}
        ${sun ? html`<div class="stat"><span class="pill">${mpIcon('sun', 13)}${tr('Lever {time}', { time: time(sun.attributes.next_rising) })}</span><span class="pill">${mpIcon('moon', 13)}${tr('Coucher {time}', { time: time(sun.attributes.next_setting) })}</span></div>` : nothing}
        ${water.length ? html`<div class="rlab">${tr('Arrosage')}</div><div class="sg">${water.map(id => this.toggleRow(id, stateLabel(id, states[id])))}</div>` : html`<p class="empty">${tr('Aucune vanne ni zone d’arrosage détectée.')}</p>`}
      </div>`;
  }
  private accessPanel() {
    const states = this.hass?.states ?? {};
    const cameras = this.ofDomain('camera', s => available(s)), locks = this.ofDomain('lock', s => available(s));
    const gates = this.ofDomain('cover', s => available(s) && ['garage', 'gate', 'door'].includes(String(s.attributes.device_class ?? ''))), alarms = this.ofDomain('alarm_control_panel', s => available(s));
    const access = this.entrances, contacts = access.contacts;
    // Cameras are only fetched while this panel is open: a fresh picture every ten seconds.
    if (cameras.length && !this.camTimer) this.camTimer = window.setInterval(() => { if (this.sub?.type !== 'access' || !this.isConnected) { clearInterval(this.camTimer); this.camTimer = undefined; return; } this.camTick++; this.requestUpdate(); }, 10_000);
    const picture = (s: HAState) => { const url = typeof s.attributes.entity_picture === 'string' ? s.attributes.entity_picture : ''; return url ? `background-image:url("${(/^(data|blob):/.test(url) ? url : `${url}${url.includes('?') ? '&' : '?'}mp=${this.camTick}`).replace(/"/g, '%22')}")` : ''; };
    const alarm = (s: HAState) => {
      const id = s.entity_id, features = Number(s.attributes.supported_features ?? 0), armed = s.state !== 'disarmed';
      // A panel that asks for a code keeps its own keypad.
      const coded = !!s.attributes.code_format && (armed || s.attributes.code_arm_required !== false);
      const arm = (service: string, label: string, primary = false) => html`<button class=${`btn sm ${primary ? 'primary' : ''}`} @click=${() => coded ? (this.detail = id) : this.call('alarm_control_panel', service, { entity_id: id })}>${label}</button>`;
      return html`<div class=${`live glass alarm ${armed ? 'armed' : ''}`}><span class="ib">${mpIcon('shield', 18)}</span><div><b>${this.name(id)}</b><small>${ALARM_STATES[s.state] ? tr(ALARM_STATES[s.state]!) : stateLabel(id, s)}</small>
        <div class="houses wrap">${armed ? arm('alarm_disarm', tr('Désactiver'), true) : html`${features & 1 ? arm('alarm_arm_home', tr('Activer · présent')) : nothing}${features & 2 ? arm('alarm_arm_away', tr('Activer · absent'), true) : nothing}${features & 4 ? arm('alarm_arm_night', tr('Activer · nuit')) : nothing}`}</div></div></div>`;
    };
    const watched = new Set([...locks, ...gates, ...alarms].map(s => s.entity_id));
    const passages = Array.isArray(this.logbook) ? this.logbook.filter(e => e.entity_id && (watched.has(e.entity_id) || contactSensor(states[e.entity_id]) || ['motion', 'occupancy'].includes(String(states[e.entity_id]?.attributes.device_class ?? '')))).slice(0, 8) : [];
    return html`${this.head(tr('Sécurité'), accessText(access), nothing, this.back)}
      <div class="body">
        ${alarms.map(alarm)}
        ${cameras.length ? html`<div class="cams">${cameras.map(s => html`<button class="cam" @click=${() => { this.detail = s.entity_id; }}><span style=${picture(s)}></span><b>${this.name(s.entity_id)}</b></button>`)}</div>` : nothing}
        ${contacts.length ? html`<div class="rlab">${tr('Ouvert en ce moment')}</div><div class="sg">${contacts.map(id => html`<button class="rw" @click=${() => { this.detail = id; }}><span class="ib" style="color:#ffb4b4">${mpIcon('window', 16)}</span><div><b>${this.name(id)}</b><small>${[stateLabel(id, states[id]), since(states[id])].filter(Boolean).join(' · ')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`)}</div>` : nothing}
        ${access.unknown.length ? html`<div class="rlab">${tr('États incomplets')}</div><div class="sg">${access.unknown.map(id => html`<button class="rw" @click=${() => { this.detail = id; }}><b>${this.name(id)}</b><small>${stateLabel(id, states[id])}</small></button>`)}</div>` : nothing}
        ${locks.length ? html`<div class="rlab">${tr('Serrures')}</div><div class="sg">${locks.map(s => html`<div class="rw"><span class="ib">${mpIcon('lock', 16)}</span><div><b>${this.name(s.entity_id)}</b><small>${stateLabel(s.entity_id, s)}</small></div><span class="end"><button class="pill" @click=${() => this.call('lock', s.state === 'locked' ? 'unlock' : 'lock', { entity_id: s.entity_id })}>${s.state === 'locked' ? tr('Déverrouiller') : tr('Verrouiller')}</button></span></div>`)}</div>` : nothing}
        ${gates.length ? html`<div class="rlab">${tr('Portes et portails')}</div><div class="sg">${gates.map(s => html`<div class="rw"><span class="ib">${mpIcon('door', 16)}</span><div><b>${this.name(s.entity_id)}</b><small>${stateLabel(s.entity_id, s)}</small></div><span class="end"><button class="pill" @click=${() => this.call('cover', s.state === 'closed' ? 'open_cover' : 'close_cover', { entity_id: s.entity_id })}>${s.state === 'closed' ? tr('Ouvrir') : tr('Fermer#cover')}</button></span></div>`)}</div>` : nothing}
        ${passages.length ? html`<div class="rlab">${tr('Derniers passages')}</div><div class="sg">${passages.map(e => html`<button class="rw" @click=${() => { this.detail = e.entity_id!; }}><span class="ib">${mpIcon(entityIcon(e.entity_id!, this.state(e.entity_id!)), 16)}</span><div><b>${e.name ?? this.name(e.entity_id!)}</b><small>${e.message ?? (e.state ? stateLabel(e.entity_id!, { ...this.state(e.entity_id!)!, state: e.state }) : '')}</small></div><span class="end"><small>${new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(e.when * 1000)}</small></span></button>`)}</div>` : nothing}
        ${cameras.length || locks.length || gates.length || alarms.length || access.total ? nothing : html`<p class="empty">${tr('Aucun accès surveillé')}</p>`}
      </div>`;
  }
  /** What happened at home over the last day, newest first, for the devices of the dashboard and of the plan. */
  private historyPanel() {
    const log = this.logbook;
    return html`${this.head(tr('Historique'), tr('Dernières 24 heures'), nothing, this.back)}
      <div class="body">
        ${!log ? html`<p class="empty">${tr('Chargement…')}</p>` : log === 'error' ? html`<p class="empty">${tr('L’historique ne répond pas.')}</p>` : log.length ? html`<div class="sg">${log.map(e => html`<button class="rw" @click=${() => { if (e.entity_id) this.detail = e.entity_id; }}><span class="ib">${mpIcon(e.entity_id ? entityIcon(e.entity_id, this.state(e.entity_id)) : 'info', 16)}</span><div><b>${e.name ?? (e.entity_id ? this.name(e.entity_id) : '')}</b><small>${e.message ?? (e.entity_id && e.state ? stateLabel(e.entity_id, { ...this.state(e.entity_id)!, state: e.state }) : e.state ?? '')}</small></div><span class="end"><small>${new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(e.when * 1000)}</small></span></button>`)}</div>` : html`<p class="empty">${tr('Rien ne s’est passé ces dernières 24 heures.')}</p>`}
      </div>`;
  }
  private loadLogbook() {
    const hass = this.hass;
    if (!hass || this.logbookAsked) return;
    this.logbookAsked = true;
    const ids = new Set([...this.entities, ...this.placedAll.flatMap(p => roomEntityIds(p.room)), ...this.media]);
    hass.callWS<LogEntry[]>({ type: 'logbook/get_events', start_time: new Date(Date.now() - 86_400_000).toISOString() })
      .then(events => { this.logbook = events.filter(e => !e.entity_id || ids.has(e.entity_id)).filter(e => e.entity_id).slice(-60).reverse(); })
      .catch(() => { this.logbook = 'error'; });
  }
  private backupPanel() {
    const admin = !!this.hass?.user?.is_admin;
    return html`${this.head(tr('Sauvegarde & partage'), this.lastExport ? tr('Dernière exportation : {when}', { when: new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(this.lastExport) }) : tr('Configuration MP Nexus'), nothing, this.back)}
      <div class="body">
        <div class="live glass"><span class="ib" style="color:#9fd0ff">${mpIcon('layers', 18)}</span><div><b>${tr('Configuration complète')}</b><small>${tr('Tableau de bord, apparence, plan 3D et équipements')}</small></div></div>
        ${admin ? html`<div class="acts"><button class="btn primary" @click=${() => void this.exportProject(false)}>${mpIcon('download', 16)}${tr('Exporter')}</button>
          <label class="btn">${mpIcon('up', 16)}${tr('Restaurer')}<input type="file" accept="application/json,.json" hidden @change=${(e: Event) => void this.restoreProject(e)}></label></div>
          <button class="btn" @click=${() => void this.exportProject(true)}>${mpIcon('sparkle', 16)}${tr('Partager comme modèle (sans données privées)')}</button>
          ${this.backupState ? html`<p class=${`note ${this.backupState.ok ? 'ok' : ''}`}>${this.backupState.text}</p>` : nothing}`
          : html`<p class="empty">${tr('Seul un administrateur peut exporter ou restaurer la configuration.')}</p>`}
        <p class="note info">${tr('Le modèle garde le plan, les pièces et l’apparence, sans vos appareils, vos zones, vos photos ni le nom de la maison. Les sauvegardes complètes de Home Assistant restent dans Paramètres → Système → Sauvegardes.')}</p>
      </div>`;
  }
  private async exportProject(template: boolean) {
    const hass = this.hass;
    if (!hass) return;
    try {
      const { project } = await readProject(hass);
      const blob = new Blob([JSON.stringify(template ? projectTemplate(project) : project, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = template ? backupName().replace('mp-nexus', 'mp-nexus-modele') : backupName();
      this.renderRoot.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      if (!template) { this.lastExport = Date.now(); try { localStorage.setItem(EXPORT_KEY, String(this.lastExport)); } catch { /* For this page only. */ } }
      this.backupState = { ok: true, text: template ? tr('Modèle téléchargé.') : tr('Configuration téléchargée.') };
    } catch { this.backupState = { ok: false, text: tr('La configuration n’a pas pu être lue.') }; }
  }
  private async restoreProject(event: Event) {
    const input = event.target as HTMLInputElement, file = input.files?.[0], hass = this.hass;
    input.value = '';
    if (!file || !hass) return;
    try {
      const project = parseProject(JSON.parse(await file.text()));
      const current = await readProject(hass);
      await saveProject(hass, { revision: current.revision, project });
      this.backupState = { ok: true, text: tr('Configuration restaurée.') };
    } catch { this.backupState = { ok: false, text: tr('Ce fichier n’est pas une configuration MP Nexus valide.') }; }
  }
  // ——— Appearance: wallpaper, accent, glass and type, for this screen or the whole house ———
  private lookSummary() {
    const a = this.appearance, ambiance = ambianceOf(a), ref = a.wallpaper ?? (a.backgroundUrl ? undefined : DEFAULT_WALLPAPER);
    const look = ambiance ? tr(ambiance.name) : libraryWallpaper(ref) ? tr(libraryWallpaper(ref)!.name) : isImported(ref) ? tr('Votre photo') : tr('Image personnalisée');
    if (this.houseDraft) return tr('{look} · non enregistré', { look });
    return Object.keys(this.screenLook).length ? tr('{look} · propre à cet écran', { look }) : look;
  }
  /** What the panel edits: the house's look (with its draft) for an administrator, else the look this screen shows. */
  private get lookTarget(): AppearanceConfig { return this.lookScope === 'house' ? this.houseDraft ?? this.houseLook : this.appearance; }
  private setLook(change: Partial<AppearanceConfig>) {
    if (this.lookScope === 'house') this.houseDraft = { ...(this.houseDraft ?? this.houseLook), ...change };
    else { this.screenLook = cleanLook({ ...this.screenLook, ...change }); this.writeLook(this.screenLook); }
    this.lookNote = undefined;
    this.applyLook();
  }
  private loadImported() {
    const hass = this.hass;
    if (!hass || this.imported) return;
    this.imported = [];
    listWallpapers(hass).then(({ wallpapers, max }) => { this.imported = Array.isArray(wallpapers) ? wallpapers : []; if (typeof max === 'number') this.importedMax = max; this.requestUpdate(); }).catch(() => { /* An older integration: the library alone. */ });
  }
  private async importWallpaper(event: Event) {
    const input = event.target as HTMLInputElement, file = input.files?.[0], hass = this.hass;
    input.value = '';
    if (!file || !hass) return;
    this.lookBusy = true; this.lookNote = { ok: true, text: tr('Préparation de la photo…') }; this.requestUpdate();
    try {
      const id = await uploadWallpaper(hass, await prepareWallpaper(file));
      this.imported = [{ id, size: 0, modified: Date.now() / 1000 }, ...(this.imported ?? [])];
      this.pickWallpaper(id);
      this.lookNote = { ok: true, text: tr('Photo importée. « Assortir au fond » choisit une couleur qui lui va.') };
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      this.lookNote = { ok: false, text: code === 'too_many' ? tr('{n} photos au plus : supprimez-en une avant d’en importer une autre.', { n: this.importedMax }) : code === 'invalid_file' ? tr('Ce fichier n’est pas une image lisible.') : tr('La photo n’a pas pu être importée.') };
    } finally { this.lookBusy = false; this.requestUpdate(); }
  }
  private pendingRemoval = '';
  private async removeWallpaper(id: string) {
    const hass = this.hass;
    if (!hass) return;
    if (this.pendingRemoval !== id) { this.pendingRemoval = id; this.requestUpdate(); return; }
    this.pendingRemoval = '';
    try {
      await deleteWallpaper(hass, id);
      this.imported = (this.imported ?? []).filter(w => w.id !== id);
      if (this.screenLook.wallpaper === id || this.screenLook.nightWallpaper === id) { const { wallpaper, nightWallpaper, ...rest } = this.screenLook; this.screenLook = { ...rest, ...(wallpaper === id ? {} : { wallpaper }), ...(nightWallpaper === id ? {} : { nightWallpaper }) }; this.screenLook = cleanLook(this.screenLook); this.writeLook(this.screenLook); }
      this.lookNote = { ok: true, text: tr('Photo supprimée.') };
    } catch { this.lookNote = { ok: false, text: tr('La photo n’a pas pu être supprimée.') }; }
    this.applyLook();
  }
  private pickWallpaper(id: string | undefined) {
    if (this.lookSlot === 'night') { this.setLook({ nightWallpaper: id }); return; }
    const library = libraryWallpaper(id);
    this.setLook({ wallpaper: id, backgroundPosition: library?.position ?? 'center' });
  }
  /** The accent of a library wallpaper is chosen with it; for a photo, the most present vivid colour of the picture. */
  private async matchAccent() {
    const a = this.lookTarget, ref = a.wallpaper, library = libraryWallpaper(ref ?? (a.backgroundUrl ? undefined : DEFAULT_WALLPAPER));
    if (library) { this.setLook({ accent: library.accent, glassTint: library.tint }); return; }
    const accent = await accentOf(wallpaperSource(a, this.hass, false, () => undefined));
    if (accent) this.setLook({ accent });
    else this.lookNote = { ok: false, text: tr('La couleur de cette image n’a pas pu être lue.') };
    this.requestUpdate();
  }
  /** The choices of this screen are kept as they are made; the button says so and loads the page again, every view with them. */
  private saveScreenButton() {
    return html`<button class="btn primary" @click=${() => location.reload()}>${mpIcon('check', 16)}${tr('Enregistrer et recharger')}</button>`;
  }
  private async saveHouseLook() {
    const hass = this.hass, draft = this.houseDraft;
    if (!hass || !draft) return;
    const before = this.houseLook as unknown as Record<string, unknown>, after = draft as unknown as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
    this.lookBusy = true; this.requestUpdate();
    try {
      const current = await readProject(hass);
      const appearance = { ...current.project.appearance } as Record<string, unknown>;
      for (const key of keys) { if (after[key] === undefined) delete appearance[key]; else appearance[key] = after[key]; }
      const saved = await saveProject(hass, { revision: current.revision, project: parseProject({ ...current.project, appearance }) });
      this.houseLook = saved.project.appearance; this.houseDraft = undefined;
      this.lookNote = { ok: true, text: tr('Enregistré pour toute la maison.') };
      dispatchEvent(new CustomEvent(LOOK_CHANGED, { detail: { house: this.houseLook, connection: hass.connection } }));
    } catch { this.lookNote = { ok: false, text: tr('L’apparence n’a pas pu être enregistrée.') }; }
    this.lookBusy = false;
    this.applyLook();
  }
  private appearancePanel() {
    this.loadImported();
    const admin = !!this.hass?.user?.is_admin, house = this.lookScope === 'house', a = this.lookTarget, night = this.lookSlot === 'night';
    const current = night ? a.nightWallpaper : a.wallpaper ?? (a.backgroundUrl ? undefined : DEFAULT_WALLPAPER);
    const ambiance = ambianceOf(a), accent = a.accent ?? '#69b7ff', ready = () => this.requestUpdate();
    const range = (label: string, value: number, min: number, max: number, step: number, shown: string, change: (v: number) => void) => html`<label class="rng"><span><b>${label}</b><small>${shown}</small></span><input type="range" min=${min} max=${max} step=${step} .value=${String(value)} @input=${(e: Event) => change(Number((e.target as HTMLInputElement).value))}></label>`;
    const tile = (id: string | undefined, image: string | undefined, label: string, remove = false) => html`<div class="wp-cell"><button class="wp" aria-pressed=${current === id} aria-label=${label} title=${label} style=${image ? `background-image:${cssImage(image)}` : ''} @click=${() => this.pickWallpaper(id)}>${image ? nothing : html`<span class="wp-same">${mpIcon('sun', 18)}</span>`}<span class="wp-name">${label}</span></button>
      ${remove && admin ? html`<button class="wp-del" aria-label=${this.pendingRemoval === id ? tr('Confirmer la suppression') : tr('Supprimer')} title=${this.pendingRemoval === id ? tr('Confirmer la suppression') : tr('Supprimer')} data-confirm=${this.pendingRemoval === id} @click=${() => void this.removeWallpaper(id!)}>${this.pendingRemoval === id ? tr('Supprimer ?') : mpIcon('close', 14)}</button>` : nothing}</div>`;
    const fonts: ['elegant'|'modern'|'soft', 'Élégante'|'Moderne'|'Douce', string][] = [['elegant', 'Élégante', 'Georgia,serif'], ['modern', 'Moderne', 'Inter,system-ui,sans-serif'], ['soft', 'Douce', 'ui-rounded,system-ui,sans-serif']];
    const overridden = house && Object.keys(this.screenLook).length;
    return html`${this.head(tr('Apparence'), house ? tr('Pour toute la maison') : tr('Sur cet écran'), nothing, this.back)}
      <div class="body look">
        ${admin ? html`<div class="layers" role="group" aria-label=${tr('Appliquer à')}>
          <button aria-pressed=${!house} @click=${() => { this.lookScope = 'screen'; this.requestUpdate(); }}>${mpIcon('tv', 15)}<span>${tr('Cet écran')}</span></button>
          <button aria-pressed=${house} @click=${() => { this.lookScope = 'house'; this.requestUpdate(); }}>${mpIcon('home', 15)}<span>${tr('Toute la maison')}</span></button></div>`
          : html`<p class="note info">${tr('Vos choix s’appliquent à cet écran seulement.')}</p>`}
        ${overridden ? html`<p class="note info">${tr('Cet écran garde ses propres réglages par-dessus ceux de la maison.')} <button class="lnk" @click=${() => { this.screenLook = {}; this.writeLook({}); this.applyLook(); }}>${tr('Les retirer')}</button></p>` : nothing}

        ${house ? nothing : screenPicker(this.homeScreen, this.profiles, this.spatial)}
        <div class="rlab">${tr('Ambiances')}</div>
        <div class="amb">${AMBIANCES.map(x => { const w = libraryWallpaper(x.look.wallpaper)!; return html`<button class="amb-card" aria-pressed=${ambiance === x} style=${`--amb:${x.look.accent}`} @click=${() => this.setLook(x.look)}><span class="amb-img" style=${`background-image:${cssImage(w.thumb)}`}></span><span class="amb-name"><i></i>${tr(x.name)}</span></button>`; })}</div>

        <div class="rlab">${tr('Fond d’écran')}</div>
        <div class="layers" role="group" aria-label=${tr('Moment de la journée')}>
          <button aria-pressed=${!night} @click=${() => { this.lookSlot = 'day'; this.requestUpdate(); }}>${mpIcon('sun', 15)}<span>${tr('Jour')}</span></button>
          <button aria-pressed=${night} @click=${() => { this.lookSlot = 'night'; this.requestUpdate(); }}>${mpIcon('moon', 15)}<span>${a.nightWallpaper ? tr('Nuit') : tr('Nuit · comme le jour')}</span></button></div>
        ${night ? html`<p class="note">${tr('Ce fond remplace celui du jour du coucher au lever du soleil.')}</p>` : nothing}
        <div class="wps">
          ${night ? tile(undefined, undefined, tr('Comme le jour')) : nothing}
          ${(this.imported ?? []).map(w => tile(w.id, importedSource(this.hass, w.id, ready), tr('Votre photo'), true))}
          ${WALLPAPERS.map(w => tile(w.id, w.thumb, tr(w.name)))}
          ${admin ? html`<label class=${`wp wp-add ${this.lookBusy ? 'busy' : ''}`} title=${tr('Importer une photo')}>${mpIcon('up', 20)}<span>${tr('Importer une photo')}</span><input type="file" accept="image/*" hidden ?disabled=${this.lookBusy} @change=${(e: Event) => void this.importWallpaper(e)}></label>` : nothing}
        </div>
        ${!night && !current && a.backgroundUrl ? html`<p class="note">${tr('Image personnalisée du Studio : {path}', { path: a.backgroundUrl })}</p>` : nothing}
        <div class="layers" role="group" aria-label=${tr('Cadrage')}>${(['left', 'center', 'right'] as const).map(p => html`<button aria-pressed=${(a.backgroundPosition ?? 'right') === p} @click=${() => this.setLook({ backgroundPosition: p })}><span>${tr(p === 'left' ? 'Gauche' : p === 'center' ? 'Centre' : 'Droite')}</span></button>`)}</div>
        ${range(tr('Assombrissement'), Math.round((a.backgroundDim ?? .44) * 100), 0, 80, 1, `${Math.round((a.backgroundDim ?? .44) * 100)} %`, v => this.setLook({ backgroundDim: v / 100 }))}
        ${range(tr('Flou du fond'), a.backgroundBlur ?? 0, 0, 20, 1, `${a.backgroundBlur ?? 0} px`, v => this.setLook({ backgroundBlur: v }))}

        <div class="rlab">${tr('Couleur d’accentuation')}</div>
        <div class="sws">${ACCENTS.map(([value, name]) => html`<button class="swatch" style=${`--sw:${value}`} aria-pressed=${accent.toLowerCase() === value} aria-label=${tr(name)} title=${tr(name)} @click=${() => this.setLook({ accent: value })}></button>`)}
          <label class="swatch custom" aria-pressed=${!ACCENTS.some(([value]) => value === accent.toLowerCase())} title=${tr('Autre couleur')} style=${`--sw:${accent}`}>${mpIcon('palette', 15)}<input type="color" aria-label=${tr('Autre couleur')} .value=${accent} @input=${(e: Event) => this.setLook({ accent: (e.target as HTMLInputElement).value })}></label></div>
        <button class="btn" @click=${() => void this.matchAccent()}>${mpIcon('sparkle', 16)}${tr('Assortir au fond')}</button>

        <div class="rlab">${tr('Verre')}</div>
        ${range(tr('Opacité'), Math.round((a.glassOpacity ?? .62) * 100), 25, 90, 1, `${Math.round((a.glassOpacity ?? .62) * 100)} %`, v => this.setLook({ glassOpacity: v / 100 }))}
        ${range(tr('Flou du verre'), a.glassBlur ?? 22, 0, 40, 1, `${a.glassBlur ?? 22} px`, v => this.setLook({ glassBlur: v }))}
        ${range(tr('Arrondis'), a.radius ?? 22, 10, 38, 1, `${a.radius ?? 22} px`, v => this.setLook({ radius: v }))}
        <div class="sg"><div class="rw"><span class="ib">${mpIcon('palette', 16)}</span><div><b>${tr('Teinte du verre')}</b><small>${a.glassTint ?? '#12344f'}</small></div><span class="end"><input class="tint" type="color" aria-label=${tr('Teinte du verre')} .value=${a.glassTint ?? '#12344f'} @input=${(e: Event) => this.setLook({ glassTint: (e.target as HTMLInputElement).value })}></span></div>
          <div class="rw"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Effets animés')}</b><small>${tr('Transitions et mouvements doux')}</small></div><button class="end" role="switch" aria-checked=${a.motion !== false} aria-label=${tr('Effets animés')} @click=${() => this.setLook({ motion: a.motion === false })}><span class=${`tgl ${a.motion !== false ? '' : 'off'}`}></span></button></div></div>

        <div class="rlab">${tr('Typographie')}</div>
        <div class="layers" role="group" aria-label=${tr('Typographie')}>${fonts.map(([value, label, family]) => html`<button aria-pressed=${(a.fontStyle ?? 'elegant') === value} style=${`font-family:${family};font-size:14px`} @click=${() => this.setLook({ fontStyle: value })}><span>${tr(label)}</span></button>`)}</div>

        ${this.lookNote ? html`<p class=${`note ${this.lookNote.ok ? 'ok' : ''}`} role="status">${this.lookNote.text}</p>` : nothing}
        ${house ? html`<div class="acts"><button class="btn" ?disabled=${!this.houseDraft || this.lookBusy} @click=${() => { this.houseDraft = undefined; this.lookNote = undefined; this.applyLook(); }}>${tr('Annuler')}</button>
          <button class="btn primary" ?disabled=${!this.houseDraft || this.lookBusy} @click=${() => void this.saveHouseLook()}>${mpIcon('check', 16)}${tr('Enregistrer pour la maison')}</button></div>`
          : html`${Object.keys(this.screenLook).length ? html`<button class="btn" @click=${() => { this.screenLook = {}; this.writeLook({}); this.lookNote = undefined; this.applyLook(); }}>${mpIcon('home', 16)}${tr('Reprendre le style de la maison')}</button>` : nothing}${this.saveScreenButton()}`}
      </div>`;
  }
  // ——— Personnaliser: the colours of the plan, its layers, the home page and the devices set aside ———
  private customizeSummary() {
    const a = this.appearance, hidden = a.hiddenEntities?.length ?? 0, colours = Object.keys(a.planColors ?? {}).length || (a.planGlow ?? 1) !== 1;
    return [colours ? tr('Couleurs du plan choisies') : tr('Couleurs du plan, calques, accueil'), hidden ? tr('{n} appareil masqué|{n} appareils masqués', { n: hidden }) : ''].filter(Boolean).join(' · ');
  }
  /** Only the colours that differ from those of MP Nexus are kept: a later change of the defaults still reaches the others. */
  private setPlanColors(colors: Partial<Record<PlanColor, string>>) {
    const kept = Object.fromEntries(PLAN_COLOR_KEYS.map(key => [key, colors[key]?.toLowerCase()]).filter(([key, value]) => value && value !== DEFAULT_PALETTE[key as PlanColor]));
    this.setLook({ planColors: Object.keys(kept).length ? kept : undefined });
  }
  private toggleListed<T extends string>(list: readonly T[] | undefined, item: T, on: boolean): T[] | undefined {
    const next = on ? [...new Set([...(list ?? []), item])] : (list ?? []).filter(x => x !== item);
    return next.length ? next : undefined;
  }
  private customizePanel() {
    const admin = !!this.hass?.user?.is_admin, house = this.lookScope === 'house', a = this.lookTarget, states = this.hass?.states ?? {};
    const palette = planPalette(a.planColors, a.planGlow), chosen = a.planColors ?? {}, arrival = ARRIVALS.find(([id]) => id === a.houseArrival) ?? ARRIVALS[0];
    const toggle = (on: boolean, label: string, change: () => void) => html`<button class="end" role="switch" aria-checked=${on} aria-label=${label} @click=${change}><span class=${`tgl ${on ? '' : 'off'}`}></span></button>`;
    const row = (icon: MPIconName, title: string, sub: string, on: boolean, change: () => void) => html`<div class="rw"><span class="ib">${mpIcon(icon, 16)}</span><div><b>${title}</b><small>${sub}</small></div>${toggle(on, title, change)}</div>`;
    const colour = (key: PlanColor, label: string) => html`<div class="pcl"><label class="pc" style=${`--sw:${palette[key]}`} title=${label}><input type="color" aria-label=${label} .value=${palette[key]} @input=${(e: Event) => this.setPlanColors({ ...chosen, [key]: (e.target as HTMLInputElement).value })}></label><span>${label}</span></div>`;
    const palettes = PLAN_PALETTES.map(p => ({ ...p, colors: p.name === 'Accent' ? accentPalette(this.appearance.accent ?? '#69b7ff') : p.colors }));
    const current = palettes.find(p => PLAN_COLOR_KEYS.every(key => (p.colors[key] ?? DEFAULT_PALETTE[key]).toLowerCase() === palette[key].toLowerCase()));
    const layers: [Exclude<PlanMode, 'lights'>, MPIconName, MessageKey, string][] = [['climate', 'thermo', 'Climat', tr('Températures pièce par pièce')], ['openings', 'window', 'Ouvrants', tr('Portes, fenêtres et volets')], ['media', 'tv', 'Audio-vidéo', tr('Télévisions et enceintes')], ['laundry', 'washer', 'Buanderie', tr('Lave-linge et sèche-linge')]];
    const hidden = new Set(a.hiddenEntities ?? []), query = fold(this.hideQuery.trim());
    const groups: [string, MPIconName, string, (id: string) => boolean][] = [
      ['players', 'speaker', tr('Lecteurs multimédia'), id => id.startsWith('media_player.')], ['lights', 'bulb', tr('Lumières'), id => id.startsWith('light.')],
      ['covers', 'shutter', tr('Volets et portails'), id => id.startsWith('cover.')], ['climate', 'thermo', tr('Climat'), id => id.startsWith('climate.')],
      ['switches', 'power', tr('Prises et interrupteurs'), id => ['switch', 'fan', 'input_boolean'].includes(domainOf(id))],
    ];
    const all = Object.keys(states).sort((x, y) => this.name(x).localeCompare(this.name(y), locale()));
    const device = (id: string) => { const shown = !hidden.has(id), name = this.name(id), room = shown ? this.roomOfEntity(id) : undefined;
      return html`<div class=${`rw ${shown ? '' : 'off'}`}><span class="ib">${mpIcon(entityIcon(id, states[id]), 16)}</span><div><b>${name}</b><small>${shown ? room ?? id : tr('Masqué · ni affiché, ni compté')}</small></div>${toggle(shown, tr('Afficher {name}', { name }), () => this.setLook({ hiddenEntities: this.toggleListed(a.hiddenEntities, id, shown) }))}</div>`; };
    return html`${this.head(tr('Personnaliser'), house ? tr('Pour toute la maison') : tr('Sur cet écran'), nothing, this.back)}
      <div class="body look">
        ${admin ? html`<div class="layers" role="group" aria-label=${tr('Appliquer à')}>
          <button aria-pressed=${!house} @click=${() => { this.lookScope = 'screen'; this.requestUpdate(); }}>${mpIcon('tv', 15)}<span>${tr('Cet écran')}</span></button>
          <button aria-pressed=${house} @click=${() => { this.lookScope = 'house'; this.requestUpdate(); }}>${mpIcon('home', 15)}<span>${tr('Toute la maison')}</span></button></div>`
          : html`<p class="note info">${tr('Vos choix s’appliquent à cet écran seulement.')}</p>`}

        <div class="rlab">${tr('Style du plan 3D')}</div>
        <div class="sg">${row('sparkle', tr('Maison en hologramme'), tr('La maison flotte sur la photo, sans cadre'), a.planStyle === 'hologram', () => this.setLook({ planStyle: a.planStyle === 'hologram' ? undefined : 'hologram' }))}${a.planStyle === 'hologram' ? row('drop', tr('Lumière et météo sur la photo'), tr('La photo suit le soleil de chez vous, les nuages, la pluie, la neige et le vent'), a.photoWeather !== false, () => this.setLook({ photoWeather: a.photoWeather === false ? undefined : false })) : nothing}${a.planStyle === 'hologram' ? row('home', tr('La maison se dessine à l’ouverture'), tr('Une constellation qui prend forme, chaque fois que vous ouvrez Nexus'), a.houseDrawing !== false, () => this.setDrawing(a.houseDrawing === false)) : nothing}${a.planStyle === 'hologram' ? row('hand', tr('Régler en touchant la pièce'), tr('Dans une pièce, touchez une lampe, un volet ou la télévision pour les régler'), a.roomTouch === true, () => this.setLook({ roomTouch: a.roomTouch === true ? undefined : true })) : nothing}</div>
        ${a.planStyle === 'hologram' ? html`<div class="rsub">${tr('Apparition de la maison')}</div><div class="layers" role="group" aria-label=${tr('Apparition de la maison')}>${ARRIVALS.map(([id, label]) => html`<button aria-pressed=${arrival[0] === id} @click=${() => this.setArrival(id)}><span>${tr(label)}</span></button>`)}</div>
        <p class="hint-text">${tr(arrival[2])}</p>` : nothing}
        ${a.planStyle === 'hologram' ? html`<div class="rsub">${tr('Nord du plan')}</div><div class="layers" role="group" aria-label=${tr('Nord du plan')}>${([[undefined, 'Non réglé'], [0, 'En haut'], [90, 'À droite'], [180, 'En bas'], [270, 'À gauche']] as const).map(([value, label]) => html`<button aria-pressed=${a.planNorth === value} @click=${() => this.setLook({ planNorth: value })}><span>${tr(label)}</span></button>`)}</div>
        ${a.planNorth === undefined ? nothing : html`<label class="rng"><span><b>${tr('Nord du plan')}</b><small>${Math.round(a.planNorth)}°</small></span><input type="range" min="0" max="355" step="5" .value=${String(a.planNorth)} @input=${(e: Event) => this.setLook({ planNorth: Number((e.target as HTMLInputElement).value) })}></label>`}
        <p class="hint-text">${tr('Indiquez où est le nord quand le plan est vu de dessus : le soleil entre alors par les bonnes fenêtres.')}</p>` : nothing}

        <div class="rlab">${tr('Couleurs du plan 3D')}</div>
        <div class="pals">${palettes.map(p => html`<button class="pal" aria-pressed=${current === p} @click=${() => this.setPlanColors(p.colors)}><span class="pal-dots">${(['lights', 'selected', 'open', 'media', 'hot'] as const).map(key => html`<i style=${`background:${p.colors[key] ?? DEFAULT_PALETTE[key]}`}></i>`)}</span><span>${tr(p.name)}</span></button>`)}</div>
        <p class="hint-text">${tr('Touchez une pastille pour choisir sa couleur.')}</p>
        <div class="rsub">${tr('Pièces')}</div>
        <div class="pcs">${colour('lights', tr('Lumière allumée'))}${colour('selected', tr('Pièce choisie'))}${colour('room', tr('Pièces au repos'))}${colour('house', tr('Halo sous la maison'))}</div>
        <div class="rsub">${tr('Calques')}</div>
        <div class="pcs">${colour('open', tr('Porte ou fenêtre ouverte'))}${colour('daylight', tr('Volets ouverts'))}${colour('media', tr('Média en lecture'))}${colour('laundry', tr('Machine en cours'))}</div>
        <div class="rsub">${tr('Températures')}</div>
        <div class="pcs">${colour('cold', '< 18 °C')}${colour('cool', '18 – 21 °C')}${colour('mild', '21 – 24 °C')}${colour('hot', '≥ 24 °C')}</div>
        <label class="rng"><span><b>${tr('Intensité des halos')}</b><small>${Math.round(palette.glow * 100)} %</small></span><input type="range" min="30" max="180" step="5" .value=${String(Math.round(palette.glow * 100))} @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value) / 100; this.setLook({ planGlow: v === 1 ? undefined : v }); }}></label>
        ${a.planColors || a.planGlow !== undefined ? html`<button class="btn" @click=${() => this.setLook({ planColors: undefined, planGlow: undefined })}>${mpIcon('back', 16)}${tr('Couleurs d’origine')}</button>` : nothing}

        <div class="rlab">${tr('Calques du plan')}</div>
        <div class="sg">${row('bulb', tr('Lumières'), tr('Toujours proposé'), true, () => undefined)}${layers.map(([mode, icon, label, sub]) => row(icon, tr(label), sub, !a.hiddenLayers?.includes(mode), () => this.setLook({ hiddenLayers: this.toggleListed(a.hiddenLayers, mode, !a.hiddenLayers?.includes(mode)) })))}</div>

        <div class="rlab">${tr('Accueil')}</div>
        <div class="sg">
          ${row('gauge', tr('Résumé de la maison'), tr('Lumières, températures, ouvertures en un coup d’œil'), a.showStats !== false, () => this.setLook({ showStats: a.showStats === false }))}
          ${row('sparkle', tr('Scènes'), tr('Sous le plan de l’accueil'), a.showScenes !== false, () => this.setLook({ showScenes: a.showScenes === false }))}
          ${row('clock', tr('Horloge'), tr('Dans la barre du haut sur grand écran'), a.showClock !== false, () => this.setLook({ showClock: a.showClock === false }))}
        </div>

        <div class="rlab">${tr('Appareils affichés')}</div>
        <p class="hint-text">${tr('Un appareil masqué disparaît de MP Nexus : il n’est plus affiché, ni compté sur le plan, l’accueil ou le multimédia.')}</p>
        <label class="srch"><span class="inp">${mpIcon('search', 16)}<input type="search" placeholder=${tr('Rechercher un appareil')} aria-label=${tr('Rechercher un appareil')} .value=${this.hideQuery} @input=${(e: Event) => { this.hideQuery = (e.target as HTMLInputElement).value; this.requestUpdate(); }}></span></label>
        ${groups.map(([key, icon, title, test]) => {
          const ids = all.filter(id => test(id) && (!query || fold(`${this.name(id)} ${id}`).includes(query)));
          if (!ids.length) return nothing;
          const off = ids.filter(id => hidden.has(id)).length;
          return html`<details class="hide-group" ?open=${!!query || key === 'players'}><summary><span class="ib">${mpIcon(icon, 16)}</span><b>${title}</b><small>${off ? tr('{n} masqué sur {total}|{n} masqués sur {total}', { n: off, total: ids.length }) : tr('{n} affiché|{n} affichés', { n: ids.length })}</small></summary><div class="sg">${ids.map(device)}</div></details>`;
        })}
        ${hidden.size ? html`<button class="btn" @click=${() => this.setLook({ hiddenEntities: undefined })}>${mpIcon('check', 16)}${tr('Tout réafficher')}</button>` : nothing}

        ${this.lookNote ? html`<p class=${`note ${this.lookNote.ok ? 'ok' : ''}`} role="status">${this.lookNote.text}</p>` : nothing}
        ${house ? html`<div class="acts"><button class="btn" ?disabled=${!this.houseDraft || this.lookBusy} @click=${() => { this.houseDraft = undefined; this.lookNote = undefined; this.applyLook(); }}>${tr('Annuler')}</button>
          <button class="btn primary" ?disabled=${!this.houseDraft || this.lookBusy} @click=${() => void this.saveHouseLook()}>${mpIcon('check', 16)}${tr('Enregistrer pour la maison')}</button></div>` : this.saveScreenButton()}
      </div>`;
  }
  private hideQuery = '';
  private saverPanel() {
    const saver = this.saver, set = (change: Partial<SaverPrefs>) => { this.saver = { ...saver, ...change }; writeSaver(this.saver); this.lastActivity = Date.now(); };
    const sensors = this.ofDomain('binary_sensor', s => ['motion', 'occupancy', 'presence'].includes(String(s.attributes.device_class ?? '')));
    const widgets: [SaverWidget, 'Heure'|'Météo'|'Minuteur'|'Musique'|'Alertes'|'Qui est là'][] = [['clock', 'Heure'], ['weather', 'Météo'], ['timer', 'Minuteur'], ['music', 'Musique'], ['alerts', 'Alertes'], ['people', 'Qui est là']];
    const contents: [SaverContent, 'Photos'|'Maison vivante'|'Plan 3D'|'Horloge'][] = [...(this.appearance.planStyle === 'hologram' && this.plan ? [['house', 'Maison vivante'] as [SaverContent, 'Maison vivante']] : []), ['photos', 'Photos'], ['plan', 'Plan 3D'], ['clock', 'Horloge']], showing = this.saverContent;
    const sources: [SaverPhotos, 'Toutes les photos'|'Mes photos'|'La bibliothèque'][] = [['all', 'Toutes les photos'], ['mine', 'Mes photos'], ['library', 'La bibliothèque']];
    const transitions: [SaverTransition, 'Au hasard'|'Fondu'|'Glissement'|'Zoom'|'Flou'|'Balayage'|'Cercle'][] = [['random', 'Au hasard'], ['fade', 'Fondu'], ['slide', 'Glissement'], ['zoom', 'Zoom'], ['blur', 'Flou'], ['wipe', 'Balayage'], ['circle', 'Cercle']];
    const spins: [SaverSpin, 'Arrêtée'|'Lente'|'Normale'|'Rapide'][] = [['off', 'Arrêtée'], ['slow', 'Lente'], ['normal', 'Normale'], ['fast', 'Rapide']];
    const every = (n: number) => n < 60 ? tr('{n} s', { n }) : tr('{n} min', { n: n / 60 });
    const choice = <T extends string | number>(label: string, value: T, options: [T, string][], change: (value: string) => void) =>
      html`<select aria-label=${label} @change=${(e: Event) => change((e.target as HTMLSelectElement).value)}>${options.map(([v, text]) => html`<option value=${String(v)} .selected=${v === value}>${text}</option>`)}</select>`;
    const mine = this.imported?.length ?? 0;
    return html`${this.head(tr('Écran de veille'), saver.enabled ? tr('Après {n} min sans toucher l’écran', { n: saver.delayMinutes }) : tr('Désactivé sur cet écran'), html`<button class="end" role="switch" aria-checked=${saver.enabled} aria-label=${tr('Écran de veille')} @click=${() => set({ enabled: !saver.enabled })}><span class=${`tgl ${saver.enabled ? '' : 'off'}`}></span></button>`, this.back)}
      <div class="body">
        <div class="rlab">${tr('Contenu')}</div>
        <div class="layers">${contents.map(([value, label]) => html`<button aria-pressed=${showing === value} @click=${() => set({ content: value })}><span>${tr(label)}</span></button>`)}</div>
        ${showing === 'photos' ? html`<div class="sg">
          <div class="rw"><span class="ib">${mpIcon('palette', 16)}</span><div><b>${tr('Diaporama')}</b><small>${mine ? tr('{n} photo importée|{n} photos importées', { n: mine }) : tr('Importez-les dans Apparence')}</small></div><span class="end">${choice(tr('Diaporama'), saver.photos, sources.map(([v, l]) => [v, tr(l)]), v => set({ photos: v as SaverPhotos }))}</span></div>
          <div class="rw"><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Transition')}</b><small>${tr('Entre deux photos')}</small></div><span class="end">${choice(tr('Transition'), saver.transition, transitions.map(([v, l]) => [v, tr(l)]), v => set({ transition: v as SaverTransition }))}</span></div>
          <div class="rw"><span class="ib">${mpIcon('repeat', 16)}</span><div><b>${tr('Photo suivante')}</b><small>${tr('après')}</small></div><span class="end">${choice(tr('Photo suivante'), saver.photoSeconds, SAVER_PHOTO_SECONDS.map(n => [n, every(n)]), v => set({ photoSeconds: Number(v) }))}</span></div>
        </div>` : showing === 'house' ? html`<p class="muted">${tr('La maison en grand, avec sa lumière et sa météo du moment')}</p><div class="sg"><div class="rw"><span class="ib">${mpIcon('orbit', 16)}</span><div><b>${tr('Rotation du plan')}</b><small>${tr('La maison tourne lentement sur elle-même')}</small></div><span class="end">${choice(tr('Rotation du plan'), saver.spin, spins.map(([v, l]) => [v, tr(l)]), v => set({ spin: v as SaverSpin }))}</span></div></div>` : showing === 'plan' ? html`<div class="sg">
          <div class="rw"><span class="ib">${mpIcon('orbit', 16)}</span><div><b>${tr('Rotation du plan')}</b><small>${tr('La maison tourne lentement sur elle-même')}</small></div><span class="end">${choice(tr('Rotation du plan'), saver.spin, spins.map(([v, l]) => [v, tr(l)]), v => set({ spin: v as SaverSpin }))}</span></div>
          <div class="rw"><span class="ib">${mpIcon('layers', 16)}</span><div><b>${tr('Changer de calque')}</b><small>${tr('Lumières, climat, ouvrants… à tour de rôle')}</small></div><button class="end" role="switch" aria-checked=${saver.cycleLayers} aria-label=${tr('Changer de calque')} @click=${() => set({ cycleLayers: !saver.cycleLayers })}><span class=${`tgl ${saver.cycleLayers ? '' : 'off'}`}></span></button></div>
          ${saver.cycleLayers ? html`<div class="rw"><span class="ib">${mpIcon('repeat', 16)}</span><div><b>${tr('Calque suivant')}</b><small>${tr('après')}</small></div><span class="end">${choice(tr('Calque suivant'), saver.layerSeconds, SAVER_LAYER_SECONDS.map(n => [n, every(n)]), v => set({ layerSeconds: Number(v) }))}</span></div>` : nothing}
        </div>` : nothing}
        <div class="rlab">${tr('Afficher')}</div>
        <div class="houses wrap">${widgets.map(([value, label]) => html`<button class="pill" aria-pressed=${saver.widgets.includes(value)} @click=${() => set({ widgets: saver.widgets.includes(value) ? saver.widgets.filter(x => x !== value) : [...saver.widgets, value] })}>${tr(label)}</button>`)}</div>
        <div class="sg">
          <div class="rw"><span class="ib">${mpIcon('sun', 16)}</span><div><b>${tr('Démarrer après')}</b><small>${tr('sans toucher l’écran')}</small></div><span class="end"><select aria-label=${tr('Démarrer après')} @change=${(e: Event) => set({ delayMinutes: Number((e.target as HTMLSelectElement).value) })}>${SAVER_DELAYS.map(n => html`<option value=${n} .selected=${n === saver.delayMinutes}>${tr('{n} min', { n })}</option>`)}</select></span></div>
          <div class="rw"><span class="ib">${mpIcon('moon', 16)}</span><div><b>${tr('Assombrir la nuit')}</b><small>${tr('23:00 – 7:00 · luminosité 15 %')}</small></div><button class="end" role="switch" aria-checked=${saver.nightDim} aria-label=${tr('Assombrir la nuit')} @click=${() => set({ nightDim: !saver.nightDim })}><span class=${`tgl ${saver.nightDim ? '' : 'off'}`}></span></button></div>
          <div class="rw"><span class="ib">${mpIcon('motion', 16)}</span><div><b>${tr('Réveil à l’approche')}</b><small>${tr('Un capteur de présence réveille l’écran')}</small></div><span class="end"><select aria-label=${tr('Réveil à l’approche')} @change=${(e: Event) => set({ wakeSensor: (e.target as HTMLSelectElement).value })}><option value="" .selected=${!saver.wakeSensor}>${tr('Aucun')}</option>${sensors.map(s => html`<option value=${s.entity_id} .selected=${saver.wakeSensor === s.entity_id}>${this.name(s.entity_id)}</option>`)}</select></span></div>
        </div>
        <button class="btn primary" @click=${() => this.fallAsleep()}>${mpIcon('play', 16)}${tr('Aperçu')}</button>
      </div>`;
  }
  /** The photos of the slideshow, as backgrounds: imported ones once fetched, then the library; the library alone while none is imported. */
  private saverPhotos(): string[] {
    const which = this.saver.photos, ready = () => this.requestUpdate();
    const mine = which === 'library' ? [] : (this.imported ?? []).flatMap(w => { const url = importedSource(this.hass, w.id, ready); return url ? [`background-image:${cssImage(url)};background-position:center`] : []; });
    const library = which === 'mine' && this.imported?.length ? [] : WALLPAPERS.map(w => `background-image:${cssImage(w.url)};background-position:${w.position} center`);
    return [...mine, ...library];
  }
  /** The photo on screen and the one it covers, each kept in place by its number so its slow drift never jumps. */
  private slideshow(background: string, elapsed: number) {
    const photos = this.saverPhotos(), n = photos.length;
    if (!n) return html`<div class="backdrop kb" style=${background}></div>`;
    const step = cycleStep(elapsed, this.saver.photoSeconds), shown = step > 0 ? [step - 1, step] : [step];
    return repeat(shown, i => i, i => html`<div class=${`pic ${i === step && step > 0 ? `in ${slideTransition(this.saver.transition, step)}` : ''}`}><div class=${`backdrop ${i % 2 ? 'kb2' : 'kb'}`} style=${photos[i % n]!}></div></div>`);
  }
  private saverAmbiance = (e: CustomEvent<{ mode: PlanMode; floorIds: string[]; modes?: PlanMode[] }>) => { if (e.detail.modes?.length && e.detail.modes.join() !== this.saverLayers.join()) { this.saverLayers = e.detail.modes; this.requestUpdate(); } };
  /** The layer the screensaver's plan shows: the one of the page, or each in turn. */
  private saverLayer(elapsed: number): PlanMode | undefined {
    const offered = this.saverLayers.length ? this.saverLayers : this.layers;
    if (!this.saver.cycleLayers || offered.length < 2) return undefined;
    return offered[cycleStep(elapsed, this.saver.layerSeconds) % offered.length];
  }
  private saverTick = () => {
    const elapsed = Date.now() - this.saverSince, saver = this.saver;
    const step = saver.content === 'photos' ? `p${cycleStep(elapsed, saver.photoSeconds)}` : saver.content === 'plan' ? `l${cycleStep(elapsed, saver.layerSeconds)}` : '';
    if (step !== this.saverStep) { this.saverStep = step; this.requestUpdate(); }
  };
  /** The screen at rest: a photo, the plan or a clock, with the few things worth seeing from across the room. */
  /** The living house needs the hologram: without it, the plan as it is drawn elsewhere. */
  private get saverContent(): SaverContent { return this.saver.content === 'house' && !(this.appearance.planStyle === 'hologram' && this.plan) ? 'plan' : this.saver.content; }
  /** The screen was just woken: the house may draw itself, once a day. */
  private woken = false;
  private birth = '';
  private houseDrawn = () => { this.birth = ''; };
  private greet() {
    if (this.preview || !visits.due && !this.woken || !this.onStage || this.saving || this.full || document.visibilityState !== 'visible') return;
    const opened = visits.due; visits.due = this.woken = false;
    if (this.room || this.replay || this.appearance.houseDrawing === false || this.appearance.motion === false) return;
    // Each time Nexus is opened, once a day when the screen wakes; a day still to come, as the browser tests keep, holds it back.
    const today = houseDay();
    let last = ''; try { last = localStorage.getItem(HOUSE_DRAWN_KEY) ?? ''; } catch { last = today; /* Then only when opened. */ }
    if (last > today || !opened && last === today) return;
    try { localStorage.setItem(HOUSE_DRAWN_KEY, today); } catch { /* Not kept. */ }
    this.birth = today;
  }
  private setDrawing(on: boolean) {
    this.setLook({ houseDrawing: on ? undefined : false });
    // Turned on, it is seen at the next return home.
    if (on) { visits.due = true; try { localStorage.removeItem(HOUSE_DRAWN_KEY); } catch { /* Then tomorrow. */ } }
  }
  private setArrival(id: typeof ARRIVALS[number][0]) {
    this.setLook({ houseArrival: id === ARRIVALS[0][0] ? undefined : id });
    // Seen at the next return home.
    if (this.appearance.houseDrawing !== false) visits.due = true;
  }
  /** The page of the house itself rests: its controls fade away and the house starts to turn from where it stands. */
  private resting = false;
  private fallAsleep() {
    this.saving = true; this.saverSince = Date.now();
    if (this.saverContent !== 'house') return;
    this.endForecast(); this.threadOpen = false; this.stageMenu = ''; if (this.replay) this.stopReplay();
  }
  /** Room left around the resting house: beside the hour on a wide screen, under it on one held upright. */
  private dreamRoom() {
    const w = this.clientWidth, h = this.clientHeight, next = h > w ? { top: Math.round(h * .27), right: 10, bottom: Math.round(h * .07), left: 10 } : { top: Math.round(h * .04), right: Math.round(w * .03), bottom: Math.round(h * (w < 600 ? .2 : .05)), left: Math.round(w * (w < 600 ? .03 : .15)) };
    if (JSON.stringify(next) !== JSON.stringify(this.stageKept)) this.stageKept = next;
    return this.stageKept!;
  }
  private dreamer(key: string, weather: HAState | undefined) {
    return this.viewer({ key, focus: '', layer: 'lights', stage: this.dreamRoom(), sun: this.planSun(Date.now(), weather), air: this.appearance.photoWeather !== false ? skyAir(weather) : undefined, dream: SAVER_SPIN[this.saver.spin], ambiance: () => undefined });
  }
  private screensaver(background: string, scenery: unknown, seen?: HAState) {
    const saver = this.saver, now = new Date(), states = this.hass?.states ?? {}, elapsed = Date.now() - this.saverSince;
    const has = (w: SaverWidget) => saver.widgets.includes(w);
    const weather = this.ofDomain('weather', s => available(s))[0], playing = this.media.find(id => mediaPlaying(states[id]));
    const timer = this.ofDomain('timer', s => s.state === 'active')[0], left = timerLeft(timer);
    const alerts = unseen(this.alerts, this.prefs), home = this.persons.filter(p => p.home);
    const content = this.saverContent, minute = Math.floor(now.getTime() / 60_000);
    const dim = saver.nightDim && inQuietHours(now), layer = content === 'plan' ? this.saverLayer(elapsed) : undefined;
    return html`<div class=${`saver ${content}`} ?data-own=${content === 'house' && !this.resting} role="dialog" aria-label=${tr('Écran de veille')} @pointerdown=${this.wake}>
      ${saver.content === 'photos' ? this.slideshow(background, elapsed) : content === 'house' ? this.resting ? nothing : html`${scenery}<div class="plan3d dplan">${this.dreamer('dream', seen)}</div>` : content === 'plan' ? html`<div class="backdrop" style=${`${background};filter:brightness(.4)`}></div><div class="splan">${this.viewer({ key: 'saver', quiet: true, layer, spin: SAVER_SPIN[saver.spin], ambiance: this.saverAmbiance })}${layer ? keyed(layer, html`<div class="slayer">${mpIcon(PLAN_LAYERS[layer].icon, 16)}<span>${layer === 'media' ? tr('Médias') : tr(PLAN_LAYERS[layer].label)}</span></div>`) : nothing}</div>` : nothing}
      <div class="sl" style=${content === 'house' ? `translate:${(9 * Math.sin(minute * .7)).toFixed(1)}px ${(9 * Math.cos(minute * .9)).toFixed(1)}px` : nothing}>
        ${has('clock') || saver.content === 'clock' ? html`${content === 'house' && this.appearance.motion !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches ? html`<mp-nexus-star-clock class="sclock" role="img" aria-label=${this.hourOf(now)} .text=${this.hourOf(now)}></mp-nexus-star-clock>` : html`<div class="sclock">${this.hourOf(now)}</div>`}<div class="sdate">${new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now)}</div>` : nothing}
        ${has('weather') && weather ? html`<div class="sw">${mpIcon(weatherIcon(weather.state), 22)}<div><b>${finite(weather.attributes.temperature) === undefined ? weather.state : `${this.format(finite(weather.attributes.temperature)!)}°`}</b><small>${weatherName(weather.state)}</small></div></div>` : nothing}
        ${has('timer') && timer && left !== undefined ? html`<div class="sw"><span class="ring">${clockTime(left)}</span><div><b>${tr('Minuteur')}</b><small>${this.name(timer.entity_id)}</small></div></div>` : nothing}
        ${has('music') && playing ? html`<div class="sw"><span class="art">${this.mediaImage(states[playing]?.attributes.entity_picture)}</span><div><b>${nowPlaying(states[playing]) ?? ''}</b><small>${this.playerLabel(playing)}</small></div></div>` : nothing}
        ${has('alerts') && alerts.length ? html`<div class="sw warn">${mpIcon('bell', 22)}<div><b>${this.name(alerts[0]!.entity)}</b><small>${tr('{n} alerte|{n} alertes', { n: alerts.length })}</small></div></div>` : nothing}
        ${has('people') && home.length ? html`<div class="sw"><span class="who stack">${home.slice(0, 4).map(p => this.avatar(p, 30, this.persons.indexOf(p)))}</span><div><b>${tr('À la maison')}</b><small>${home.map(p => p.name).join(', ')}</small></div></div>` : nothing}
      </div>
      <div class="shint">${tr('Touchez pour revenir')}</div>
      ${dim ? html`<div class="sdim"></div>` : nothing}
    </div>`;
  }
  private hourOf(at: Date) { return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(at); }
  private wake = () => { if (this.saverContent !== 'house') this.woken = true; this.saving = false; this.lastActivity = Date.now(); };
  private activity = () => { this.lastActivity = Date.now(); };
  private checkIdle() {
    const saver = this.saver;
    if (saver.enabled && !this.saving && Date.now() - this.lastActivity > saver.delayMinutes * 60_000) this.fallAsleep();
    const sensor = saver.wakeSensor ? this.state(saver.wakeSensor) : undefined;
    if (this.saving && sensor?.state === 'on' && Date.parse(sensor.last_changed ?? '') > this.saverSince) this.wake();
  }

  // ——— Plus, info and the other devices ———
  // ——— Users: guests invited by a link or a QR code ———
  private when(seconds: number) { return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(seconds * 1000); }
  private loadGuests(force = false) {
    const hass = this.hass;
    if (!hass || (this.guestsAsked && !force)) return;
    this.guestsAsked = true;
    listGuests(hass).then(list => { this.guests = list; }).catch(() => { this.guests = 'error'; });
    if (!force) void networkCheck(hass).then(result => { this.network = result; });
  }
  private async guestAction(work: () => Promise<unknown>, failure: string) {
    this.guestNote = undefined;
    try { await work(); } catch { this.guestNote = { ok: false, text: failure }; }
    this.loadGuests(true);
  }
  private async showInvitation(guest: Guest | { id: string; name: string }, mode: Invitation['mode']) {
    const hass = this.hass;
    if (!hass) return;
    await this.guestAction(async () => {
      const invitation = await invite(hass, guest.id, mode);
      this.invitation = { guest: guest.name, invitation, qr: mode === 'qr' ? await qrCode(invitation.url) : undefined };
      this.overlay = 'invite';
    }, tr('L’invitation n’a pas pu être créée.'));
  }
  private async showPassword(guest: Guest) {
    const hass = this.hass;
    if (!hass) return;
    await this.guestAction(async () => {
      const password = await guestPassword(hass, guest.id);
      this.invitation = { guest: guest.name, password, qr: await qrCode(location.origin) };
      this.overlay = 'invite';
    }, tr('Le mot de passe n’a pas pu être créé.'));
  }
  private usersPanel() {
    const hass = this.hass, list = this.guests, now = Date.now() / 1000;
    const live = Array.isArray(list) ? list.filter(g => guestStatus(g, now) !== 'ended').length : 0;
    const describe = (g: Guest) => [g.profile === 'read' ? tr('Lecture seule') : tr('Peut commander'), g.kind === 'temporary' && g.until ? tr('jusqu’au {when}', { when: this.when(g.until) }) : tr('Permanent'), g.local_only ? tr('Wi-Fi de la maison') : ''].filter(Boolean).join(' · ');
    const status = (g: Guest) => { const st = guestStatus(g, now); return st === 'ended' ? tr('Accès terminé') : st === 'invited' ? tr('Invitation en attente jusqu’à {time}', { time: new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(g.invite!.expires * 1000) }) : st === 'active' ? tr('Connecté sur {n} appareil|Connecté sur {n} appareils', { n: g.sessions }) : tr('Pas encore connecté'); };
    const pill = (icon: MPIconName, label: string, act: () => void, danger = false) => html`<button class=${`pill ${danger ? 'danger' : ''}`} @click=${act}>${mpIcon(icon, 13)}${label}</button>`;
    const row = (g: Guest) => {
      const ended = guestStatus(g, now) === 'ended';
      return html`<div class=${`guest ${ended ? 'ended' : ''}`}><div class="rw"><span class="av" style="width:36px;height:36px;font-size:15px;background:linear-gradient(135deg,#65b5ff,#327ccd)">${g.name.trim().charAt(0).toLocaleUpperCase(locale())}</span><div><b>${g.name}</b><small>${describe(g)}</small><small class=${`st ${guestStatus(g, now)}`}>${status(g)}</small></div></div>
        <div class="houses wrap">${ended ? pill('close', tr('Supprimer'), () => { if (hass) void this.guestAction(() => removeGuest(hass, g.id), tr('Home Assistant a refusé.')); }, true)
          : html`${pill('qr', tr('QR code'), () => void this.showInvitation(g, 'qr'))}${pill('link', tr('Lien'), () => void this.showInvitation(g, 'link'))}${pill('key', tr('Mot de passe'), () => void this.showPassword(g))}${pill('stop', tr('Arrêter l’accès'), () => { if (hass) void this.guestAction(() => endGuest(hass, g.id), tr('Home Assistant a refusé.')); }, true)}`}</div></div>`;
    };
    return html`${this.head(tr('Utilisateurs'), Array.isArray(list) ? tr('{n} invité actif|{n} invités actifs', { n: live }) : tr('Invités par lien ou QR code'), html`<button class="btn primary sm" @click=${() => { this.guestDraft = newGuest(); this.guestNote = undefined; this.sub = { type: 'guest', id: '' }; }}>${mpIcon('plus', 15)}${tr('Inviter')}</button>`, this.back)}
      <div class="body">
        ${this.network === 'proxy' ? html`<p class="note">${tr('Home Assistant vous voit comme connecté depuis la maison alors que vous passez par une adresse publique : « Wi-Fi de la maison seulement » ne protège pas ici. Réglez use_x_forwarded_for et trusted_proxies dans Home Assistant.')}</p>` : nothing}
        ${this.guestNote ? html`<p class=${`note ${this.guestNote.ok ? 'ok' : ''}`}>${this.guestNote.text}</p>` : nothing}
        ${list === undefined ? html`<p class="empty">${tr('Chargement…')}</p>` : list === 'error' ? html`<p class="empty">${tr('Les invités ne répondent pas. Mettez MP Nexus à jour dans HACS puis redémarrez Home Assistant.')}</p>`
          : list.length ? html`<div class="sg guests">${list.map(row)}</div>` : html`<p class="empty">${tr('Aucun invité pour le moment. Invitez une personne : elle scanne le QR code et arrive sur MP Nexus, sans mot de passe.')}</p>`}
        <p class="note info">${tr('Chaque invité est un utilisateur Home Assistant, jamais administrateur. Une invitation ne sert qu’une fois : 15 minutes pour un QR code, 24 heures pour un lien. « Arrêter l’accès » le déconnecte partout.')}</p>
      </div>`;
  }
  private guestPanel() {
    const hass = this.hass, draft = this.guestDraft, set = (change: Partial<GuestDraft>) => { this.guestDraft = { ...draft, ...change }; };
    const chip = (on: boolean, icon: MPIconName, label: string, pick: () => void) => html`<button class="pill" aria-pressed=${on} @click=${pick}>${mpIcon(icon, 13)}${label}</button>`;
    const ready = !!draft.name.trim() && (draft.kind === 'permanent' || (draft.until ?? 0) > Date.now() / 1000);
    const create = () => { if (!hass || !ready) return; void this.guestAction(async () => { const guest = await createGuest(hass, { ...draft, name: draft.name.trim() }); this.sub = { type: 'users', id: '' }; await this.showInvitation(guest, 'qr'); }, tr('Home Assistant a refusé la création de l’invité.')); };
    return html`${this.head(tr('Inviter quelqu’un'), tr('Jamais administrateur'), nothing, () => { this.sub = { type: 'users', id: '' }; })}
      <div class="body">
        <label class="inp wide">${mpIcon('user', 16)}<input .value=${draft.name} maxlength="40" placeholder=${tr('Prénom ou nom')} aria-label=${tr('Prénom ou nom')} @input=${(e: Event) => set({ name: (e.target as HTMLInputElement).value })}></label>
        <div class="rlab">${tr('Durée')}</div>
        <div class="houses wrap">
          ${chip(draft.kind === 'temporary', 'moon', tr('Temporaire'), () => set({ kind: 'temporary', until: draft.until ?? defaultUntil(), profile: 'read', local_only: true }))}
          ${chip(draft.kind === 'permanent', 'home', tr('Permanent'), () => set({ kind: 'permanent' }))}
        </div>
        ${draft.kind === 'temporary' ? html`<label class="vol">${mpIcon('sun', 16)}<input type="datetime-local" .value=${localInput(draft.until ?? defaultUntil())} aria-label=${tr('Fin de l’accès')} @change=${(e: Event) => { const at = Date.parse((e.target as HTMLInputElement).value); if (Number.isFinite(at)) set({ until: at / 1000 }); }}><span></span></label>` : nothing}
        <div class="rlab">${tr('Ce que la personne peut faire')}</div>
        <div class="houses wrap">
          ${chip(draft.profile === 'read', 'scan', tr('Lecture seule'), () => set({ profile: 'read' }))}
          ${chip(draft.profile === 'user', 'power', tr('Peut commander'), () => set({ profile: 'user' }))}
        </div>
        ${draft.profile === 'user' ? html`<p class="note">${tr('Home Assistant n’a pas de droits par appareil : cette personne pourra tout commander, y compris ouvrir la serrure et couper l’alarme, même ce que MP Nexus masque.')}</p>` : html`<p class="note info">${tr('Voit l’état de la maison, ne peut rien commander.')}</p>`}
        <div class="sg"><div class="rw"><span class="ib">${mpIcon('home', 16)}</span><div><b>${tr('Wi-Fi de la maison seulement')}</b><small>${tr('Refuse toute connexion depuis l’extérieur')}</small></div>
          <button class="end" role="switch" aria-checked=${draft.local_only} aria-label=${tr('Wi-Fi de la maison seulement')} @click=${() => set({ local_only: !draft.local_only })}><span class=${`tgl ${draft.local_only ? '' : 'off'}`}></span></button></div></div>
        ${this.network === 'proxy' && draft.local_only ? html`<p class="note">${tr('Attention : derrière votre proxy, Home Assistant voit toutes les connexions comme locales.')}</p>` : nothing}
        ${this.guestNote ? html`<p class=${`note ${this.guestNote.ok ? 'ok' : ''}`}>${this.guestNote.text}</p>` : nothing}
        <button class="btn primary" ?disabled=${!ready} @click=${create}>${mpIcon('qr', 16)}${tr('Créer et inviter')}</button>
      </div>`;
  }
  private invitePanel() {
    const shown = this.invitation;
    if (!shown) return nothing;
    const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); this.invitation = { ...shown, copied: true }; } catch { /* The text stays selectable. */ } };
    const close = html`<button class="ib" aria-label=${tr('Fermer')} @click=${this.closeOverlay}>${mpIcon('close', 16)}</button>`;
    if (shown.password) return html`${this.head(shown.guest, tr('Identifiants, affichés une seule fois'), close)}
      <div class="body invite">
        ${shown.qr ? html`<img class="qr" src=${shown.qr} alt=${tr('QR code de l’adresse de Home Assistant')}>` : nothing}
        <div class="sg"><div class="rw"><span class="ib">${mpIcon('user', 16)}</span><div><small>${tr('Nom d’utilisateur')}</small><b class="mono">${shown.password.username}</b></div></div>
          <div class="rw"><span class="ib">${mpIcon('key', 16)}</span><div><small>${tr('Mot de passe')}</small><b class="mono">${shown.password.password}</b></div><button class="end pill" @click=${() => void copy(shown.password!.password)}>${mpIcon('copy', 13)}${shown.copied ? tr('Copié') : tr('Copier')}</button></div></div>
        <p class="note info">${tr('Le QR code ouvre Home Assistant ; la personne s’y connecte avec ces identifiants. Un nouveau mot de passe remplace celui-ci.')}</p>
      </div>`;
    const invitation = shown.invitation!, time = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(invitation.expires * 1000);
    const share = typeof navigator.share === 'function' ? html`<button class="btn" @click=${() => { void navigator.share({ title: 'MP Nexus', url: invitation.url }).catch(() => undefined); }}>${mpIcon('link', 16)}${tr('Partager')}</button>` : nothing;
    return html`${this.head(shown.guest, tr('Valable une fois, jusqu’à {time}', { time }), close)}
      <div class="body invite">
        ${shown.qr ? html`<img class="qr" src=${shown.qr} alt=${tr('QR code d’invitation')}><p class="muted center">${tr('À scanner avec l’appareil photo du téléphone de l’invité.')}</p>` : nothing}
        <label class="inp wide">${mpIcon('link', 16)}<input readonly .value=${invitation.url} aria-label=${tr('Lien d’invitation')} @focus=${(e: Event) => (e.target as HTMLInputElement).select()}></label>
        <div class="acts"><button class="btn primary" @click=${() => void copy(invitation.url)}>${mpIcon('copy', 16)}${shown.copied ? tr('Copié') : tr('Copier le lien')}</button>${share}</div>
        <p class="note info">${tr('Après usage, ce lien ne sert plus : une photo du QR code prise ensuite n’ouvre rien. Envoyez le lien seulement à cette personne.')}</p>
      </div>`;
  }
  private plusMain() {
    const admin = !!this.hass?.user?.is_admin, states = this.hass?.states ?? {};
    const link = (href: string, icon: MPIconName, title: string, sub: string) => html`<a class="rw" href=${href}><span class="ib">${mpIcon(icon, 16)}</span><div><b>${title}</b><small>${sub}</small></div><span class="end">${mpIcon('arrow', 16)}</span></a>`;
    const open = (type: SubPanel['type'], icon: MPIconName, title: string, sub: string) => html`<button class="rw" aria-pressed=${this.sub?.type === type} @click=${() => { this.sub = { type, id: '' }; }}><span class="ib">${mpIcon(icon, 16)}</span><div><b>${title}</b><small>${sub}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`;
    const automations = this.ofDomain('automation', s => s.state === 'on').length, { power } = energySummary(states);
    const saver = this.saver;
    return html`<section class="main panel card glass">
      ${this.head(tr('Plus'), tr('Toute la maison'))}
      <div class="body">
        ${this.access?.guest ? html`<div class="live glass"><span class="ib" style="color:#9fd0ff">${mpIcon('user', 18)}</span><div><b>${tr('Accès invité')}</b><small>${[this.access.profile === 'read' ? tr('Lecture seule') : tr('Peut commander'), this.access.until ? tr('jusqu’au {when}', { when: this.when(this.access.until) }) : ''].filter(Boolean).join(' · ')}</small></div></div>` : nothing}
        ${(() => { const bar = this.bar, hidden = (['lights', 'rooms', 'media'] as const).filter(page => this.barOffered.has(page) && !bar.includes(page)); return hidden.length ? html`<div class="sg">${hidden.map(page => link(this.route(page), TABS[page].icon, tr(TABS[page].label), tr('Page')))}</div>` : nothing; })()}
        <div class="sg">
          ${open('routines', 'sparkle', tr('Routines « Si… alors… »'), tr('{n} active|{n} actives', { n: automations }))}
          ${open('energy', 'gauge', tr('Énergie'), power[0] ? tr('En ce moment · {value}', { value: power[0].watts >= 1000 ? `${this.format(power[0].watts / 1000, 2)} kW` : `${this.format(power[0].watts, 0)} W` }) : tr('Puissance et consommation'))}
          ${open('outdoor', 'leaf', tr('Extérieur & arrosage'), tr('Météo, soleil et arrosage'))}
          ${open('access', 'shield', tr('Sécurité'), accessText(this.entrances))}
          ${open('history', 'scan', tr('Historique'), tr('Dernières 24 heures'))}
        </div>
        ${this.housePanels()}
        <div class="sg"><button class="rw" @click=${() => { this.scenesOpen = true; }}><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Scènes')}</b><small>${tr('Créer, modifier et personnaliser vos ambiances')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button></div>
        ${this.screenPrefs()}
        <div class="sg">
          ${open('appearance', 'palette', tr('Apparence'), this.lookSummary())}
          ${open('bar', 'grid', tr('Barre de navigation'), this.bar.map(item => tr(TABS[item].label)).join(' · '))}
          ${open('shortcuts', 'star', tr('Raccourcis'), tr('{n} sur {total}', { n: this.daily.shortcuts.length, total: SHORTCUT_MAX }))}
          ${open('customize', 'tune', tr('Personnaliser'), this.customizeSummary())}
          ${nexusAgent(this.hass) ? html`<button class="rw" aria-pressed=${this.sub?.type === 'educate'} @click=${() => { this.sub = { type: 'educate', id: '' }; void this.refreshFacts(); }}><span class="ib">${mpIcon('sparkle', 16)}</span><div><b>${tr('Éduquer Nexus')}</b><small>${this.facts ? tr('{n} fait appris|{n} faits appris', { n: this.facts.facts.length }) : tr('Leçons guidées pour mieux connaître la maison')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>` : nothing}
          ${open('saver', 'moon', tr('Écran de veille'), saver.enabled ? tr('{content} · après {n} min', { content: tr(({ photos: 'Photos', house: 'Maison vivante', plan: 'Plan 3D', clock: 'Horloge' } as const)[this.saverContent]), n: saver.delayMinutes }) : tr('Désactivé sur cet écran'))}
          ${admin ? open('users', 'user', tr('Utilisateurs'), tr('Invités par lien ou QR code')) : nothing}
          ${admin ? open('backup', 'layers', tr('Sauvegarde & partage'), this.lastExport ? tr('Dernière exportation : {when}', { when: new Intl.DateTimeFormat(locale(), { dateStyle: 'short' }).format(this.lastExport) }) : tr('Exporter, restaurer, partager')) : nothing}
        </div>
        <div class="sg">
          ${this.inventory ? link(this.route('inventory'), 'scan', this.inventory.title, tr('{n} équipement|{n} équipements', { n: this.inventory.count })) : nothing}
          ${this.appearance.showSettingsShortcut === false ? nothing : link(this.route('info'), 'info', tr('Info'), tr('Versions et installation'))}
          ${this.languageMenu('row')}
          ${admin ? link('/mp-glass-settings', 'tune', 'MP Nexus Studio', tr('Apparence, plan 3D et équipements')) : nothing}
          ${admin ? link('/mp-glass-settings', 'sparkle', tr('Interface MP Nexus v2 (aperçu)'), tr('Revenir à la v1 depuis le Studio')) : nothing}
          ${admin ? this.kioskRow() : nothing}
        </div>
      </div>
    </section>`;
  }
  /** Administrators only: the Home Assistant interface in this tab, or back to the kiosk. */
  private kioskRow() {
    const left = kioskLeft();
    return html`<button class="rw" @click=${() => { leaveKiosk(!left); this.requestUpdate(); }}><span class="ib">${mpIcon(left ? 'expand' : 'grid', 16)}</span><div><b>${left ? tr('Revenir au mode kiosque') : tr('Interface Home Assistant')}</b><small>${left ? tr('Plein écran, sans barre ni menu') : tr('Barre et menu de Home Assistant sur cet écran')}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`;
  }
  /** The climate and the covers of the whole house, each a touch away. */
  private housePanels() {
    const states = this.hass?.states ?? {}, climates = this.climateIds(true), covers = this.houseCovers();
    if (!climates.length && !covers.length) return nothing;
    const running = tally(climates, states, s => available(s) ? s!.state !== 'off' : undefined);
    const row = (open: () => void, icon: MPIconName, title: string, text: string) => html`<button class="rw" @click=${open}><span class="ib">${mpIcon(icon, 16)}</span><div><b>${title}</b><small>${text}</small></div><span class="end">${mpIcon('arrow', 16)}</span></button>`;
    return html`<div class="sg">
      ${climates.length ? row(() => this.openClimate(), 'thermo', tr('Climat'), countText(running, 'climate')) : nothing}
      ${covers.length ? row(() => { this.sub = { type: 'covers', id: '' }; }, 'shutter', tr('Ouvrants'), countText(tally(covers, states), 'covers')) : nothing}
    </div>`;
  }
  private infoMain() {
    const info = this.info, unknown = tr('Indisponible');
    const row = (label: string, value: string | number) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return html`<section class="main panel card glass">
      ${this.head(tr('Info'), tr('Plus'), nothing, 'plus')}
      <div class="body">
        ${info?.version && info.version !== __MP_GLASS_VERSION__ ? html`<div class="note" role="alert">${tr('MP Nexus {installed} est installé, mais cette page affiche encore la version {shown}. Rechargez-la pour utiliser la nouvelle interface.', { installed: info.version, shown: __MP_GLASS_VERSION__ })}<button class="btn" @click=${() => location.reload()}>${tr('Recharger la page')}</button></div>` : nothing}
        <div class="rlab">${tr('Versions')}</div>
        <dl class="sg">${row(tr('Version de l’intégration MP Nexus'), info?.version ?? unknown)}${row(tr('Version du bundle chargé'), __MP_GLASS_VERSION__)}${row('Home Assistant', this.hass?.config?.version ?? unknown)}</dl>
        <div class="rlab">${tr('Votre installation')}</div>
        <dl class="sg">${row(tr('Maison'), this.projectName || tr('Maison'))}${row(tr('Pièces'), info?.areaCount ?? this.areas.length)}${row(tr('Équipements du dashboard'), info?.deviceCount ?? unknown)}${row(tr('Lumières'), info?.lightCount ?? unknown)}${row(tr('Langue de l’interface'), LANGUAGE_NAMES[language()])}</dl>
      </div>
    </section>`;
  }
  private inventoryMain() {
    return html`<section class="main panel card glass">
      ${this.head(this.inventory?.title ?? this.viewTitle, tr('Plus'), nothing, 'plus')}
      <div class="body">${this.cards.length ? html`<div class="cards">${this.cards.map(card => html`<div>${card}</div>`)}</div>` : html`<p class="empty">${tr('Aucun équipement à afficher pour le moment.')}</p>`}</div>
    </section>`;
  }

  // ——— The plan on the whole screen ———
  private stopReplay() { this.replayRequest++; this.replay = undefined; this.requestUpdate(); }
  private async startReplay() {
    const hass = this.hass, plan = this.plan;
    if (!hass || !plan) return;
    const rooms = plan.floors.flatMap(f => f.rooms), placed = [...new Set(rooms.flatMap(room => [...roomEntityIds(room), ...roomContacts(room, hass.states)]))].filter(id => !!hass.states[id]);
    // Beside the devices of the plan: who was home, the scenes run, the sun and the weather, so that the whole moment comes back.
    const around = ['person', 'scene'].flatMap(domain => this.ofDomain(domain, s => available(s) || s.state === 'unknown').slice(0, 20).map(s => s.entity_id));
    const weather = this.weatherNow?.entity_id, ids = [...new Set([...placed, ...around, ...(hass.states['sun.sun'] ? ['sun.sun'] : []), ...(weather ? [weather] : [])])];
    if (!placed.length || placed.length > 250) { this.replay = placed.length ? 'too-many' : 'error'; this.requestUpdate(); return; }
    const request = ++this.replayRequest, until = Date.now(), from = until - 86_400_000;
    this.replay = 'loading'; this.requestUpdate();
    try {
      const answer = await hass.callWS<unknown>({ type: 'history/history_during_period', start_time: new Date(from).toISOString(), end_time: new Date(until).toISOString(), entity_ids: ids, include_start_time_state: true, minimal_response: false, no_attributes: false, significant_changes_only: false });
      if (request !== this.replayRequest) return;
      const rows = replayRows(answer, ids);
      this.replay = { from, until, at: until, rows, day: readDay(rows, rooms, hass.states, from, until, hass.config?.unit_system?.temperature) };
    } catch { if (request === this.replayRequest) this.replay = 'error'; }
    this.requestUpdate();
  }
  private get weatherNow() { return this.ofDomain('weather', s => available(s))[0]; }
  /** The weather over the photo of the hologram, at the hour shown. */
  private sky(weather: HAState | undefined, dusk = 0, lit = false) {
    const a = this.appearance, shown = a.planStyle === 'hologram' && a.photoWeather !== false;
    return shown || dusk ? html`<mp-nexus-sky .weather=${shown ? weather : undefined} .dusk=${dusk} .lit=${lit} .still=${a.motion === false}></mp-nexus-sky>` : nothing;
  }
  /** Home Assistant dates a scene each time it runs, from wherever it was asked: the hologram shows it then, and only then. */
  private watchScenes(before?: Hass) {
    // Everything put out is no scene: the lamps themselves tell it is done.
    if (this.reply?.id === LIGHTS_OUT && !this.reply.confirmed && this.reply.ids.every(id => this.hass?.states[id]?.state !== 'on')) this.sceneAnswered(LIGHTS_OUT, 'power');
    if (this.reply?.id === COMPASS && !this.reply.confirmed && this.reply.ids.some(id => this.hass?.states[id] !== this.reply!.before[id])) { this.reply = { ...this.reply, confirmed: true }; this.closeReply(); }
    const now = this.hass?.states;
    if (!now || !before || this.appearance.planStyle !== 'hologram' || typeof this.replay === 'object') return;
    for (const id in now) {
      if (!id.startsWith('scene.') || now[id] === before.states[id]) continue;
      const state = now[id]!, old = before.states[id]?.state;
      if (!old || old === 'unavailable' || old === state.state || Number.isNaN(Date.parse(state.state))) continue;
      const targets = Array.isArray(state.attributes.entity_id) ? state.attributes.entity_id.map(String) : [], icon = sceneIcon(state);
      const color = icon === 'moon' || icon === 'bed' ? '#7f9dff' : icon === 'tv' || icon === 'music' ? '#b98cff' : '#ffc27a';
      if (this.onStage) this.sceneAnswered(id, icon);
      this.renderRoot.querySelector<MPSpatialViewer>(this.full ? '.full mp-spatial-viewer' : '.plan3d mp-spatial-viewer')?.playScene(targets, color);
      return;
    }
  }
  /** The scenes under the hologram on the whole screen: the house is in sight as they run. */
  private planScenes() {
    if (this.appearance.planStyle !== 'hologram' || this.appearance.showScenes === false || this.room) return nothing;
    const all = this.ofDomain('scene', s => s.state !== 'unavailable'), sources = new Set(all.map(s => s.attributes.mp_nexus_source).filter(Boolean)), scenes = all.filter(s => !sources.has(s.entity_id));
    return scenes.length ? html`<div class="fscenes" role="group" aria-label=${tr('Scènes')}>${scenes.map(s => html`<button class="pill" @click=${() => this.call('scene', 'turn_on', { entity_id: s.entity_id })}>${mpIcon(sceneIcon(s), 14)}${String(s.attributes.friendly_name ?? s.entity_id)}</button>`)}</div>` : nothing;
  }
  // ——— The home page of the hologram: the house alone on the photo ———
  private stageMenu: '' | 'menu' | 'scenes' = '';
  private nowOpen = false;
  /** The room whose whole list of equipment is open over its view. */
  private roomAll = '';
  /** Where the summary of the page ends: what stands under it follows its real height, whatever it says. */
  private headRoom = 0;
  private headSeen?: Element;
  private headWatch = new ResizeObserver(() => this.measureHead());
  private measureHead() {
    const head = this.headSeen; if (!head?.isConnected || this.room) return;
    const end = Math.round(head.getBoundingClientRect().bottom - this.getBoundingClientRect().top);
    if (Math.abs(end - this.headRoom) > 3) { this.headRoom = end; this.style.setProperty('--head', `${end}px`); this.requestUpdate(); }
  }
  private roomHeight = 0;
  private stageKept?: PlanStage;
  private get onStage() { return this.kind === 'home' && this.appearance.planStyle === 'hologram' && !!this.plan; }
  /** The photo is lit again for the hour: told by the layer that does it, once it is ready. */
  private relit = false;
  /** The sun over the home at a moment, from where Home Assistant says the home is. */
  private sunNow(at: number): Sun | undefined {
    const { latitude, longitude } = this.hass?.config ?? {}, live = this.hass?.states['sun.sun'];
    if (latitude !== undefined && longitude !== undefined) return sunOver(at, latitude, longitude);
    const elevation = finite(live?.attributes.elevation), azimuth = finite(live?.attributes.azimuth);
    return Math.abs(Date.now() - at) < 600_000 && elevation !== undefined && azimuth !== undefined ? { elevation, azimuth } : undefined;
  }
  private planSunKey = ''; private planSunKept?: PlanSun;
  /** The same object while the sun has not visibly moved, so the plan is not drawn again for nothing. */
  private planSun(at: number, weather?: HAState): PlanSun | undefined {
    const now = this.sunNow(at), { latitude, longitude } = this.hass?.config ?? {};
    if (!now || latitude === undefined || longitude === undefined) return undefined;
    const clear = this.appearance.photoWeather === false ? 1 : 1 - Math.min(1, skyAir(weather).cover * 1.08), north = this.appearance.planNorth;
    const key = [now.elevation.toFixed(1), now.azimuth.toFixed(1), clear.toFixed(2), north].join('|');
    if (key !== this.planSunKey) { this.planSunKey = key; this.planSunKept = { now, clear, north, letters: tr('NESO') }; }
    return this.planSunKept;
  }
  /** The hour whose light is shown among the forecasts; the house itself stays as it is now. */
  private sunAsked?: number;
  // ——— The days to come: the light and the weather of an hour of the forecast. Nothing is asked of the house ———
  private fore?: Hour[]; private foreFrame = 0; private foreAsked = false;
  /** The weather entity that tells its hours: the one shown on the page, or another when it cannot. */
  private get forecaster() { const now = this.weatherNow, can = (s?: HAState) => !!s && (Number(s.attributes.supported_features) & 2) > 0; return can(now) ? now : this.ofDomain('weather', s => available(s)).find(can); }
  private get foreWeather(): HAState | undefined {
    const from = this.forecaster, h = this.fore && this.sunAsked !== undefined ? hourAt(this.fore, this.sunAsked) : undefined;
    return h && from ? { ...from, state: h.state, attributes: { ...from.attributes, temperature: h.temperature, wind_speed: h.wind } } : undefined;
  }
  private openForecast = async () => {
    const id = this.forecaster?.entity_id; if (this.fore || this.foreAsked || !id || !this.hass || !this.online) return;
    this.foreAsked = true; let hours: Hour[] = [];
    try {
      const answer = await this.hass.callWS<{ response?: Record<string, { forecast?: unknown } | undefined> }>({ type: 'call_service', domain: 'weather', service: 'get_forecasts', service_data: { type: 'hourly' }, target: { entity_id: id }, return_response: true });
      hours = readHours(answer?.response?.[id]?.forecast);
    } catch { /* Told below. */ }
    this.foreAsked = false; if (!this.isConnected || !this.onStage || this.saving || this.replay) return;
    if (!hours.length) { this.noteDial(tr('Prévisions indisponibles pour le moment.')); return; }
    cancelAnimationFrame(this.foreFrame); this.foreFrame = 0; this.stageMenu = ''; this.scenic = false; this.poured = undefined; this.reply = undefined; this.room = ''; this.sub = undefined; this.nowOpen = this.threadOpen = false; this.endDial();
    this.fore = hours; this.sunAsked = Math.max(hours[0]!.at, Date.now()); this.requestUpdate();
  };
  private askHour = (e: CustomEvent<number>) => { if (!this.fore) return; this.sunAsked = e.detail; this.requestUpdate(); };
  private endForecast() { cancelAnimationFrame(this.foreFrame); this.foreFrame = 0; this.fore = undefined; this.sunAsked = undefined; }
  /** Back to now: the sun goes back along its way. */
  private closeForecast = () => {
    if (!this.fore) return;
    const asked = this.sunAsked ?? Date.now(), from = new Date().setHours(0, 0, 0, 0) + (asked - new Date(asked).setHours(0, 0, 0, 0)), t0 = performance.now(); this.fore = undefined;
    const still = this.appearance.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now: number) => { const k = still || !this.isConnected ? 1 : Math.min(1, (now - t0) / 900), ease = 1 - (1 - k) ** 3; this.sunAsked = k < 1 ? from + (Date.now() - from) * ease : undefined; this.foreFrame = k < 1 ? requestAnimationFrame(step) : 0; this.requestUpdate(); };
    step(t0);
  };
  /** What a forecast says of its hour, in a few words. */
  private foreWords(h: Hour) {
    const { precipitation_unit: wet = 'mm', wind_speed_unit: speed = 'km/h' } = this.forecaster?.attributes ?? {}, strong = { 'km/h': 25, mph: 16, 'm/s': 7, kn: 14, 'ft/s': 23 }[String(speed)] ?? 25, least = wet === 'in' ? .01 : .1;
    return [weatherName(h.state), deg(h.temperature), h.rain >= least && h.chance >= 20 ? `${this.format(h.rain, 2)} ${String(wet)}` : '', h.wind >= strong ? tr('vent {v}', { v: `${Math.round(h.wind)} ${String(speed)}` }) : ''].filter(Boolean).join(', ');
  }
  // ——— The way of the sun and of the moon, on the page itself ———
  /** The east stands on the right of the page: the house was turned round. */
  private eastRight = false;
  private skyKept?: { arch: Arch; body?: Body };
  private skyAt(at: number, keep: PlanStage) {
    const { latitude, longitude } = this.hass?.config ?? {}; if (latitude === undefined || longitude === undefined || !this.clientWidth) return this.skyKept = undefined;
    // The higher the sun climbs that day, the taller its arch.
    const body = skyBody(at, latitude, longitude), noon = body ? sunOver((body.way.rise + body.way.set) / 2, latitude, longitude).elevation : 0, high = body?.kind === 'moon' ? .5 : Math.min(1, Math.max(0, (noon - 66.5 + Math.abs(latitude)) / 47));
    return this.skyKept = { arch: arch(this.clientWidth, this.clientHeight, keep, this.layout === 'phone' && this.clientHeight > 480 || this.layout === 'portrait' ? keep.top - 14 : this.headRoom, high, this.eastRight), body };
  }
  /** Where the sun stands on the page, from 0 to 1, for the photo to be lit from there. */
  private get photoSpot() { const sky = this.onStage ? this.skyKept : undefined; if (sky?.body?.kind !== 'sun') return undefined; const p = onArch(sky.arch, sky.body.t); return { x: Math.round(p.x / this.clientWidth * 200) / 200, y: Math.round(p.y / this.clientHeight * 200) / 200 }; }
  /** The house was turned: the sun rises on the side where its east now is. Without a north, on the left. */
  private turned = () => {
    const north = this.appearance.planNorth, angle = this.stagePlan?.turnedBy; if (angle === undefined) return;
    const side = north === undefined ? -1 : Math.sin((north + 90) * Math.PI / 180 + angle), right = this.eastRight ? side > -.12 : side > .12; if (right !== this.eastRight) { this.eastRight = right; this.requestUpdate(); }
  };
  /** Among the forecasts only, the sun is taken along its way to see another hour of that day. */
  private sunHold = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement, sky = this.skyKept; if (!this.fore || !sky?.body) return;
    if (e.type === 'pointerdown') { if (!e.button) el.setPointerCapture(e.pointerId); return; } if (!el.hasPointerCapture(e.pointerId)) return;
    const box = this.getBoundingClientRect(), t = alongArch(sky.arch, e.clientX - box.left, e.clientY - box.top), { rise, set } = sky.body.way; this.sunAsked = Math.min(this.fore.at(-1)!.at, Math.max(this.fore[0]!.at, Date.now() - 3_600_000, rise + t * (set - rise))); this.requestUpdate();
  };
  private get stagePlan() { return this.renderRoot.querySelector<MPSpatialViewer>('.stage-plan mp-spatial-viewer'); }
  // ——— The sentence of the house: what it says is touched, and shows itself ———
  /** What of the sentence was touched last. */
  private said: '' | 'lit' | 'warm' | 'cool' = '';
  private get holdRooms(): HoldRoom[] { return this.placed.map(({ floor, room }) => ({ key: `${floor.id}/${room.id}`, room })); }
  private works(id: string, part: 'lit' | 'warm' | 'cool') { const s = this.hass?.states[id]; return part === 'lit' ? s?.state === 'on' : s?.attributes.hvac_action === (part === 'warm' ? 'heating' : 'cooling'); }
  private saidRooms(part: 'lit' | 'warm' | 'cool') { const kind = part === 'lit' ? 'light' : 'heat'; return this.holdRooms.filter(({ room }) => devicesOf(kind, [room], this.hass?.states ?? {}).some(id => this.works(id, part))); }
  /** The menu of the sphere, opened on a kind with these rooms chosen. */
  private async openOn(kind: ReachKind, keys: string[]) {
    this.reply = undefined; this.threadOpen = false; this.nowOpen = false; if (this.stageMenu !== 'scenes') this.openStage('scenes');
    await this.updateComplete; await this.compass?.openOn(kind, keys); this.requestUpdate();
  }
  // ——— The words of the bar: the house shows it, the sphere sets it ———
  /** The menu came from a word of the bar, which stays in sight under it. */
  private barred = false;
  private setsFrom(mode: PlanMode, rooms: SpatialRoom[]) { const kind = BAR_KINDS[mode]; return kind && !(kind === 'sound' && this.mediaReadOnlyGuest) && devicesOf(kind, rooms, this.hass?.states ?? {}).length ? kind : undefined; }
  private barWord(mode: PlanMode) {
    const { floors, floor } = this.standing, kind = this.replay || this.fore ? undefined : this.setsFrom(mode, floors.filter(f => !floor || f.id === floor).flatMap(f => f.rooms)), again = this.barred && this.stageMenu === 'scenes' && this.looked?.kind === kind;
    this.chooseLayer(mode); this.stageMenu = ''; this.scenic = false; this.poured = undefined; this.peeked = ''; this.barred = false;
    if (kind && !again) { void this.openOn(kind, []); this.barred = true; }
    this.requestUpdate();
  }
  private touchSaid(part: 'lit' | 'warm' | 'cool') {
    if (this.saying(part)) { this.openStage('scenes'); this.said = ''; return; }
    this.said = part; const plan = this.stagePlan, wide = !!plan?.level && (this.plan?.floors.length ?? 0) > 1, open = () => void this.openOn(part === 'lit' ? 'light' : 'heat', this.saidRooms(part).map(r => r.key));
    // The sentence is about the whole house: all of it comes back first.
    if (wide) { plan!.wholeHouse(); window.setTimeout(() => { if (this.isConnected && this.said === part) open(); }, 700); } else open();
  }
  private saying(part: string) { return this.said === part && this.stageMenu === 'scenes' && this.looked?.kind === (part === 'lit' ? 'light' : 'heat'); }
  /** The orders beside what was touched: all these lamps off, or one degree less asked of what heats. */
  private saidOrders(part: 'lit' | 'warm' | 'cool'): Order[] {
    const states = this.hass?.states ?? {}, rooms = this.saidRooms(part).map(r => r.room); if (part === 'lit') return flipOrders('light', devicesOf('light', rooms, states), states);
    return devicesOf('heat', rooms, states).filter(id => this.works(id, part)).flatMap(id => { const a = states[id]!.attributes, at = finite(a.temperature); if (at === undefined) return []; const to = Math.min(finite(a.max_temp) ?? Infinity, Math.max(finite(a.min_temp) ?? -Infinity, at + (part === 'warm' ? -1 : 1))); return to === at ? [] : [{ domain: 'climate', service: 'set_temperature', data: { entity_id: id, temperature: to } }]; });
  }
  private sentence(parts: { part: string; words: string }[]) {
    const act = (part: 'lit' | 'warm' | 'cool') => { this.compass?.ask(this.saidOrders(part)); this.compass?.requestUpdate(); }, does = { lit: tr('Éteindre'), warm: tr('Baisser de 1°'), cool: tr('Monter de 1°') };
    return html`<small class="say">${parts.map(({ part, words }, i) => { const end = i < parts.length - 1 ? ',' : '.', first = i ? words : `${words[0]!.toLocaleUpperCase(locale())}${words.slice(1)}`;
      if (part === 'out' && this.forecaster) return html`<span class="out"><button aria-label=${`${words} · ${tr('Voir les prévisions')}`} @click=${this.openForecast}>${first}</button>${end}</span> `;
      if (part !== 'lit' && part !== 'warm' && part !== 'cool') return html`${part === 'who' ? html`<i>${first}${end} </i>` : html`${first}${end} `}`;
      const open = this.saying(part); return html`<span><button aria-pressed=${open} @click=${() => this.touchSaid(part)}>${first}</button>${open ? nothing : end}</span> ${open ? html`<span><button class="do" ?disabled=${!this.saidOrders(part).length} @click=${() => act(part)}>${does[part]}</button>${end}</span> ` : nothing}`; })}</small>`;
  }
  // ——— The last gestures ———
  private threadOpen = false;
  private withoutTimer = 0;
  private closeThread = () => { this.threadOpen = false; this.requestUpdate(); };
  private threadPanel(where: 'side' | 'sheet') {
    const states = this.hass?.states ?? {}, rooms = this.placedAll.map(p => p.room), show = (k: Knot) => this.stagePlan?.playScene(k.ids, `rgb(${KNOT_RGB[k.kind]})`);
    // Touched, a gesture shows for a moment how the house would be without it.
    const look = (k: Knot) => { show(k); if (k.undone) return; this.poured = thread.without(k); this.requestUpdate(); clearTimeout(this.withoutTimer); this.withoutTimer = window.setTimeout(() => { this.poured = undefined; this.requestUpdate(); }, 1900); };
    const undo = (k: Knot) => { if (!this.online) return; clearTimeout(this.withoutTimer); this.poured = undefined; k.undone = true; void this.commands.send('scene', 'apply', { entities: thread.entities(k) }); show(k); this.requestUpdate(); };
    return html`<section class=${`${where} panel card glass`} aria-label=${tr('Derniers gestes')}>${this.head(tr('Derniers gestes'), '', html`<button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeThread}>${mpIcon('close', 16)}</button>`)}<div class="body"><ul class="thread">${thread.knots.map(k => { const name = knotName(k, rooms, states, (id, room) => this.name(id, room)), words = knotWords(k); return html`<li class=${k.undone ? 'gone' : ''} style=${`--c:${KNOT_RGB[k.kind]}`}><i></i><button class="what" @click=${() => look(k)}><b>${name}</b><small>${k.undone ? tr('Remis comme avant') : words}</small><small>${knotTime(k.at)}</small></button>${k.undone || !Object.keys(thread.entities(k)).length ? nothing : html`<button class="undo" aria-label=${`${tr('Annuler#undo')} · ${name}, ${words}`} @click=${() => undo(k)}>${tr('Annuler#undo')}</button>`}</li>`; })}</ul></div></section>`;
  }
  // ——— A room held down, and the gesture that shows itself ———
  private get holder() { return this.renderRoot.querySelector<MPNexusHold>('mp-nexus-hold'); }
  private lessons = new Lessons((() => { try { return localStorage; } catch { return undefined; } })(), (() => { try { return (Number(localStorage.getItem('mp-nexus.compass-seen')) || 0) > 3 ? ['sphere', 'word'] as const : []; } catch { return []; } })());
  /** Nothing is open over the house, and it shows the present. */
  private get houseFree() { return this.onStage && this.online && !this.replay && !(this.overlay || this.dial || this.sub || this.nowOpen || this.detail || this.saving || this.full || this.scenesOpen || this.threadOpen || this.room || this.scenic || this.fore || this.musicFor || this.reply?.name); }
  private canHold = (e: PointerEvent) => { const path = e.composedPath(), stage = this.renderRoot.querySelector('.stage-plan'); return this.houseFree && !this.stageMenu && !!stage && path.includes(stage) && !path.some(el => el instanceof HTMLElement && el.matches('button:not(.room-marker button),input,dialog,[role=slider],.way')); };
  private holdKey = (x: number, y: number) => this.stagePlan?.roomAt(x, y);
  private holding = 0; private heldPick?: HoldPick;
  private holdSet = async (e: CustomEvent<HoldPick>) => {
    const { kind, key, x, y } = e.detail, room = this.holdRooms.find(r => r.key === key)?.room; if (!room) return;
    const mine = ++this.holding; this.heldPick = e.detail; this.slidTo = undefined; this.stageMenu = ''; this.openStage('scenes'); await this.updateComplete; const compass = this.compass; if (!compass || mine !== this.holding) return;
    const at = this.slidTo as { x: number; y: number } | undefined; compass.take(kind, { key, name: room.name, ids: devicesOf(kind, [room], this.hass?.states ?? {}) }, x, y); if (at) compass.slide(at.x, at.y);
  };
  private holdSlide = (e: CustomEvent<{ x: number; y: number }>) => { this.slidTo = e.detail; if (this.compass?.measuring) this.compass.slide(e.detail.x, e.detail.y); };
  private holdEnd = async (e: CustomEvent<boolean>) => {
    this.holding++; const pick = this.heldPick; this.heldPick = undefined; if (!this.compass?.measuring) { if (e.detail && pick) void this.openOn(pick.kind, [pick.key]); else { this.stageMenu = ''; this.requestUpdate(); } return; }
    await this.endSlide(e.detail); if (pick && this.stageMenu === 'scenes' && this.compass?.stance.kind) void this.openOn(pick.kind, [pick.key]);
  };
  private holdFlip = (e: CustomEvent<HoldPick>) => {
    const { kind, key } = e.detail, states = this.hass?.states ?? {}, room = this.holdRooms.find(r => r.key === key)?.room; if (!room) return;
    const orders = flipOrders(kind, devicesOf(kind, [room], states), states); if (!orders.length) { void this.openOn(kind, [key]); return; }
    const ids = [...new Set(orders.flatMap(o => o.data.entity_id as string | string[]))], paused = orders[0]!.service === 'media_pause';
    for (const { domain, service, data } of orders) this.call(domain, service, data);
    this.compassDone(new CustomEvent('compass-done', { detail: { name: room.name, words: kind === 'sound' ? tr(paused ? 'Musique en pause' : 'La musique reprend') : undefined, hue: KINDS[kind].hue, before: Object.fromEntries(ids.flatMap(id => states[id] ? [[id, states[id]!]] : [])), ids } }));
  };
  /** The room the shown gesture is held on: the one with something to set nearest to the middle of the house. */
  private lessonRoom = (): [number, number] | undefined => {
    const plan = this.stagePlan, box = plan?.getBoundingClientRect(), at = plan?.anchors(0), states = this.hass?.states ?? {}; if (!plan || !box || !at?.size) return undefined;
    const spots = this.holdRooms.flatMap(({ key, room }) => { const p = at.get(key); return p && REACH_KINDS.some(kind => devicesOf(kind, [room], states).length) ? [p] : []; }), x = spots.reduce((a, p) => a + p.x, 0) / spots.length, y = spots.reduce((a, p) => a + p.y, 0) / spots.length;
    const best = spots.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; return best && [best.x, best.y + (plan.level ? 24 : 0)];
  };
  private lessonFree = () => this.houseFree && this.stageMenu !== 'menu' && !this.holder?.open && !!this.stagePlan?.anchors(0).size;
  private openStage(which: '' | 'menu' | 'scenes') {
    if (this.fore) this.closeForecast(); this.threadOpen = false; this.barred = false;
    this.stageMenu = this.stageMenu === which ? '' : which; this.peeked = ''; this.poured = undefined; this.scenic = false; this.looked = undefined; this.endDial(); this.reply = undefined;
    if (this.stageMenu === 'scenes') { this.compassSeen++; try { localStorage.setItem('mp-nexus.compass-seen', String(this.compassSeen)); } catch { /* For this page only. */ } void this.readScenes(); }
    this.requestUpdate();
  }
  // ——— The sphere: what it reaches, in one slide or touch after touch; a long press to speak ———
  /** How often the words came out: how to slide is written over them the first times. */
  private compassSeen = (() => { try { return Number(localStorage.getItem('mp-nexus.compass-seen')) || 0; } catch { return 9; } })();
  /** Whether the scenes took the arc. */
  private scenic = false;
  /** How the house and the sphere follow the menu. */
  private looked?: CompassLook;
  /** What a value being set would leave, shown on the house before it is asked. */
  private poured?: SceneTarget[];
  private get compass() { return this.renderRoot.querySelector<MPNexusCompass>('mp-nexus-compass'); }
  private get standing(): Standing {
    const plan = this.renderRoot.querySelector<MPSpatialViewer>('.stage-plan mp-spatial-viewer'), floors = this.plan?.floors ?? [];
    return { floors, floor: floors.length > 1 && plan?.level || undefined, room: this.room && this.find(this.room) ? this.room : undefined };
  }
  /** Whether the sphere has anything to reach; without it, it only speaks. */
  private get reaches() { const states = this.hass?.states ?? {}, rooms = this.placed.map(p => p.room); return this.appearance.showScenes !== false || REACH_KINDS.some(kind => !(kind === 'sound' && this.mediaReadOnlyGuest) && devicesOf(kind, rooms, states).length > 0); }
  private slidTo?: { x: number; y: number };
  private startSlide() {
    if (this.stageVoiced || !this.online || !this.hass || !this.reaches || typeof this.replay === 'object') return false;
    if (this.stageMenu !== 'scenes') this.openStage('scenes');
    this.slidTo = undefined; const open = this.compass; if (open) { open.slideFrom(); if (!open.measuring) this.barred = false; }
    else void this.updateComplete.then(async () => { const compass = this.compass; if (!compass) return; compass.slideFrom(); await compass.updateComplete; if (this.slidTo) compass.slide(this.slidTo.x, this.slidTo.y); });
    return true;
  }
  private async endSlide(done: boolean) { await this.updateComplete; await this.compass?.slideEnd(done); this.slidTo = undefined; }
  private compassDone = (e: CustomEvent<CompassDone>) => {
    const { name, words, hue, before, ids } = e.detail; this.stageMenu = ''; this.poured = undefined;
    this.reply = { id: COMPASS, name, words, night: false, hue, before, ids, confirmed: false }; this.closeReply(10_500); this.requestUpdate();
  };
  /** What usually goes along with what was just set, in the same rooms; one touch does it, and « Undo » takes everything back. */
  private get nextOnes(): NextStep[] {
    const reply = this.reply; if (reply?.id !== COMPASS || reply.undone || !reply.ids.length) return [];
    return nextSteps(reply.ids, this.placed.map(p => p.room), this.hass?.states ?? {}, { sound: !this.mediaReadOnlyGuest, celsius: this.hass?.config?.unit_system?.temperature !== '°F' }).slice(0, this.clientWidth < 360 ? 1 : 2);
  }
  private nextWords({ kind, ids, soft }: NextStep): [ask: string, done: string] {
    const n = ids.length, v = '18°'; return kind === 'cover' ? [tr('Fermer le volet|Fermer les volets', { n }), tr('Volets fermés')] : kind === 'light' ? soft ? [tr('Tamiser la lumière|Tamiser les lumières', { n }), tr('Lumière à {v}', { v: tr('{n} %', { n: 25 }) })] : [tr('Éteindre la lumière|Éteindre les lumières', { n }), tr('Lumière éteinte')] : kind === 'sound' ? [tr('Couper la musique'), tr('Musique en pause')] : [tr('Baisser à {v}', { v }), tr('{v} demandés', { v })];
  }
  private takeNext(step: NextStep) {
    const reply = this.reply, states = this.hass?.states ?? {}; if (!reply || !this.online) return;
    const before = { ...reply.before }; for (const id of step.ids) if (states[id]) before[id] ??= states[id]!;
    const words = [reply.words || this.replyWords(), this.nextWords(step)[1]].filter(Boolean).join(' · ');
    for (const { domain, service, data } of step.orders) this.call(domain, service, data);
    this.reply = { ...reply, before, words, ids: [...new Set([...reply.ids, ...step.ids])] }; this.closeReply(10_500); this.requestUpdate();
  }
  /** Music brought to another room from the sphere: told once Home Assistant accepted it. */
  private compassMusic = async (e: CustomEvent<CompassMusic>) => {
    const { names: [here, there], move } = e.detail; this.stageMenu = ''; this.poured = undefined; this.requestUpdate(); if (!this.online || !this.hass || this.mediaReadOnlyGuest) return;
    try { await this.passMusic(e.detail); this.reply = { id: COMPASS, name: there, words: this.passed(move, here, there), night: false, hue: 260, before: {}, ids: [], confirmed: true }; this.closeReply(); this.requestUpdate(); }
    catch { this.noteDial(tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.')); }
  };
  private musicPass = (from: string, to: string) => {
    const states = this.hass?.states ?? {}; if (mediaIsTv(states[from]) || mediaIsTv(states[to])) return undefined;
    const way = carryWay(states, this.playerSystem, from, to); return way && { from, to, move: way.move };
  };
  /** What the scenes of Nexus hold, read each time the arc opens: they may have been changed meanwhile. */
  private sceneTargets = new Map<string, SceneTarget[]>();
  private async readScenes() {
    const hass = this.hass; if (!hass) return;
    try {
      const { scenes } = await listScenes(hass);
      this.sceneTargets = new Map(scenes.filter(s => s.entity_id && !s.source && s.entities.length).map(s => [s.entity_id!, s.entities]));
      this.requestUpdate();
    } catch { /* Without them a scene is told by the rooms it touches. */ }
  }
  private get stageScenes() {
    const every = this.ofDomain('scene', s => s.state !== 'unavailable'), sources = new Set(every.map(s => s.attributes.mp_nexus_source).filter(Boolean));
    return this.appearance.showScenes === false ? [] : every.filter(s => !sources.has(s.entity_id));
  }
  private get stageLights() { return [...new Set(this.placed.map(p => p.room).flatMap(roomEntityIds))].filter(id => id.startsWith('light.') && !this.setAside.has(id)); }
  /** The scenes for the arc, the one that suits the moment in the middle. With the house empty and lamps left on, all of them go off at a touch. */
  private fanItems(): { items: FanItem[]; chosen: string; tag: string } {
    const states = this.hass?.states ?? {}, now = new Date(), scenes = this.stageScenes, persons = this.ofDomain('person').filter(available), lit = this.stageLights.filter(id => states[id]?.state === 'on');
    const away = persons.length > 0 && persons.every(p => p.state !== 'home'), left = away && lit.length > 0;
    const suited = suitedScene(scenes.map(s => ({ id: s.entity_id, name: String(s.attributes.friendly_name ?? ''), icon: sceneIcon(s), ran: Date.parse(s.state) || undefined })),
      { hour: now.getHours() + now.getMinutes() / 60, away, lit: lit.length > 0, dark: isNight(states), film: this.players.some(id => mediaPlaying(states[id]) && mediaIsTv(states[id])), now: now.getTime() });
    const why: Record<Moment, string> = { away: tr('Personne à la maison'), night: tr('Conseillée ce soir'), morning: tr('Conseillée ce matin'), meal: tr('À l’heure du repas'), film: tr('La télévision est allumée'), evening: tr('Conseillée ce soir') };
    const items: FanItem[] = scenes.map(s => { const icon = sceneIcon(s), n = this.touchedBy(s.entity_id).length; return { id: s.entity_id, name: String(s.attributes.friendly_name ?? s.entity_id), icon, rgb: sceneGlow(icon).rgb, note: this.layout === 'phone' || this.clientHeight < 620 || !n ? undefined : tr('{n} appareil|{n} appareils', { n }) }; });
    if (left && suited?.moment !== 'away') { items.push({ id: LIGHTS_OUT, name: tr('Tout éteindre'), icon: 'power', rgb: sceneGlow('power').rgb }); return { items: centred(items, LIGHTS_OUT), chosen: LIGHTS_OUT, tag: tr('{n} lumière restée allumée|{n} lumières restées allumées', { n: lit.length }) }; }
    return { items: centred(items, suited?.id), chosen: suited?.id ?? '', tag: suited ? why[suited.moment] : '' };
  }
  private touchedBy(id: string) { if (id === LIGHTS_OUT) return this.stageLights.filter(l => this.hass?.states[l]?.state === 'on'); const listed = this.hass?.states[id]?.attributes.entity_id; return this.sceneTargets.get(id)?.map(t => t.entity_id) ?? (Array.isArray(listed) ? listed.map(String).filter(e => !e.startsWith('scene.')) : []); }
  /** The scene shown on the house while it is held; nothing is asked of the house. */
  private peeked = '';
  private peekKept?: { of: Hass; key: string; hass: Hass };
  private peekScene = (e: CustomEvent<string>) => {
    const id = e.detail; if (id === this.peeked) return;
    this.peeked = id; this.requestUpdate();
    // Home Assistant does not tell what its own scenes hold: the rooms they touch light up instead.
    if (id && !this.foresight(id)) this.renderRoot.querySelector<MPSpatialViewer>('.stage-plan mp-spatial-viewer')?.playScene(this.touchedBy(id), `rgb(${sceneGlow(sceneIcon(this.hass?.states[id])).rgb})`);
  };
  private foresight(id: string): SceneTarget[] | undefined { return id === LIGHTS_OUT ? this.touchedBy(id).map(entity_id => ({ entity_id, state: 'off', attributes: {} })) : this.sceneTargets.get(id); }
  /** The house as the scene held, or the turn around the sphere, would leave it. */
  private get peekHass(): Hass | undefined {
    const hass = this.hass; if (!hass) return undefined;
    const targets = this.poured?.length ? this.poured : this.dial ? dimmed(this.dial.lamps, this.dial.level).map(l => ({ entity_id: l.id, state: 'on', attributes: { brightness: Math.round(l.pct * 2.55) } })) : this.peeked ? this.foresight(this.peeked) : undefined;
    if (!targets?.length) return undefined;
    const key = this.poured?.length ? JSON.stringify(this.poured) : this.dial ? `dial${Math.round(this.dial.level)}` : this.peeked;
    if (this.peekKept?.of !== hass || this.peekKept.key !== key) this.peekKept = { of: hass, key, hass: { ...hass, states: { ...hass.states, ...foreseen(hass.states, targets) } } };
    return this.peekKept.hass;
  }
  /** What the sphere answers: the scene that runs, what it changed, and the way back. */
  private reply?: { id: string; name: string; words?: string; night: boolean; hue: number; before: Record<string, HAState>; ids: string[]; confirmed: boolean; undone?: boolean };
  private replyTimer = 0;
  private closeReply = (after = 7000) => { clearTimeout(this.replyTimer); this.replyTimer = window.setTimeout(() => { this.reply = undefined; this.requestUpdate(); }, after); };
  private runScene = (e: CustomEvent<string>) => {
    const id = e.detail, states = this.hass?.states; if (!states || !this.online) return;
    const scene = states[id], icon = id === LIGHTS_OUT ? 'power' as const : sceneIcon(scene), ids = this.touchedBy(id);
    this.peeked = ''; this.stageMenu = '';
    this.reply = { id, name: id === LIGHTS_OUT ? tr('Tout éteindre') : String(scene?.attributes.friendly_name ?? id), night: (icon === 'moon' || icon === 'bed') && isNight(states), hue: sceneGlow(icon).hue, before: Object.fromEntries(ids.flatMap(i => states[i] ? [[i, states[i]!]] : [])), ids, confirmed: false };
    // Never confirmed, it goes as it came: the notice of the command tells why.
    this.closeReply(10_500);
    if (id === LIGHTS_OUT) this.call('light', 'turn_off', { entity_id: ids }); else this.call('scene', 'turn_on', { entity_id: id });
    this.requestUpdate();
  };
  /** Home Assistant dated the scene: it ran. One run from elsewhere only colours the sphere for a moment. */
  private sceneAnswered(id: string, icon: SceneIcon) {
    if (this.reply?.id === id && !this.reply.confirmed) { this.reply = { ...this.reply, confirmed: true }; this.closeReply(); }
    else if (!this.reply) { this.reply = { id: '', name: '', night: false, hue: sceneGlow(icon).hue, before: {}, ids: [], confirmed: true }; this.closeReply(3500); }
  }
  private undoReply = () => {
    const reply = this.reply; if (!reply || reply.undone) return;
    this.call('scene', 'apply', { entities: asBefore(reply.before, reply.ids) });
    this.reply = { ...reply, undone: true }; this.closeReply(2500); this.requestUpdate();
  };
  private replyWords() {
    const reply = this.reply!, c = changes(reply.before, this.hass?.states ?? {}, reply.ids);
    return [c.off ? tr('{n} lumière éteinte|{n} lumières éteintes', { n: c.off }) : '', c.on ? tr('{n} lumière allumée|{n} lumières allumées', { n: c.on }) : '', c.dimmed ? tr('{n} lumière réglée|{n} lumières réglées', { n: c.dimmed }) : '',
      c.closed ? tr('{n} volet fermé|{n} volets fermés', { n: c.closed }) : '', c.opened ? tr('{n} volet ouvert|{n} volets ouverts', { n: c.opened }) : '', c.other ? tr('{n} autre appareil|{n} autres appareils', { n: c.other }) : ''].filter(Boolean).slice(0, 2).join(', ');
  }
  /** The light of the lamps that are on, in the room entered or in the whole house, set by a turn around the sphere. */
  private dial?: { level: number; lamps: Lamp[]; room: string; moved: boolean };
  private dialTimer = 0;
  private dialNote = '';
  private pressed = false;
  private noteDial(text: string) { this.dialNote = text; clearTimeout(this.dialTimer); this.dialTimer = window.setTimeout(() => { this.dialNote = ''; this.requestUpdate(); }, 2600); this.requestUpdate(); }
  private startDial() {
    if (this.dial) { clearTimeout(this.dialTimer); return true; }
    if (!this.hass || !this.online || typeof this.replay === 'object') return false;
    const room = this.room ? this.find(this.room)?.room : undefined, lamps = lampsOn(this.hass.states, room ? roomEntityIds(room).filter(id => !this.setAside.has(id)) : this.stageLights);
    this.stageMenu = ''; this.reply = undefined; this.peeked = ''; clearTimeout(this.dialTimer); this.dialNote = '';
    if (!lamps.length) { this.noteDial(tr('Aucune lumière allumée à régler')); return false; }
    this.dial = { level: levelOf(lamps), lamps, room: room?.name ?? '', moved: false }; this.requestUpdate(); return true;
  }
  private turnDial(degrees: number) { if (!this.dial) return; this.dial = { ...this.dial, level: wound(this.dial.level, degrees), moved: true }; this.requestUpdate(); }
  /** Let go: the lamps get their order once, and the ring stays a moment to be taken again. */
  private sendDial(stay = 2600) {
    const dial = this.dial; if (!dial) return;
    if (dial.moved) {
      const groups = new Map<number, string[]>(); for (const { id, pct } of dimmed(dial.lamps, dial.level)) groups.set(pct, [...groups.get(pct) ?? [], id]);
      for (const [brightness_pct, entity_id] of groups) this.call('light', 'turn_on', { entity_id, brightness_pct });
      this.dial = { ...dial, moved: false };
    }
    clearTimeout(this.dialTimer); this.dialTimer = window.setTimeout(() => { this.dial = undefined; this.requestUpdate(); }, stay); this.requestUpdate();
  }
  private endDial() { clearTimeout(this.dialTimer); this.dial = undefined; this.dialNote = ''; }
  private dialKeys = (e: KeyboardEvent) => { const way = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (!way) return; e.preventDefault(); this.stepDial(way * 5); };
  private dialWheel = (e: WheelEvent) => { if (!e.deltaY) return; e.preventDefault(); this.stepDial(e.deltaY < 0 ? 3 : -3); };
  /** From the keyboard or a wheel, the order leaves once the hand rests. */
  private stepDial(by: number) { if (!this.startDial()) return; this.turnDial(by * DIAL_ARC / 100); clearTimeout(this.dialTimer); this.dialTimer = window.setTimeout(() => this.sendDial(), 450); }
  private sphere = new SphereGesture({
    tap: () => { if (this.stageVoiced) this.orbTouched(); else if (!this.reaches) this.openVoice(); else if (this.stageMenu !== 'scenes' || !this.compass?.back()) this.openStage('scenes'); else { this.peeked = ''; this.requestUpdate(); } },
    slideStart: () => this.startSlide(), slide: (x, y) => { this.slidTo = { x, y }; this.compass?.slide(x, y); }, slideEnd: done => void this.endSlide(done),
    hold: () => { this.stageMenu = ''; this.peeked = ''; this.endDial(); this.reply = undefined; if (this.stageVoiced) this.orbTouched(); else this.openVoice(); },
    press: on => { if (on !== this.pressed) { this.pressed = on; this.requestUpdate(); } },
    dialStart: () => !this.stageVoiced && this.startDial(), dial: degrees => this.turnDial(degrees), dialEnd: () => this.sendDial(),
  });
  /** Nexus listens and answers on the page itself, around its sphere, wherever the sphere is in sight and the page is free. */
  private get stageVoiced() { return this.overlay === 'voice' && this.onStage && !this.fore && !this.full && !this.saving && !this.room && !this.sub && !this.nowOpen && !this.musicFor && !this.scenesOpen && !this.detail; }
  private stageVoice() {
    const state = this.voiceState, words = state === 'listening' ? tr('Nexus vous écoute') : state === 'thinking' ? tr('Je réfléchis…') : state === 'speaking' ? tr('Touchez la sphère pour m’interrompre') : tr('Touchez la sphère pour parler');
    return html`<section class="stalk" role="dialog" aria-label="Nexus"><small aria-live="polite">${words}</small>
      ${this.wakeLesson && state === 'listening' ? html`<small>${tr('Réveillé par erreur ? Fermez : Nexus apprendra.')}</small>` : nothing}
      ${this.voiceHeard ? html`<p class="serif heard">« ${this.voiceHeard} »</p>` : nothing}
      ${this.answer && state !== 'thinking' ? html`<p class="serif said" aria-live="polite">${this.answer.text}</p>${this.answer.touched?.length ? html`<div class="touched">${this.answer.touched.slice(0, 5).map(id => html`<button @click=${() => { this.detail = id; }}>${mpIcon(entityIcon(id, this.hass?.states[id]), 15)}${this.name(id)}</button>`)}</div>` : nothing}` : nothing}
      ${this.voiceSoundError ? html`<p class="note warn" role="alert">${this.voiceSoundError}</p>` : nothing}
      <button class="quit" @click=${this.closeOverlay}>${tr('Fermer')}</button></section>`;
  }
  /** The rings drawn around the sphere: a long press filling, the voice, the turn. */
  private sphereRing(phone: boolean) {
    const r = phone ? 34 : 46, voice = this.stageVoiced, dial = this.dial;
    if (dial) {
      const R = r * 1.62, L = 2 * Math.PI * R, share = dial.level / 100, a = (share * DIAL_ARC - 225) * Math.PI / 180, S = R + 34;
      const marks = Array.from({ length: 46 }, (_, i) => { const q = (i * 6 - 225) * Math.PI / 180, l = i % 9 ? 7 : 12, on = i / 45 <= share; return svg`<line class=${on ? 'on' : ''} x1=${Math.cos(q) * (R + 8)} y1=${Math.sin(q) * (R + 8)} x2=${Math.cos(q) * (R + 8 + l)} y2=${Math.sin(q) * (R + 8 + l)}/>`; });
      const grab = (e: PointerEvent, what: 'down' | 'move' | 'up') => { if (what === 'down') this.sphere.down(e, true); else this.sphere[what](e); };
      return html`<svg class="sdial" aria-hidden="true" width=${S * 2} height=${S * 2} viewBox=${`${-S} ${-S} ${S * 2} ${S * 2}`}>${marks}<circle class="lit" r=${R} stroke-dasharray=${`${L * DIAL_ARC / 360 * share} ${L}`} transform="rotate(-225)"/><circle class="knob" cx=${Math.cos(a) * R} cy=${Math.sin(a) * R} r="9"/>
        <circle class="grab" r=${R + 4} @pointerdown=${(e: PointerEvent) => grab(e, 'down')} @pointermove=${(e: PointerEvent) => grab(e, 'move')} @pointerup=${(e: PointerEvent) => grab(e, 'up')} @pointercancel=${(e: PointerEvent) => grab(e, 'up')}/></svg>`;
    }
    if (!voice && !this.pressed) return nothing;
    const S = r * 2.4, L = 2 * Math.PI * r * 1.4;
    return html`<svg class=${`shalo ${voice ? this.voiceState : 'press'}`} aria-hidden="true" width=${S * 2} height=${S * 2} viewBox=${`${-S} ${-S} ${S * 2} ${S * 2}`} style=${`--lvl:${this.voiceLevel.toFixed(2)}`}>${voice ? [1.6, 1.88, 2.16].map((k, i) => svg`<circle class="echo" r=${r * k} style=${`--i:${i}`}/>`) : nothing}<circle class="hold" r=${r * 1.4} pathLength="100" stroke-dasharray=${L ? '100 100' : nothing} transform="rotate(-90)"/></svg>`;
  }
  /** Who is in a room, by name, only when a tracked phone tells it. */
  private whoIn(room: SpatialRoom, plan?: MPSpatialViewer | null) {
    const names = plan?.whoIn(room.id) ?? [];
    return names.length ? tr(names.length > 1 ? '{names} sont ici' : '{names} est ici', { names: new Intl.ListFormat(locale(), { type: 'conjunction' }).format(names) }) : '';
  }
  /** What the page keeps around the house; the same object as long as nothing moves, so that the plan is not framed again. */
  private get roomPlace(): RoomPlace { return this.clientHeight < 620 && !(this.layout === 'phone' && this.clientWidth < this.clientHeight) ? 'left' : 'sheet'; }
  private stageRoom(history: boolean, side: boolean, inside = false, above = false) {
    const phone = this.layout === 'phone', low = this.clientHeight < 620, dock = this.fore ? phone && !low ? 100 : low ? 56 : 62 : history ? phone ? 142 : 138 : 0, floors = (this.plan?.floors.length ?? 0) > 1;
    const next = inside ? this.roomPlace === 'left' ? { top: 24, right: 80, bottom: 24, left: 392 } : { top: phone ? 84 : 96, right: phone ? 24 : 80, bottom: (this.roomHeight || 260) + 14, left: phone ? 24 : 80 }
      : phone && !low ? { top: 196, right: 8, bottom: 122 + dock, left: 8 }
      // A very small phone held upright: the house takes what the summary leaves above the buttons.
      : phone && this.clientWidth < this.clientHeight ? { top: Math.max(120, this.headRoom + 8), right: 34, bottom: 122 + dock, left: 8 }
      : { top: low ? 40 : above ? 404 : this.layout === 'portrait' ? 190 : 84, right: this.layout === 'desk' ? 170 : 72, bottom: (low ? 104 : 150) + dock, left: side && !phone ? Math.round(430 + Math.max(0, this.clientWidth - 2200) * .4) : this.layout === 'desk' ? 90 : 24 };
    // The lift from floor to floor stands on the left, its floors written beside it where the page has the width.
    const beside = side && !phone, lift = !floors || inside ? undefined : beside || low ? 'bare' as const : this.layout === 'desk' ? 'named' as const : 'titled' as const;
    const kept: PlanStage = !lift ? next : { ...next, lift, ...(lift === 'named' ? { left: Math.round(236 + Math.max(0, this.clientWidth - 2200) * .4), at: Math.round(9 + Math.max(0, this.clientWidth - 2200) * .4) } : lift === 'titled' ? { top: Math.max(next.top + (phone ? 56 : 150), this.headRoom + 72), left: next.left + (phone ? 22 : 28), bottom: next.bottom + (phone ? 24 : 10) } : { left: next.left + 46 }) };
    if (JSON.stringify(kept) !== JSON.stringify(this.stageKept)) this.stageKept = kept;
    return this.stageKept!;
  }
  /** The house in one sentence, from the states given: now, or an hour of its history. */
  private houseWords(states: Record<string, HAState>, past: boolean) {
    const rooms = this.placed.map(p => p.room), people = this.ofDomain('person').map(s => states[s.entity_id]).filter((s): s is HAState => !!s && available(s)), home = people.filter(s => s.state === 'home');
    const lights = [...new Set(rooms.flatMap(roomEntityIds))].filter(id => id.startsWith('light.')), known = lights.filter(id => available(states[id]));
    const lit = rooms.filter(room => roomEntityIds(room).some(id => id.startsWith('light.') && states[id]?.state === 'on')).length;
    const heated = rooms.filter(room => roomFlow(room, states) === 1).length, cooled = rooms.filter(room => roomFlow(room, states) === -1).length;
    const outside = Object.values(states).find(s => s.entity_id.startsWith('weather.') && available(s)), degrees = finite(outside?.attributes.temperature);
    const words = [
      { part: 'who', words: !people.length ? '' : !home.length ? tr('personne à la maison') : home.length === people.length && people.length > 1 ? tr('tout le monde est là') : tr('{names} à la maison', { names: new Intl.ListFormat(locale(), { type: 'conjunction' }).format(home.map(s => this.name(s.entity_id))) }) },
      { part: lit ? 'lit' : '', words: !known.length ? '' : lit ? tr('{n} pièce allumée|{n} pièces allumées', { n: lit }) : known.length === lights.length ? tr('tout est éteint') : '' },
      { part: 'warm', words: heated ? tr('{n} pièce en chauffe|{n} pièces en chauffe', { n: heated }) : '' }, { part: 'cool', words: cooled ? tr('{n} pièce climatisée|{n} pièces climatisées', { n: cooled }) : '' },
      { part: 'out', words: degrees === undefined ? '' : tr('{t}° dehors', { t: this.format(degrees) }) },
    ].filter(p => p.words).map(p => ({ ...p, words: p.words.replace(/(\d+) /g, '$1\u00a0') }));
    const missing = past ? 0 : [...new Set(rooms.flatMap(roomEntityIds))].filter(id => /^(light|cover|climate|lock)\./.test(id) && !available(states[id])).length;
    const all = words.map(p => p.words).join(', ');
    return { parts: words, small: all && `${all[0]!.toLocaleUpperCase(locale())}${all.slice(1)}.`, missing };
  }
  private get carryRooms(): CarryRoom[] { return (this.plan?.floors ?? []).flatMap(floor => floor.rooms.map(room => ({ key: `${floor.id}/${room.id}`, floor: floor.id, id: room.id, name: room.name, players: this.playersOf(room) }))).filter(room => room.players.length); }
  private playerSystem = (id: string) => this.isMusicAssistantPlayer(id) ? 'music_assistant' : this.hass?.entities?.[id]?.platform;
  /** Music carried from a room to another on the plan: what is said is what Home Assistant accepted. */
  private carryMusic = async (e: CustomEvent<{ from: string; to: string; move?: CarryWay['move']; names: [string, string] }>) => {
    const { move, names: [here, there] } = e.detail, carry = e.currentTarget as MPNexusCarry;
    if (!this.online || !this.hass || this.mediaReadOnlyGuest) return;
    try { await this.passMusic(e.detail); carry.say(this.passed(move, here, there)); }
    catch { carry.say(tr('La commande multimédia a échoué. Vérifiez les droits et la disponibilité du lecteur.')); }
  };
  private passed(move: CarryWay['move'], here: string, there: string) { return !move ? tr('{here} et {there} jouent ensemble.', { here, there }) : move === 'leave' ? tr('{here} s’arrête, {there} continue.', { here, there }) : tr('La musique continue : {room}.', { room: there }); }
  private async passMusic({ from, to, move }: { from: string; to: string; move?: CarryWay['move'] }) {
    const service = (domain: string, name: string, data: Record<string, unknown>) => this.hass!.callService(domain, name, data);
    if (move === 'transfer') await service('music_assistant', 'transfer_queue', { entity_id: to, source_player: from, auto_play: true });
    else if (move !== 'leave') await service('media_player', 'join', { entity_id: from, group_members: [to] });
    if (move === 'handoff' || move === 'leave') await service('media_player', 'unjoin', { entity_id: from });
  }
  /** Music opens on any player of a room, for whoever may see it. */
  private playersOf(room: SpatialRoom) { return this.visible(roomEntityIds(room).filter(id => id.startsWith('media_player.'))); }
  private stageHome(weather?: HAState) {
    const replay = typeof this.replay === 'object' ? this.replay : undefined, hass = replay && this.hass ? { ...this.hass, states: replayStates(replay.rows, replay.at) } : undefined;
    const phone = this.layout === 'phone', placed = this.room && !replay && !this.resting ? this.find(this.room) : undefined, sub = this.sub ? this.subPanel() : undefined;
    const side = phone ? undefined : this.threadOpen && !replay ? this.threadPanel('side') : sub ?? (placed && this.roomAll === placed.room.id ? html`<section class="side panel card glass">${this.roomCard(placed, 'side')}</section>` : !placed && this.nowOpen && !replay ? this.now() : undefined), inside = !!placed && !side && this.roomAll !== placed.room.id;
    const { parts, small, missing } = this.houseWords(hass?.states ?? this.hass?.states ?? {}, !!replay), count = unseen(this.alerts, this.prefs).length, asked = replay ? undefined : this.sunAsked, at = new Date(replay?.at ?? asked ?? Date.now()), fore = this.fore;
    // On a tablet held upright, the last gestures stand above the house instead of beside it.
    const above = this.layout === 'portrait' && this.clientHeight > 1000 && this.threadOpen && !replay;
    // While the house rests, only its light goes on following the sun.
    const kept = this.resting ? undefined : this.stageRoom(!!replay, !!side && !above, inside, above), before = JSON.stringify(this.photoSpot), { latitude, longitude } = this.hass?.config ?? {};
    if (this.resting) this.skyKept = this.skyKept && latitude !== undefined && longitude !== undefined ? { ...this.skyKept, body: skyBody(at.getTime(), latitude, longitude) } : undefined;
    const seen = kept && this.skyAt(at.getTime(), kept), sky = inside ? undefined : seen, spot = sky?.body && onArch(sky.arch, sky.body.t), foreNow = fore && hourAt(fore, at.getTime());
    if (before !== JSON.stringify(this.photoSpot)) queueMicrotask(() => this.requestUpdate());
    const timer = this.timerSnap.timers[0], asleep = this.prefs.quietNight && inQuietHours(), sung = replay ? undefined : this.players.find(id => mediaPlaying(this.hass?.states[id])),
      mood: OrbMood = this.overlay === 'voice' ? this.voiceState === 'thinking' ? 'think' : this.voiceState === 'speaking' ? 'speak' : 'listen' : this.alerts.some(a => a.level === 'alarm') ? 'alert' : sung ? 'music' : asleep ? 'sleep' : 'calm';
    const still = this.appearance.motion === false, close = () => { this.stageMenu = ''; this.scenic = false; this.poured = undefined; this.peeked = ''; this.requestUpdate(); };
    const tool = (icon: MPIconName, label: string, action: () => void, extra: { badge?: number; expanded?: boolean; name?: string } = {}) => html`<button class="stool" aria-label=${extra.name ?? label} aria-expanded=${extra.expanded ?? nothing} @click=${action}><span class="txt">${label}</span>${mpIcon(icon, 23)}${extra.badge ? html`<i class="bdg">${extra.badge > 9 ? '9+' : extra.badge}</i>` : nothing}</button>`;
    const plan = () => this.renderRoot.querySelector<MPSpatialViewer>('.stage-plan mp-spatial-viewer');
    const offered = this.layers.length ? this.layers : ['lights' as PlanMode], main = offered.filter(m => ['lights', 'climate', 'openings'].includes(m)), more = offered.filter(m => !main.includes(m));
    // The signs stand on the front of a ring drawn around the sphere: the further from it, the higher.
    const step = phone ? 72 : 104, first = phone ? 81 : 126, curve = phone ? 6e-4 : 1.9e-4, seat = (i: number) => `--rise:${Math.round(((first + i * step) ** 2) * curve)}px`;
    const all = this.placed.map(p => p.room), sets = (m: PlanMode) => this.setsFrom(m, all);
    const mode = (m: PlanMode, at = 0) => html`<button class="smode" style=${seat(at)} aria-pressed=${m === this.shownLayer && !replay} aria-expanded=${sets(m) && !replay && !fore ? !!fan && this.barred && this.looked?.kind === BAR_KINDS[m] : nothing} @click=${() => this.barWord(m)}>${mpIcon(m === 'openings' && sets(m) ? 'shutter' : m === 'media' && sets(m) ? 'music' : PLAN_LAYERS[m].icon, 24)}<span>${m === 'media' ? tr(sets(m) ? 'Musique' : 'Médias') : m === 'openings' && sets(m) ? tr('Volets') : tr(PLAN_LAYERS[m].label)}</span></button>`;
    const [left, right] = [main.slice(0, 2), main.slice(2)], beside = this.layout === 'desk' ? more : [], trouble = this.replay === 'error' ? tr('Historique indisponible.') : this.replay === 'too-many' ? tr('Trop d’équipements sur ce plan pour revoir son historique.') : this.replay === 'loading' ? tr('Chargement…') : '';
    const history = html`<button class="smode" style=${seat(right.length + beside.length)} aria-pressed=${!!replay} aria-label=${replay ? tr('Retour au direct') : tr('Revoir les dernières 24 h')} ?disabled=${this.replay === 'loading'} @click=${() => { close(); if (this.replay && this.replay !== 'error' && this.replay !== 'too-many') this.stopReplay(); else { this.room = ''; this.sub = undefined; void this.startReplay(); } }}>${mpIcon('clock', 24)}<span>${tr('Historique')}</span></button>`;
    const reach = phone ? 190 : Math.max(first + (right.length + beside.length) * step, first + left.length * step) + 60, y = (x: number) => -(x * x * curve), ticks = Array.from({ length: Math.floor(reach / 12) * 2 + 1 }, (_, i) => (i - Math.floor(reach / 12)) * 12).map(x => `M${x} ${(y(x) + 3).toFixed(1)}v${x % 60 ? 4 : 8}`).join('');
    const ring = html`<svg class="sring" aria-hidden="true" width=${reach * 2} height="80" viewBox=${`${-reach} -70 ${reach * 2} 80`}><path d=${`M${-reach} ${y(reach)}Q0 ${-y(reach)} ${reach} ${y(reach)}`}/><path class="tick" d=${ticks}/></svg>`;
    const voiced = this.stageVoiced, fan = this.stageMenu === 'scenes' && !voiced ? this.fanItems() : undefined, reply = !voiced && !fan ? this.reply : undefined, glow = this.peeked ? sceneGlow(this.peeked === LIGHTS_OUT ? 'power' : sceneIcon(this.hass?.states[this.peeked])).hue : reply?.confirmed ? reply.hue : this.dial ? 36 : undefined;
    const orb = (slot = '') => html`<button class="sorb" slot=${slot || nothing} aria-label=${voiced ? this.voiceState === 'listening' ? tr('Envoyer') : tr('Parler à Nexus') : !this.reaches ? tr('Parler à Nexus') : tr('Nexus : parler ou régler la maison')} title=${tr('Toucher ou glisser : régler · Rester appuyé : parler')} aria-expanded=${this.stageMenu === 'scenes'} @pointerdown=${this.sphere.down} @pointermove=${this.sphere.move} @pointerup=${this.sphere.up} @pointercancel=${this.sphere.up} @click=${this.sphere.click} @contextmenu=${(e: Event) => e.preventDefault()} @keydown=${this.dialKeys} @wheel=${this.dialWheel}><mp-nexus-orb .mood=${mood} .tint=${glow} .fill=${fan ? this.looked?.fill : undefined} .still=${still}></mp-nexus-orb></button>`;
    const next = reply?.confirmed ? this.nextOnes : [];
    const aside = fan ? 'scenes' : voiced ? 'voice' : reply?.name ? 'reply' : this.dial || this.dialNote ? 'dial' : undefined;
    const walk = inside ? this.tour : [], step0 = walk.findIndex(room => room.id === this.room);
    const insider = () => this.renderRoot.querySelector<MPNexusRoom>('mp-nexus-room');
    const flat = phone && this.clientWidth > this.clientHeight, reachX = Math.round(flat ? Math.min(300, this.clientWidth * .35) : phone ? Math.min(150, this.clientWidth / 2 - 48) : Math.min(Math.max(370, this.clientWidth * .15), this.clientWidth * .3)), rise = Math.round(flat ? this.clientHeight * .4 : phone ? Math.min(205, this.clientHeight * .3) : Math.min(Math.max(240, this.clientHeight * .24), this.clientHeight * .3));
    const shortcuts = this.visible(this.daily.shortcuts).filter(id => this.state(id));
    return html`<main class="shome" data-sphere=${aside ?? nothing} ?data-aim=${!!fan && !!this.looked?.aim} ?data-scenic=${this.scenic} ?data-bar=${!!fan && this.barred} ?data-peek=${!!this.peeked || !!this.poured?.length} ?data-resting=${this.resting} ?inert=${this.resting} ?data-history=${!!replay} ?data-forecast=${!!fore} data-inside=${inside ? this.roomPlace : nothing}>
      <div class="plan3d hero stage-plan" ?inert=${!!replay || !!fore} @pointerdown=${{ handleEvent: this.flickRoom, capture: true }} @pointerup=${{ handleEvent: this.flickRoom, capture: true }} @pointercancel=${{ handleEvent: this.flickRoom, capture: true }} @plan-drawn=${() => { insider()?.follow(); this.turned(); }}>${this.resting ? this.dreamer('stage', weather) : this.viewer({ key: 'stage', hass, peek: this.peekHass, aside: inside ? undefined : aside === 'dial' || aside === 'reply' || this.peeked ? 'shown' : aside, birth: this.birth, stage: kept, course: sky?.body ? html`<mp-nexus-course slot="sky" .arch=${sky.arch} .body=${sky.body} .clear=${this.appearance.photoWeather === false ? 1 : 1 - Math.min(1, skyAir(weather).cover * .9)} .still=${still} .held=${!!fore || !!replay || asked !== undefined}></mp-nexus-course>` : nothing, sun: this.planSun(at.getTime(), weather), air: this.appearance.planStyle === 'hologram' && this.appearance.photoWeather !== false ? skyAir(weather) : undefined })}</div>
      ${this.shownLayer === 'media' && !replay && !inside && !side && !aside && !this.stageMenu && !this.resting && !this.saving && !this.full && !this.overlay && !this.nowOpen && !this.sub && !this.musicFor && !this.detail && !this.scenesOpen ? html`<mp-nexus-carry .rooms=${this.carryRooms} .states=${this.hass?.states ?? {}} .platform=${this.playerSystem} .art=${this.artOf} .artwork=${this.artwork} .spots=${() => plan()?.anchors() ?? new Map()} ?still=${still} ?locked=${this.mediaReadOnlyGuest} @carrying=${(e: CustomEvent<boolean>) => { const viewer = plan(); if (viewer) viewer.carrying = e.detail; }} @carry=${this.carryMusic} @open=${(e: CustomEvent<CarryRoom | undefined>) => { if (e.detail) this.room = e.detail.id; }}></mp-nexus-carry>` : nothing}
      ${inside ? html`<mp-nexus-room .room=${placed.room} .states=${this.hass?.states ?? {}} .unit=${this.hass?.config?.unit_system?.temperature ?? '°C'} .place=${this.roomPlace} .still=${still} .touch=${this.appearance.roomTouch === true} .who=${this.whoIn(placed.room, plan())}
        .label=${(id: string) => this.name(id, placed.room.name)} .send=${(domain: string, service: string, data: Record<string, unknown>) => this.call(domain, service, data)} .spots=${() => plan()?.spots(placed.room.id)}
        .players=${this.playersOf(placed.room)} .beside=${walk.length > 1 ? { before: walk[(step0 - 1 + walk.length) % walk.length]!.name, after: walk[(step0 + 1) % walk.length]!.name } : undefined} @room-step=${(e: CustomEvent<number>) => this.stepRoom(e.detail)} @room-music=${(e: CustomEvent<string>) => this.openMusic(e.detail)} @room-remote=${(e: CustomEvent<string>) => this.openRemote(e.detail)}
        @room-detail=${(e: CustomEvent<string>) => { if (e.detail.startsWith('climate.')) this.openThermostat(e.detail); else this.detail = e.detail; }}
        @room-size=${(e: CustomEvent<number>) => { if (Math.abs(e.detail - this.roomHeight) > 3) { this.roomHeight = e.detail; this.requestUpdate(); } }}></mp-nexus-room>` : nothing}
      <header class="shead">${this.appearance.showClock === false && !replay ? nothing : html`<div class="serif hclock">${new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(at)}</div>`}
        <p class="spulse">${foreNow ? html`<b>${new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(at)}</b><small>${this.foreWords(foreNow)}</small>` : replay ? html`<b>${new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(at)}</b><small>${phone ? tr('Lecture seule') : tr('Lecture seule · seuls les états enregistrés sont affichés.')}</small>`
          : trouble ? html`<b role="status">${trouble}</b>` : count ? html`<button @click=${() => this.openOverlay('alerts')}><b>${tr('{n} point à surveiller|{n} points à surveiller', { n: count })}</b></button>` : html`<b>${missing ? tr('{n} appareil ne répond pas|{n} appareils ne répondent pas', { n: missing }) : tr('Tout va bien.')}</b>`}${!small || fore ? nothing : replay || !this.online ? html`<small>${small}</small>` : this.sentence(parts)}</p>
        ${replay || fore ? nothing : html`${this.houseButtons()}${this.suggestion()}`}</header>
      <div class="stools">
        ${inside ? nothing : html`${tool('grid', tr('Menu'), () => this.openStage('menu'), { expanded: this.stageMenu === 'menu' })}
        ${this.stageMenu === 'menu' ? html`<div class="smenu glass" role="group" aria-label=${tr('Menu')}><nav aria-label=${tr('Navigation')}>${this.tabs.filter(tab => tab !== this.tab).map(tab => this.navLink(tab))}</nav>
          ${this.currentPlayer ? html`<button @click=${() => { close(); this.openMusic(this.currentPlayer!); }}>${mpIcon('music', 18)}<span>Nexus Music</span></button>` : nothing}
          <button @click=${() => { close(); this.sub = undefined; this.room = ''; this.nowOpen = !this.nowOpen; this.requestUpdate(); }}>${mpIcon('sparkle', 18)}<span>${tr('En ce moment')}</span></button>
          <button @click=${() => { close(); this.sub = { type: 'shortcuts', id: '' }; }}>${mpIcon('star', 18)}<span>${tr('Choisir mes raccourcis')}</span></button>
          ${shortcuts.length ? html`<div class="tgrid">${shortcuts.map(id => this.tile(id))}</div>` : nothing}</div>` : nothing}
        ${tool('bell', tr('Alertes'), () => this.openOverlay('alerts'), { badge: count, name: count ? tr('Alertes : {n} à voir', { n: count }) : tr('Alertes') })}
        ${tool('search', tr('Rechercher'), () => this.openOverlay('search'))}
        ${tool('plan', tr('Vue de dessus'), () => { this.room = ''; plan()?.seenFromAbove(); })}`}
        ${inside ? html`${tool('home', tr('Toute la maison'), () => { this.room = ''; })}${tool('sliders', tr('Tous les équipements'), () => { this.roomAll = placed.room.id; this.requestUpdate(); })}` : tool('target', tr('Recentrer'), () => { this.room = ''; plan()?.recentre(); })}
        ${inside || replay || fore || !thread.knots.length ? nothing : tool('undo', tr('Derniers gestes'), () => { this.stageMenu = ''; this.reply = undefined; this.sub = undefined; this.nowOpen = false; this.threadOpen = !this.threadOpen; this.requestUpdate(); }, { expanded: this.threadOpen })}
        ${timer ? tool(timer.kind === 'alarm' ? 'bell' : 'clock', timer.kind === 'alarm' && !timer.snoozed ? clockLabel(timer, locale()) : countdown(this.timerFeed?.left(timer) ?? 0), () => { this.overlay = 'timers'; }, { name: tr('Minuteurs et réveils') }) : nothing}</div>
      ${this.stageMenu ? html`<div class="sveil" @click=${close}></div>` : nothing}
      ${side ? html`<div class="sside">${side}</div>` : nothing}
      ${phone && this.threadOpen && !replay ? html`<div class="scrim" @click=${this.closeThread}></div>${this.threadPanel('sheet')}` : nothing}
      ${phone && this.nowOpen && !placed && !replay ? html`<div class="scrim" @click=${() => { this.nowOpen = false; this.requestUpdate(); }}></div>${this.now('sheet')}` : nothing}
      ${voiced ? html`<div class="sveil" @click=${this.closeOverlay}></div>${this.stageVoice()}` : nothing}
      ${fan ? html`<div class="sscenes" role="group" aria-label=${tr('Autour de la sphère')}>
        <mp-nexus-compass .states=${this.hass?.states ?? {}} .standing=${this.standing} .scenes=${this.appearance.showScenes === false ? undefined : fan} .peeking=${this.peeked} .label=${(id: string, room?: string) => this.name(id, room)} .send=${(domain: string, service: string, data: Record<string, unknown>) => this.call(domain, service, data)}
          .wide=${this.clientWidth} .high=${this.clientHeight} .phone=${phone} .still=${still} .muted=${this.mediaReadOnlyGuest} .solo=${this.barred} .unit=${this.hass?.config?.unit_system?.temperature ?? '°C'} .hint=${this.compassSeen <= 3 ? tr('Touchez, ou glissez depuis la sphère') : ''} .anchors=${() => plan()?.anchors(0) ?? new Map()} .pass=${this.musicPass} .head=${this.headRoom} @compass-close=${close} @compass-done=${this.compassDone} @compass-music=${this.compassMusic} @compass-look=${(e: CustomEvent<CompassLook>) => { this.looked = e.detail; this.requestUpdate(); }} @fan-run=${this.runScene}
          @compass-scenes=${(e: CustomEvent<boolean>) => { if (this.scenic !== e.detail) { this.scenic = e.detail; this.requestUpdate(); } }} @compass-foresee=${(e: CustomEvent<SceneTarget[] | undefined>) => { this.poured = e.detail; this.requestUpdate(); }} @compass-glow=${(e: CustomEvent<{ ids: string[]; rgb: string }>) => plan()?.playScene(e.detail.ids, `rgb(${e.detail.rgb})`)}></mp-nexus-compass>
        ${!this.scenic ? nothing : fan.items.length ? html`<mp-nexus-fan .items=${fan.items} .chosen=${fan.chosen} .tag=${phone && this.clientHeight < 620 ? '' : fan.tag} .peeking=${this.peeked} .reach=${reachX} .rise=${rise} .phone=${phone} .still=${still} @fan-run=${this.runScene} @fan-void=${close} @fan-peek=${this.peekScene}></mp-nexus-fan><p class="tip" role="status">${this.peeked ? this.foresight(this.peeked) ? tr('Aperçu : rien n’est encore commandé') : tr('Les pièces concernées') : tr('Restez appuyé sur une scène pour la voir')}</p>` : html`<button class="first" @click=${() => { close(); this.scenesOpen = true; }}>${mpIcon('sparkle', 24)}${tr('Créer une scène')}</button>`}
        <button class="talk" aria-label=${tr('Parler à Nexus')} @click=${() => { close(); this.openVoice(); }}>${mpIcon('mic', 20)}<span>${tr('Parler')}</span></button>${this.scenic ? html`<button class="set" aria-label=${tr('Gérer les scènes')} @click=${() => { close(); this.scenesOpen = true; }}>${mpIcon('sliders', 20)}<span>${tr('Régler')}</span></button>` : html`<button class="set" aria-label=${tr('Rechercher')} @click=${() => { close(); this.openOverlay('search'); }}>${mpIcon('search', 20)}<span>${tr('Écrire')}</span></button>`}</div>` : nothing}
      ${reply?.name && reply.confirmed ? html`<div class="swaves" aria-hidden="true" style=${`--hue:${reply.hue}`}>${[0, 1, 2, 3].map(i => html`<i style=${`--i:${i}`}></i>`)}</div>` : nothing}
      ${reply?.name && reply.confirmed ? html`<div class="sreply" role="status"><b class="serif">${reply.undone ? tr('Comme avant') : reply.night ? tr('Bonne nuit') : reply.name}</b><small>${reply.undone ? nothing : html`<span>${reply.words || this.replyWords() || tr('C’est fait')}</span>${Object.keys(asBefore(reply.before, reply.ids)).length ? html`<button @click=${this.undoReply}>${tr('Annuler#undo')}</button>` : nothing}`}</small>${next.length ? html`<div class="after"><span>${tr('Et aussi :')}</span>${next.map(step => html`<button @click=${() => this.takeNext(step)}>${this.nextWords(step)[0]}</button>`)}</div>` : nothing}</div>` : nothing}
      ${this.dial ? html`<div class="sreply dial" role="status"><b class="serif">${Math.round(this.dial.level)} %</b><small>${this.dial.room || tr('Toutes les lumières allumées')}</small></div>` : this.dialNote ? html`<div class="sreply dial" role="status"><small>${this.dialNote}</small></div>` : nothing}
      <div class="sbar" role="group" aria-label=${tr('Ambiance du plan')}>${this.sphereRing(phone)}${this.layout === 'desk' ? html`${ring}<div>${left.map((m, i) => mode(m, left.length - 1 - i))}</div>
        ${orb()}
        <div>${right.map((m, i) => mode(m, i))}${beside.map((m, i) => mode(m, right.length + i))}${history}</div>`
        : html`<mp-nexus-arc .step=${step} .gap=${first - step / 2} .curve=${curve} .still=${still} .shown=${replay ? offered.length : [...main, ...more].indexOf(this.shownLayer)}>${[...main, ...more].map(m => mode(m))}${history}${orb('orb')}</mp-nexus-arc>`}</div>
      ${spot && sky!.body!.seen > .3 && !replay && !aside && !this.stageMenu && !this.nowOpen && !this.threadOpen && (fore || this.forecaster) ? html`<button data-on-house class="ssun" style=${`left:${spot.x.toFixed(1)}px;top:${spot.y.toFixed(1)}px`} aria-label=${fore ? tr('Changer l’heure des prévisions') : tr('Voir les prévisions')} title=${fore ? nothing : tr('Voir les prévisions')} tabindex=${fore ? -1 : 0} ?data-held=${!!fore} @click=${this.openForecast} @pointerdown=${this.sunHold} @pointermove=${this.sunHold}></button>` : nothing}
      ${this.resting ? nothing : html`<mp-nexus-hold .head=${phone && this.clientWidth < this.clientHeight ? this.headRoom : 0} .states=${this.hass?.states ?? {}} .rooms=${this.holdRooms} .free=${this.canHold} .roomAt=${this.holdKey} ?muted=${this.mediaReadOnlyGuest} ?still=${still} @hold-open=${() => this.lessons.learnt('press')} @hold-glow=${(e: CustomEvent<{ ids: string[]; rgb: string }>) => plan()?.playScene(e.detail.ids, `rgb(${e.detail.rgb})`)} @hold-choose=${(e: CustomEvent<HoldPick>) => void this.openOn(e.detail.kind, [e.detail.key])} @hold-flip=${this.holdFlip} @hold-set=${this.holdSet} @hold-slide=${this.holdSlide} @hold-end=${this.holdEnd}></mp-nexus-hold>
      <mp-nexus-guide ?still=${still} .lessons=${this.lessons} .free=${this.lessonFree} .orb=${() => this.renderRoot.querySelector('.sorb')} .room=${this.lessonRoom} .compass=${() => this.stageMenu === 'scenes' ? this.compass : null}></mp-nexus-guide>`}
      ${fore && foreNow ? html`<footer class="sday glass sfore"><mp-nexus-forecast .hours=${fore} .at=${at.getTime()} .up=${(t: number) => this.sunNow(t)?.elevation ?? 0} .words=${`${new Intl.DateTimeFormat(locale(), { weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(at)}, ${this.foreWords(foreNow)}`} ?phone=${phone} ?inches=${this.forecaster?.attributes.precipitation_unit === 'in'} @mp-forecast-at=${this.askHour}></mp-nexus-forecast><button class="fx" aria-label=${tr('Revenir à maintenant')} title=${tr('Revenir à maintenant')} @click=${this.closeForecast}>${mpIcon('close', 20)}</button></footer>` : nothing}
      ${replay ? html`<footer class="sday glass"><mp-nexus-day .day=${replay.day} .at=${replay.at} .names=${this.replayName} @mp-day-at=${(e: CustomEvent<number>) => { replay.at = e.detail; this.requestUpdate(); }}></mp-nexus-day></footer>` : nothing}
    </main>`;
  }
  private fullPlan(live: string) {
    const placed = this.room ? this.find(this.room) : undefined, floors = this.plan?.floors.length ?? 0;
    const replay = typeof this.replay === 'object' ? this.replay : undefined;
    const replayHass = replay && this.hass ? { ...this.hass, states: replayStates(replay.rows, replay.at) } : undefined;
    // In the past the photo takes the night of that hour; without the sun in the history it stays as it is.
    const dusk = replay ? duskAt(replay.rows['sun.sun'], replay.at) : undefined, background = dusk === undefined ? live : this.photo(dusk > .5);
    const weather = replay ? Object.values(replayHass!.states).find(s => s.entity_id.startsWith('weather.')) : this.weatherNow, scenes = replay ? nothing : this.planScenes();
    return html`<div class="full" role="dialog" aria-modal="true" aria-label=${tr('Plan 3D')} ?data-replay=${!!replay} ?data-scenes=${scenes !== nothing}>
      ${replay ? html`<div class="backdrop" style=${background}></div>` : nothing}${this.sky(weather, dusk, !replay && this.relit)}
      <div class="fplan" ?inert=${!!replay}>${this.viewer({ key: 'full', hass: replayHass })}</div>
      <div class="ftop"><div><div class="lbl">${[this.projectName, floors > 1 ? tr('{n} niveau|{n} niveaux', { n: floors }) : ''].filter(Boolean).join(' · ')}</div><div class="serif" style="font-size:24px">${tr('Plan 3D')}</div></div>${this.replay ? nothing : this.houseButtons()}
        <button class="ib" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${() => { this.stopReplay(); this.full = false; }}>${mpIcon('close', 18)}</button></div>
      ${placed && !replay ? html`<section class="fcard panel glass">${this.roomCard(placed, 'float')}</section>` : nothing}
      <div class="fbot">${replay ? html`<div class="replay panel glass"><b>${tr('Historique du plan')} · ${new Intl.DateTimeFormat(locale(), { dateStyle: 'short', timeStyle: 'short' }).format(replay.at)}</b><small>${tr('Lecture seule · seuls les états enregistrés sont affichés.')}</small><mp-nexus-day .day=${replay.day} .at=${replay.at} .names=${this.replayName} @mp-day-at=${(e: CustomEvent<number>) => { replay.at = e.detail; this.requestUpdate(); }}></mp-nexus-day><div class="replay-foot">${this.layerButtons()}<button class="pill" @click=${() => this.stopReplay()}>${tr('Retour au direct')}</button></div></div>` : html`${scenes}${this.layerButtons()}<div class="replay-actions">${this.replay === 'loading' ? tr('Chargement…') : this.replay === 'error' ? tr('Historique indisponible.') : this.replay === 'too-many' ? tr('Trop d’équipements sur ce plan pour revoir son historique.') : nothing} <button class="pill" ?disabled=${this.replay === 'loading'} @click=${() => void this.startReplay()}>${tr('Revoir les dernières 24 h')}</button></div>`}</div>
    </div>`;
  }

  private replayName = (id: string) => this.name(id);
  private photo(night: boolean) {
    const a = this.appearance, source = wallpaperSource(a, this.hass, night, () => this.requestUpdate());
    return `background-image:${cssImage(source)};background-position:${a.backgroundPosition ?? libraryWallpaper(activeWallpaper(a, night))?.position ?? 'right'} center`;
  }
  render() {
    if (!this.online) return this.link.status();
    this.greet();
    const a = this.appearance;
    // The home page of the hologram plays its history on the page itself: photo, night and weather follow.
    const replay = this.onStage && typeof this.replay === 'object' ? this.replay : undefined, dusk = replay ? duskAt(replay.rows['sun.sun'], replay.at) : undefined;
    const asked = this.onStage && !this.saving && !this.full && !replay ? this.sunAsked : undefined, askedSun = asked === undefined ? undefined : this.sunNow(asked);
    const night = askedSun ? askedSun.elevation < -.83 : dusk === undefined ? isNight(this.hass?.states) : dusk > .5, background = this.photo(night);
    // The living house takes the page of the hologram as it is; from anywhere else, or over a window left open, it brings its own.
    const living = this.saving && this.saverContent === 'house';
    this.resting = living && this.onStage && !this.full && !this.musicFor && !this.scenesOpen && !this.detail && (!this.overlay || this.overlay === 'voice') && !(this.layout === 'phone' && (this.sub || this.roomAll || this.nowOpen));
    const sun = (this.appearance.planStyle === 'hologram' && !!this.plan && !this.saving || living) && a.photoWeather !== false ? this.sunNow(replay?.at ?? asked ?? Date.now()) : undefined, photoName = activeWallpaper(a, night) ?? (a.backgroundUrl ? undefined : DEFAULT_WALLPAPER);
    const weather = replay ? Object.entries(replay.rows).filter(([id]) => id.startsWith('weather.')).map(([id, rows]) => replayStates({ [id]: rows }, replay.at)[id])[0] : this.foreWeather ?? this.weatherNow;
    const big = this.layout !== 'phone', placed = this.room ? this.find(this.room) : undefined;
    const sub = this.sub ? this.subPanel() : undefined, stage = this.onStage && !(sub && !big);
    // A room of the plan without a zone of Home Assistant opens here, on the page of rooms.
    const sheet = this.kind === 'rooms' && placed && !this.areaPath(placed.room.areaId) ? placed : undefined;
    const main = sub && !big ? sub : this.kind === 'home' ? this.homeMain() : this.kind === 'lights' ? this.lightsMain() : sheet ? this.roomSheet(sheet.room.name, roomEntityIds(sheet.room).filter(id => this.state(id)), sheet, () => { this.room = ''; }, `room:${sheet.room.id}`) : this.kind === 'rooms' ? this.roomsMain()
      : this.kind === 'area' ? this.areaMain() : this.kind === 'media' ? this.mediaMain() : this.kind === 'plus' ? this.plusMain()
        : this.kind === 'info' ? this.infoMain() : this.inventoryMain();
    // On a big screen the home page keeps its plan in the middle: beside it, the room opened or what is going on.
    const style = this.kind === 'home' ? this.homeLayout.style : undefined;
    const side = !big ? nothing : sub ?? (!style ? this.plan ? this.planPanel() : nothing
      : placed ? html`<section class="side panel card glass">${this.roomCard(placed, 'side')}</section>`
      : style === 'activite' ? this.folded ? nothing : html`<section class="side panel card glass"><div class="body">${this.activityPlayer()}</div></section>`
      : this.now());
    this.style.setProperty('--noon', String(sun && this.relit ? Math.min(1, Math.max(0, (sun.elevation + 3) / 16)) : 0));
    const scenery = html`<div class="backdrop" style=${background}></div>${sun ? html`<mp-nexus-daylight class="backdrop" .src=${wallpaperSource(a, this.hass, night, () => this.requestUpdate())} .name=${photoName ?? ''} .position=${a.backgroundPosition ?? libraryWallpaper(photoName)?.position ?? 'right'} .sun=${sun} .spot=${this.photoSpot} .air=${skyAir(weather)} @mp-daylight=${(e: CustomEvent<boolean>) => { this.relit = e.detail; this.requestUpdate(); }}></mp-nexus-daylight>` : nothing}<div class=${`shade ${stage || living ? 'light' : ''}`} style=${`opacity:${stage || living ? Math.min(1, .45 + (a.backgroundDim ?? .44)) * (sun && this.relit ? 1 - .5 * Math.min(1, Math.max(0, (sun.elevation + 3) / 16)) : 1) : Math.min(1, (a.backgroundDim ?? .44) + .4)}`}></div>${(this.saving || this.full) && !living ? nothing : this.sky(weather, dusk, !!sun && this.relit)}`;
    return html`${living && !this.resting ? html`<div class="backdrop" style=${background}></div>` : scenery}
      ${stage ? this.stageHome(weather) : html`<div class="app" data-home=${style ?? nothing} ?data-wide=${side === nothing} ?data-panel=${!!sub || !!placed}>${this.layout === 'desk' ? this.navigationBar() : nothing}${main}${side}
        ${style === 'maison' && (this.layout === 'desk' || this.layout === 'rail') ? html`<section class="home-shelf">${this.favoritesRow()}</section>` : nothing}
        ${this.layout !== 'desk' ? this.navigationBar() : nothing}</div>`}
      ${!big && placed && !this.full && style && (stage ? typeof this.replay !== 'object' && this.roomAll === placed.room.id : style !== 'immersion') ? html`<div class="scrim" @click=${() => { this.room = ''; }}></div><section class="sheet panel">${this.roomCard(placed, 'sheet')}</section>` : nothing}
      ${this.full && this.plan ? this.fullPlan(background) : nothing}
      ${this.musicFor && !this.saving ? this.musicPage() : nothing}
      ${stage && placed && this.remoteFor && this.state(this.remoteFor) && !this.saving && !this.musicFor ? this.remotePage() : nothing}
      ${this.overlay && !(this.saving && this.overlay === 'voice') && !this.stageVoiced ? this.overlayPanel() : nothing}
      ${this.scenesOpen && this.hass ? html`<mp-nexus-scenes .hass=${this.hass} @mp-scenes-close=${() => { this.scenesOpen = false; }}></mp-nexus-scenes>` : nothing}
      ${this.saving ? this.screensaver(background, scenery, weather) : nothing}
      ${this.saving && this.overlay === 'voice' ? html`<section class="svoice panel glass" role="dialog" aria-label="Nexus" @pointerdown=${(e: Event) => e.stopPropagation()}>${this.voicePanel()}</section>` : nothing}
      ${this.commands.render()}
      ${this.detail && this.hass ? html`<mp-glass-detail .room=${this.placeOf(this.detail)?.room} .palette=${this.palette} .hass=${this.hass} .entity=${this.detail} @mp-glass-detail-close=${() => { this.detail = ''; }}></mp-glass-detail>` : nothing}`;
  }
}

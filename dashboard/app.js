import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as TWEEN from '@tweenjs/tween.js';

console.log("📡 BEACON SYSTEM: CORE LOGIC INITIALIZED.");

// ===========================================================================
// Opening index.html straight from disk cannot load missions.json (browsers
// block fetch() on file://). Explain how to serve it instead of failing.
// ===========================================================================
// (The visible warning itself is shown by a classic script in index.html,
// because module scripts like this one are blocked entirely on file://.)
if (location.protocol === 'file:') throw new Error("Dashboard must be served over HTTP (see on-screen instructions).");

// ===========================================================================
// Cloud configuration
// Priority: dashboard/config.js (git-ignored) -> settings saved in this browser.
// Nothing is hard-coded here; see config.example.js.
// ===========================================================================
const CLOUD_STORAGE_KEY = 'beacon_cloud_config';
let fileConfig = {};
try { fileConfig = (await import('./config.js')).default || {}; } catch { /* optional file */ }

function readSavedCloud() {
    try { return JSON.parse(localStorage.getItem(CLOUD_STORAGE_KEY) || 'null') || {}; } catch { return {}; }
}
const savedCloud = readSavedCloud();
const SUPABASE_URL = fileConfig.SUPABASE_URL || savedCloud.url || '';
const SUPABASE_ANON_KEY = fileConfig.SUPABASE_ANON_KEY || savedCloud.key || '';
const cloudConfigured = /^https:\/\/.+/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 10 && !SUPABASE_URL.includes('your-project');

// --- Mission Logic (CANONICAL: loaded from ../missions.json) ---
// The dashboard never hardcodes missions. missions.json (repo root) governs the
// firmware examples, wiring guides and docs too. Edit missions there, never here.
let MISSIONS = [];
let CAMPAIGN = null;

function buildMissionDocs(m) {
    const kw = (m.concept.keywords || []).map(k => `<code>${esc(k)}</code>`).join(', ');
    const repo = `https://github.com/SanketSalviNITK/LastBeacon_IoT_Platform/tree/main/library/examples/${encodeURIComponent(m.exampleSketch)}`;
    let html = `<strong>${esc(m.concept.title)}</strong><br>${esc(m.concept.summary)}<br><br>`;
    html += `<strong>Key APIs / concepts:</strong> ${kw}<br><br>`;
    html += `<strong>Subsystem restored:</strong> ${esc(m.subsystem.name)} &mdash; ${esc(m.subsystem.lightsUp)}<br><br>`;
    html += `<strong>Success:</strong> ${esc(m.narrative.successCriteria)}`;
    if (m.completion.telemetryKeys && m.completion.telemetryKeys.length) {
        html += `<br><br><strong>Telemetry:</strong> <code>${m.completion.telemetryKeys.map(esc).join('</code>, <code>')}</code>`;
    }
    html += `<br><br><a href='${repo}' target='_blank' rel='noopener' class='source-link'>&gt; VIEW MISSION SOURCE (File &rarr; Examples &rarr; BeaconAria &rarr; ${esc(m.exampleSketch)})</a>`;
    return html;
}

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

try {
    const res = await fetch(new URL('../missions.json', import.meta.url));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contract = await res.json();
    CAMPAIGN = contract.campaign;
    MISSIONS = contract.missions
        .slice()
        .sort((a, b) => a.order - b.order)
        .map(m => ({
            id: m.id,
            title: m.codename,
            desc: m.concept.summary,
            lore: m.narrative.hook,
            objective: m.narrative.objective,
            ariaLine: m.narrative.ariaLine,
            successCriteria: m.narrative.successCriteria,
            subsystem: m.subsystem,
            telemetryKeys: m.completion.telemetryKeys || [],
            exampleSketch: m.exampleSketch,
            concept: m.concept,
            docs: buildMissionDocs(m),
            challenge: () => m.narrative.objective
        }));
    console.log(`BEACON: Loaded ${MISSIONS.length} canonical missions from missions.json`);
} catch (err) {
    console.error("FATAL: could not load missions.json", err);
    showNotice("Mission contract (missions.json) failed to load. Serve the repository root over HTTP and keep missions.json one level above /dashboard.", 'error', 0);
}
const TOTAL = () => MISSIONS.length || 7;

// --- Configuration & Constants ---
const COLORS = { cyan: 0x00ffcc, blue: 0x0066ff, obsidian: 0x0a192f, bg: 0x050505 };
const TEAM_NAMES_POOL = ["Vajra Vanguard", "Agni Archers", "Marut Warriors", "Gaja Guardians", "Trishul Titans", "Rudra Raiders", "Surya Sentinels", "Chandra Charioteers", "Naga Knights", "Garuda Gliders", "Indra Interceptors", "Vayu Voyagers", "Yama Yantras", "Varuna Vikings", "Soma Strykers", "Kalki Kalas", "Bhairav Battalion", "Shakti Squad", "Brahma Bots", "Vishnu Victors", "Shiva Shrapnels", "Dhruva Drifters", "Nakshatra Navigators", "Akasha Aviators", "Prithvi Pioneers", "Jala Jets", "Tejas Troopers", "Vyom Veterans", "Agastya Alchemists", "Markandeya Mavericks"];
const ARIA_MESSAGES = ["Thermal Core Stable", "Sector 7 Intruder Detected", "Pressure Valve Optimized", "Manual Override Engaged", "Atmosphere Stabilization at 85%", "Radar Calibration Pending", "Beacon Pulse Detected", "Power Grid Synchronized", "Security Breach in Sector 4", "Oxygen Recirculation Active", "Magnetic Field Verified", "Quantum Link established"];
const PROGRESS_COLORS = [0xff3300, 0xff6600, 0xff9900, 0xffcc00, 0x33ff00, 0x00ffcc, 0x00ccff, 0xffffff];
const HOST_STORAGE_KEY = 'beacon_host_session';

// A team's key is what students type into TEAM_KEY in their sketch: "Vajra Vanguard" -> "VAJRA_VANGUARD".
// Matching is exact on this normalized form (no more fuzzy substring matches).
const teamKeyOf = (s) => String(s || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const clampProgress = (p) => Math.max(0, Math.min(TOTAL(), Number.isFinite(+p) ? Math.floor(+p) : 0));
// Reports outside 0..TOTAL (e.g. the legacy "77" authorization sentinel) are rejected, never clamped:
// clamping 77 to 7 would fire the beacon without the instructor's authorization.
const isValidProgress = (p) => Number.isInteger(+p) && +p >= 0 && +p <= TOTAL();

// --- State ---
let teams = [], scene, camera, renderer, labelRenderer, composer, controls;
let tower, island, sea, beacon, particles, finalBeam, currentTeam = null;
let sessionCode = null, isHost = false, myTeamId = null, studentName = null;
let backend = null;
const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
let audioContext;
let muted = false;

// --- Helpers ---
const playSound = (f, t, d, v = 0.1) => { if (!audioContext || muted) return; const o = audioContext.createOscillator(), g = audioContext.createGain(); o.type = t; o.frequency.setValueAtTime(f, audioContext.currentTime); g.gain.setValueAtTime(v, audioContext.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + d); o.connect(g); g.connect(audioContext.destination); o.start(); o.stop(audioContext.currentTime + d); };

// A.R.I.A. voice: at most one line playing and one waiting, so a room of 30
// teams does not produce a pile-up of overlapping voices.
let speechQueued = 0;
const speak = (t, { priority = false } = {}) => {
    if (muted || !('speechSynthesis' in window)) return;
    if (priority) { window.speechSynthesis.cancel(); speechQueued = 0; }
    if (speechQueued >= 2) return;
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 0.9; u.pitch = 0.5;
    speechQueued++;
    u.onend = u.onerror = () => { speechQueued = Math.max(0, speechQueued - 1); };
    window.speechSynthesis.speak(u);
};

function showNotice(text, kind = 'info', ms = 5000) {
    const host = document.getElementById('notice-stack');
    if (!host) { console.warn(text); return; }
    const n = document.createElement('div');
    n.className = `notice ${kind}`;
    n.textContent = text;
    n.onclick = () => n.remove();
    host.appendChild(n);
    if (ms) setTimeout(() => n.remove(), ms);
}

function ariaLog(text, cls = '') {
    const log = document.getElementById('log-content');
    if (!log) return;
    const entry = document.createElement('div');
    entry.className = `log-entry ${cls}`;
    entry.textContent = `> ${text}`;
    log.prepend(entry);
    while (log.children.length > 6) log.removeChild(log.lastChild);
}

function intelLog(teamKey, html, time = new Date()) {
    const logContainer = document.getElementById('intel-log');
    if (!logContainer) return;
    const entry = document.createElement('div');
    entry.className = 'log-entry hardware';
    entry.innerHTML = `<span class="system">[${time.toLocaleTimeString()}]</span> 📡 <strong>${esc(teamKey)}</strong>: ${html}`;
    logContainer.prepend(entry);
    document.getElementById('intel-last-sync').innerText = time.toLocaleTimeString();
    if (logContainer.children.length > 100) logContainer.removeChild(logContainer.lastChild);
}

const findTeamByKey = (key) => teams.find(t => t.key === teamKeyOf(key));

// ===========================================================================
// Backends: one interface, two implementations.
//   SupabaseBackend - real classroom sessions (teams persisted in the database)
//   DemoBackend     - offline simulation for rehearsals, testing and screenshots
// ===========================================================================
class SupabaseBackend {
    constructor(client) { this.db = client; this.channel = null; this.isDemo = false; }

    async createSession() {
        for (let attempt = 0; attempt < 5; attempt++) {
            const code = Math.floor(1000 + Math.random() * 9000).toString();
            const { error } = await this.db.from('sessions').insert([{ host_id: code, status: 'active' }]);
            if (!error) return code;
            if (error.code !== '23505') throw error; // 23505 = code already taken, try another
        }
        throw new Error("Could not allocate a free host ID");
    }

    async sessionExists(code) {
        const { data, error } = await this.db.from('sessions').select('host_id').eq('host_id', code).eq('status', 'active');
        return !error && data && data.length > 0;
    }

    async saveTeams(code, list) {
        const rows = list.map(t => ({ team_key: t.key, session_id: code, progress: t.progress, display_name: t.name, authorized: !!t.authorized }));
        const { error } = await this.db.from('teams').upsert(rows, { onConflict: 'team_key,session_id' });
        if (error) throw error;
    }

    async loadTeams(code) {
        const { data, error } = await this.db.from('teams').select('*').eq('session_id', code).order('team_key');
        if (error) throw error;
        return (data || []).map((r, i) => ({ id: i, key: r.team_key, name: r.display_name || r.team_key, progress: clampProgress(r.progress), authorized: !!r.authorized, claimed: false }));
    }

    async reportProgress(code, key, progress) {
        // Only ever moves forward; the device's own cloud write may already have landed.
        const { error } = await this.db.from('teams').update({ progress }).eq('session_id', code).eq('team_key', key).lt('progress', progress);
        if (error) console.warn("Progress write failed", error);
    }

    async authorize(code, key) {
        const { data, error } = await this.db.from('teams').update({ authorized: true }).eq('session_id', code).eq('team_key', key).select();
        if (error) throw error;
        if (!data || data.length === 0) throw new Error(`No team row for ${key}. Did the host start this session?`);
    }

    async exportLogs(code) {
        const { data, error } = await this.db.from('sync_logs').select('*').eq('session_id', code).order('created_at');
        if (error) throw error;
        return data || [];
    }

    async purge(code) {
        const a = await this.db.from('sync_logs').delete().eq('session_id', code);
        const b = await this.db.from('teams').update({ progress: 0, authorized: false }).eq('session_id', code);
        if (a.error || b.error) throw (a.error || b.error);
    }

    subscribe(code, h) {
        if (this.channel) this.db.removeChannel(this.channel);
        this.channel = this.db.channel(`session_${code}`, { config: { broadcast: { self: false } } });
        this.channel
            .on('broadcast', { event: 'progress_update' }, ({ payload }) => h.onProgress(payload.key, payload.progress))
            .on('broadcast', { event: 'claim_team' }, ({ payload }) => h.onClaim(payload.key, payload.studentName))
            .on('broadcast', { event: 'request_state' }, () => h.onStateRequest())
            .on('broadcast', { event: 'team_state' }, ({ payload }) => h.onTeamState(payload.teams))
            // '*' catches the INSERT of a device's first upsert as well as later UPDATEs.
            .on('postgres_changes', { event: '*', schema: 'public', table: 'teams', filter: `session_id=eq.${code}` }, ({ new: row }) => {
                if (row && row.team_key) h.onTeamRow(row);
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sync_logs', filter: `session_id=eq.${code}` }, ({ new: row }) => h.onLog(row))
            .subscribe((status) => { if (status === 'SUBSCRIBED') h.onReady?.(); });
    }

    send(event, payload) { this.channel?.send({ type: 'broadcast', event, payload }); }
}

class DemoBackend {
    constructor() { this.isDemo = true; this.h = null; this.timer = null; }
    async createSession() { return 'DEMO'; }
    async sessionExists(code) { return code === 'DEMO'; }
    async saveTeams() {}
    async loadTeams() { return []; }
    async reportProgress() {}
    async authorize(code, key) {
        // Simulated hardware: the team's board fires a few seconds after authorization.
        setTimeout(() => this.h?.onTeamRow({ team_key: key, progress: 7, authorized: true }), 3000);
    }
    async exportLogs() { return this.logs || []; }
    async purge() { this.logs = []; }
    subscribe(code, h) {
        this.h = h; this.logs = [];
        setTimeout(() => h.onReady?.(), 50);
        clearInterval(this.timer);
        this.timer = setInterval(() => this.tick(), 2500);
    }
    send() {}
    tick() {
        // Advance a random unfinished team, as a classroom would.
        const open = teams.filter(t => t.progress < TOTAL() - 1);
        if (open.length === 0) return;
        const t = open[Math.floor(Math.random() * open.length)];
        const next = t.progress + 1;
        const now = new Date().toISOString();
        this.logs.push({ team_key: t.key, session_id: 'DEMO', mission_id: next, data_payload: null, created_at: now });
        this.h.onTeamRow({ team_key: t.key, progress: next });
        this.h.onLog({ team_key: t.key, mission_id: next, created_at: now, data_payload: null });
        if (next >= 5) {
            const payload = next === 5 ? { DIST: +(5 + Math.random() * 20).toFixed(1) } : { TEMP: +(24 + Math.random() * 6).toFixed(1), HUM: +(45 + Math.random() * 20).toFixed(1) };
            this.logs.push({ team_key: t.key, session_id: 'DEMO', mission_id: next, data_payload: payload, created_at: now });
            this.h.onLog({ team_key: t.key, mission_id: next, created_at: now, data_payload: payload });
        }
    }
}

async function getBackend() {
    if (backend && !backend.isDemo) return backend;
    if (!cloudConfigured) throw new Error("Cloud not configured");
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
    backend = new SupabaseBackend(createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
    return backend;
}

// Shared realtime handlers for host and students.
function realtimeHandlers({ onReady } = {}) {
    return {
        onReady,
        onProgress: (key, p) => { const t = findTeamByKey(key); if (t) updateLocalProgress(t, p); },
        onClaim: (key, name) => {
            const t = findTeamByKey(key);
            if (!t) return;
            t.claimed = true;
            t.participants = t.participants || [];
            if (name && !t.participants.includes(name)) t.participants.push(name);
            updateTeamSelector(teams);
            if (scene) renderTeamList();
            if (isHost) saveHostState();
        },
        onStateRequest: () => {
            if (isHost) backend.send('team_state', { teams: teams.map(({ key, claimed, participants }) => ({ key, claimed, participants })) });
        },
        onTeamState: (list) => {
            (list || []).forEach(s => { const t = findTeamByKey(s.key); if (t) { t.claimed = s.claimed; t.participants = s.participants; } });
            updateTeamSelector(teams);
            if (scene) renderTeamList();
        },
        onTeamRow: (row) => {
            const t = findTeamByKey(row.team_key);
            if (!t) { console.warn(`Ignoring update for unknown team key ${row.team_key}`); return; }
            if (row.authorized && !t.authorized) { t.authorized = true; if (scene) renderTeamList(); }
            const before = t.progress;
            updateLocalProgress(t, row.progress);
            if (t.progress > before) intelLog(t.key, `☁️ Cloud relay: mission ${t.progress} complete.`);
        },
        onLog: (row) => {
            const time = new Date(row.created_at || Date.now());
            let content = `MISSION ${esc(row.mission_id)} LOGGED.`;
            if (row.data_payload) {
                const metrics = Object.entries(row.data_payload).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' | ');
                content = `TELEMETRY: <span class="alert">${metrics}</span>`;
            }
            intelLog(row.team_key, content, time);
        }
    };
}

// ===========================================================================
// Setup screen
// ===========================================================================
const $ = (id) => document.getElementById(id);

function showCloudPanel(message) {
    $('setup-main').classList.add('hidden');
    $('cloud-config').classList.remove('hidden');
    $('cloud-url-input').value = SUPABASE_URL;
    $('cloud-key-input').value = SUPABASE_ANON_KEY;
    if (message) $('cloud-config-msg').textContent = message;
}

if (!cloudConfigured) {
    $('cloud-status').innerHTML = `⚠ Cloud not configured. <a href="#" id="open-cloud-config">Set it up</a> or try <strong>Demo mode</strong>.`;
    $('open-cloud-config').onclick = (e) => { e.preventDefault(); showCloudPanel(); };
} else {
    $('cloud-status').innerHTML = `☁ Cloud: ${esc(new URL(SUPABASE_URL).host)} · <a href="#" id="open-cloud-config">change</a>`;
    $('open-cloud-config').onclick = (e) => { e.preventDefault(); showCloudPanel(); };
}

$('save-cloud-btn').onclick = () => {
    const url = $('cloud-url-input').value.trim().replace(/\/+$/, '');
    const key = $('cloud-key-input').value.trim();
    if (!/^https:\/\/.+/.test(url) || key.length < 10) {
        $('cloud-config-msg').textContent = "Enter the Project URL (https://...supabase.co) and the anon/publishable key from Supabase → Settings → API.";
        return;
    }
    localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify({ url, key }));
    location.reload();
};
$('cancel-cloud-btn').onclick = () => {
    $('cloud-config').classList.add('hidden');
    $('setup-main').classList.remove('hidden');
};

$('host-mode-btn').onclick = () => {
    if (!cloudConfigured) { showCloudPanel("Hosting a live session needs a Supabase project. Use Demo mode to try the dashboard without one."); return; }
    $('setup-main').classList.add('hidden');
    $('host-config').classList.remove('hidden');
};

$('join-mode-btn').onclick = () => {
    if (!cloudConfigured) { showCloudPanel("Joining a live session needs the same Supabase settings as your facilitator."); return; }
    $('setup-main').classList.add('hidden');
    $('join-config').classList.remove('hidden');
};

document.querySelectorAll('.back-btn').forEach(b => b.onclick = () => {
    ['host-config', 'join-config', 'cloud-config'].forEach(id => $(id).classList.add('hidden'));
    $('setup-main').classList.remove('hidden');
});

$('generate-session-btn').onclick = async () => {
    const btn = $('generate-session-btn');
    btn.disabled = true; btn.innerText = "ALLOCATING CHANNEL...";
    try {
        const be = await getBackend();
        sessionCode = await be.createSession();
        $('new-host-id').innerText = sessionCode;
        btn.classList.add('hidden');
        $('session-active-zone').classList.remove('hidden');
        unlockAudio();
        speak(`Host ID ${sessionCode} generated. Commanders are authorized.`);
    } catch (error) {
        console.error("Session creation error:", error);
        showNotice(`Uplink failed: ${error.message || error}. Check the Supabase URL/key and that schema.sql has been run.`, 'error', 9000);
        btn.disabled = false; btn.innerText = "GENERATE NEW HOST ID";
    }
};

$('start-host-btn').onclick = async () => {
    const count = Math.max(1, Math.min(30, parseInt($('team-count').value) || 5));
    const shuffled = [...TEAM_NAMES_POOL].sort(() => 0.5 - Math.random());
    const list = shuffled.slice(0, count).sort().map((name, i) => ({ id: i, name, key: teamKeyOf(name), progress: 0, claimed: false, authorized: false }));
    try {
        await backend.saveTeams(sessionCode, list);
    } catch (error) {
        showNotice(`Could not save teams: ${error.message}. Run supabase/schema.sql (it adds the display_name and authorized columns).`, 'error', 10000);
        return;
    }
    startHosting(list);
};

function startHosting(list) {
    isHost = true;
    teams = list;
    saveHostState();
    initDashboard(teams);
    backend.subscribe(sessionCode, realtimeHandlers());
    speak(`Initiating Global Sync for ${teams.length} beacon nodes.`);
}

function saveHostState() {
    if (!isHost || backend?.isDemo) return;
    localStorage.setItem(HOST_STORAGE_KEY, JSON.stringify({
        code: sessionCode,
        teams: teams.map(({ id, name, key, claimed, participants }) => ({ id, name, key, claimed, participants })),
        savedAt: Date.now()
    }));
}

// Host resume: a refresh no longer destroys the session.
const savedHost = (() => { try { return JSON.parse(localStorage.getItem(HOST_STORAGE_KEY) || 'null'); } catch { return null; } })();
if (savedHost && cloudConfigured && Date.now() - savedHost.savedAt < 24 * 3600 * 1000) {
    $('resume-host-btn').classList.remove('hidden');
    $('resume-host-btn').innerText = `↻ RESUME SESSION ${savedHost.code} (HOST)`;
}
$('resume-host-btn').onclick = async () => {
    try {
        const be = await getBackend();
        if (!(await be.sessionExists(savedHost.code))) throw new Error("Session no longer active");
        sessionCode = savedHost.code;
        const rows = await be.loadTeams(sessionCode);
        const local = new Map((savedHost.teams || []).map(t => [t.key, t]));
        rows.forEach(r => { const l = local.get(r.key); if (l) { r.claimed = l.claimed; r.participants = l.participants; } });
        unlockAudio();
        startHosting(rows);
        showNotice(`Session ${sessionCode} resumed with ${rows.length} teams.`, 'success');
    } catch (error) {
        showNotice(`Could not resume: ${error.message}`, 'error');
        localStorage.removeItem(HOST_STORAGE_KEY);
        $('resume-host-btn').classList.add('hidden');
    }
};

$('demo-mode-btn').onclick = () => {
    backend = new DemoBackend();
    sessionCode = 'DEMO';
    unlockAudio();
    const list = TEAM_NAMES_POOL.slice(0, 8).map((name, i) => ({ id: i, name, key: teamKeyOf(name), progress: 0, claimed: false, authorized: false }));
    startHosting(list);
    showNotice("Demo mode: teams advance automatically. No hardware or cloud needed.", 'info', 7000);
};

$('check-code-btn').onclick = async () => {
    const btn = $('check-code-btn');
    const code = $('session-code').value.trim();
    if (!/^\d{4}$/.test(code)) { showNotice("Enter the 4-digit Host Access Key shown on the projector.", 'error'); return; }
    const originalText = btn.innerText;
    btn.innerText = "AUTHENTICATING..."; btn.disabled = true;
    try {
        const be = await getBackend();
        if (!(await be.sessionExists(code))) throw new Error("WRONG KEY: no active session with that Host ID.");
        sessionCode = code;
        isHost = false;
        teams = await be.loadTeams(code);
        if (teams.length === 0) throw new Error("The host has not started this session yet. Try again in a moment.");
        unlockAudio();
        be.subscribe(code, realtimeHandlers({ onReady: () => be.send('request_state', {}) }));
        updateTeamSelector(teams);
        $('team-select-zone').classList.remove('hidden');
        btn.innerText = "SIGNAL ESTABLISHED";
        speak("Link verified. Select your signal node.");
    } catch (error) {
        speak("Access Denied.");
        showNotice(error.message || String(error), 'error');
        btn.innerText = originalText; btn.disabled = false;
    }
};

$('start-join-btn').onclick = () => {
    const sel = $('team-selector');
    const nameInput = $('student-name-input').value.trim();
    if (sel.value === "" || nameInput === "") { showNotice("Please provide your name(s) and select your team.", 'error'); return; }
    const team = findTeamByKey(sel.value);
    myTeamId = team.id;
    studentName = nameInput;
    localStorage.setItem(`beacon_team_${sessionCode}`, team.key);
    localStorage.setItem(`beacon_name_${sessionCode}`, studentName);
    backend.send('claim_team', { key: team.key, studentName });
    realtimeHandlers().onClaim(team.key, studentName);
    initDashboard(teams);
    speak(`Welcome to the Signal Corps, Commander ${studentName}. The fleet is counting on you.`);
};

function unlockAudio() {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
}

// ===========================================================================
// Certification exam (unchanged content; Phase 4 moves questions into missions.json)
// ===========================================================================
const CERT_QUESTIONS = [
    { q: "Which function reads the echo pulse duration from the HC-SR04 ultrasonic sensor?", a: ["analogRead()", "pulseIn()", "Serial.print()"], c: 1 },
    { q: "In aria.connectWiFi(ssid, pass), what does 'ssid' represent?", a: ["Your Auth Token", "Your WiFi Network Name", "Your Team ID"], c: 1 },
    { q: "To make an LED blink every 0.5 seconds, delay() should be?", a: ["50", "500", "5000"], c: 1 },
    { q: "Which protocol did we use for real-time dashboard updates?", a: ["HTTP Request", "Supabase Realtime", "USB Serial"], c: 1 },
    { q: "What is the standard baud rate for ESP8266 Serial communication?", a: ["9600", "115200", "1200"], c: 1 }
];

let currentQuestion = 0, examScore = 0;

function startExam() {
    currentQuestion = 0; examScore = 0;
    $('exam-modal').classList.remove('hidden');
    loadQuestion();
}

function loadQuestion() {
    const q = CERT_QUESTIONS[currentQuestion];
    $('question-text').innerText = q.q;
    $('exam-progress').innerText = `Question ${currentQuestion + 1} of ${CERT_QUESTIONS.length}`;
    const grid = $('options-grid');
    grid.innerHTML = '';
    q.a.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = opt;
        btn.onclick = () => checkAnswer(i);
        grid.appendChild(btn);
    });
}

function checkAnswer(idx) {
    if (idx === CERT_QUESTIONS[currentQuestion].c) examScore++;
    currentQuestion++;
    if (currentQuestion < CERT_QUESTIONS.length) loadQuestion();
    else finishExam();
}

function finishExam() {
    $('exam-modal').classList.add('hidden');
    if (examScore >= 4) {
        speak("Certification Exam Passed. Initiating final beacon signal.", { priority: true });
        triggerVictorySequence();
    } else {
        speak("Certification Failed. Integrity score insufficient. Retry mission.");
        showNotice(`Score: ${examScore}/${CERT_QUESTIONS.length}. You need 4/${CERT_QUESTIONS.length} to pass. Try again.`, 'error', 8000);
    }
}

function showCertificate() {
    const team = myTeamId !== null ? teams[myTeamId] : null;
    $('final-cert-name').innerText = studentName || (team ? team.name : "Unknown Engineer");
    $('cert-validation').innerText = `SESSION ${sessionCode} · TEAM ${team ? team.key : '-'} · ISSUED ${new Date().toLocaleDateString()} · ${TOTAL()}/${TOTAL()} SUBSYSTEMS RESTORED`;
    $('certificate-modal').classList.remove('hidden');
    setTimeout(() => window.print(), 300);
}

// ===========================================================================
// Web Serial: reads BeaconAria tokens from a board plugged into THIS laptop.
//   [BEACON:SYNC:<HOST>:<TEAM_KEY>:<MISSION>:<STATUS>]
//   [BEACON:TELEM:<HOST>:<TEAM_KEY>:<KEY>:<VALUE>]
// ===========================================================================
let serialWarned = new Set();
function warnOnce(id, text) { if (serialWarned.has(id)) return; serialWarned.add(id); showNotice(text, 'error', 12000); ariaLog(text, 'error-msg'); }

function handleSerialToken(token) {
    const parts = token.split(":");
    const kind = parts[1];
    if (parts.length < 6 || (kind !== 'SYNC' && kind !== 'TELEM')) return;
    const host = parts[2], rawKey = parts[3];
    if (host !== sessionCode) {
        warnOnce(`host:${host}`, `Board is set to HOST_ID "${host}" but this session is ${sessionCode}. Update HOST_ID in the sketch and re-upload.`);
        return;
    }
    const team = findTeamByKey(rawKey);
    if (!team) {
        warnOnce(`team:${rawKey}`, `Unknown TEAM_KEY "${rawKey}". Copy the exact key from your mission briefing (e.g. ${teams[0]?.key}).`);
        return;
    }
    if (kind === 'SYNC') {
        const missionNum = parseInt(parts[4]);
        if (!isValidProgress(missionNum)) {
            warnOnce(`mission:${missionNum}`, `Board reported mission ${missionNum}, which does not exist (1-${TOTAL()}). Use the unmodified mission sketch.`);
        } else if (missionNum > team.progress) {
            intelLog(team.key, `🔌 USB link: mission ${missionNum} reported.`);
            updateProgress(team, missionNum);
        }
    } else {
        const key = parts[4], value = parts.slice(5).join(':');
        intelLog(team.key, `TELEMETRY (USB): <span class="alert">${esc(key)}: ${esc(value)}</span>`);
    }
}

async function connectSerial() {
    if (!("serial" in navigator)) {
        showNotice("This browser cannot talk to USB boards. Use Chrome or Edge on a laptop.", 'error', 9000);
        return;
    }
    let port;
    try {
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 115200 });
    } catch (err) {
        if (err.name === 'NotFoundError') return; // user closed the picker
        const busy = /open|busy|access/i.test(err.message || '');
        showNotice(busy
            ? "Could not open the board: close Arduino IDE's Serial Monitor/Plotter (only one app can use the port), then try again."
            : `Could not open the board: ${err.message}. Check the USB cable and drivers (CP2102/CH340).`, 'error', 12000);
        return;
    }
    $('web-serial-btn').innerText = "🔌 BOARD LINKED";
    $('web-serial-btn').classList.add('linked');
    speak("Direct Serial link established.");
    showNotice("Board linked over USB. Mission reports will appear automatically.", 'success');

    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable).catch(() => {});
    const reader = decoder.readable.getReader();
    let buffer = "";
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += value;
            let startIdx;
            while ((startIdx = buffer.indexOf("[BEACON:")) !== -1) {
                const endIdx = buffer.indexOf("]", startIdx);
                if (endIdx === -1) break;
                handleSerialToken(buffer.substring(startIdx + 1, endIdx));
                buffer = buffer.substring(endIdx + 1);
            }
            if (buffer.length > 4096) buffer = buffer.slice(-512);
        }
    } catch (err) {
        console.error(err);
    }
    $('web-serial-btn').innerText = "🔌 ESTABLISH SERIAL LINK";
    $('web-serial-btn').classList.remove('linked');
    showNotice("USB link lost. Re-plug the board and press ESTABLISH SERIAL LINK.", 'error', 9000);
}

// ===========================================================================
// Dashboard
// ===========================================================================
function initDashboard(teamData) {
    $('setup-screen').style.opacity = '0';
    $('dash-session-code').innerText = sessionCode;
    $('role-badge').innerText = backend?.isDemo ? 'DEMO' : (isHost ? 'INSTRUCTOR' : 'TEAM');
    $('web-serial-btn').onclick = connectSerial;

    setTimeout(() => {
        $('setup-screen').classList.add('hidden');
        const dash = $('dashboard');
        dash.classList.remove('hidden');
        setTimeout(() => dash.style.opacity = '1', 50);
        teams = teamData.map(t => ({ ...t, node: (teams[t.id] ? teams[t.id].node : null), diamond: (teams[t.id] ? teams[t.id].diamond : null) }));

        if (!scene) {
            setupThreeJS();
            setupInteractions();
            renderTeamList();
            renderRoadmap();
            updateGlobalStatus();
            startAriaLog();
            if (!isHost) playCinematic();
            else cinematicIntro();
        }
    }, 1000);
}

function playCinematic() {
    $('intro-overlay').classList.remove('hidden');
    camera.position.set(200, 100, 200);
    new TWEEN.Tween(camera.position).to({ x: 50, y: 40, z: 50 }, 20000).easing(TWEEN.Easing.Cubic.Out).start();
    speak("Incoming transmission from Sector 7. Establish secure link to begin mission.");

    $('skip-intro').onclick = () => {
        $('intro-overlay').style.opacity = '0';
        setTimeout(() => $('intro-overlay').classList.add('hidden'), 1000);
        speak("Link established. Beacon network active.");
        if (myTeamId !== null) openBriefing(teams[myTeamId]);
    };
}

function setupInteractions() {
    window.addEventListener('mousemove', (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    renderer.domElement.addEventListener('click', () => {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(teams.map(t => t.diamond).filter(d => d));
        if (intersects.length > 0) {
            const team = teams.find(t => t.diamond === intersects[0].object);
            if (team) openBriefing(team);
        }
    });

    $('close-modal').onclick = () => $('briefing-modal').classList.add('hidden');
    $('verify-btn').onclick = () => {
        const msg = $('validation-msg');
        if (isHost) {
            if (!confirm(`Instructor override: mark mission ${currentTeam.progress + 1} complete for ${currentTeam.name} without a hardware report?`)) return;
            msg.className = 'success-msg';
            msg.innerText = "INSTRUCTOR OVERRIDE: MISSION MARKED COMPLETE. SYNCING...";
            updateProgress(currentTeam, currentTeam.progress + 1);
            setTimeout(() => $('briefing-modal').classList.add('hidden'), 1200);
        } else {
            msg.className = 'success-msg';
            msg.innerText = "Completion syncs automatically when your board reports this mission. Keep it plugged in and press ESTABLISH SERIAL LINK (top right).";
        }
    };

    $('copy-settings-btn').onclick = async () => {
        const text = $('sketch-settings').innerText;
        try { await navigator.clipboard.writeText(text); showNotice("Copied. Paste over the two lines in your sketch.", 'success'); }
        catch { showNotice("Copy failed: select the text and copy it manually.", 'error'); }
    };

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
            btn.classList.add('active');
            const target = btn.getAttribute('data-tab');
            if (target) $(target).classList.remove('hidden');
        };
    });

    $('roadmap-btn').onclick = () => {
        const overlay = $('roadmap-overlay');
        overlay.classList.toggle('hidden');
        if (!overlay.classList.contains('hidden')) renderRoadmap();
    };
    $('close-roadmap').onclick = () => $('roadmap-overlay').classList.add('hidden');
    $('toggle-mission-panel').onclick = () => $('mission-panel').classList.toggle('collapsed');
    $('close-exam').onclick = () => $('exam-modal').classList.add('hidden');
    $('close-cert').onclick = () => $('certificate-modal').classList.add('hidden');
    $('download-cert-btn').onclick = () => window.print();

    $('mute-btn').onclick = (e) => {
        e.stopPropagation();
        muted = !muted;
        if (muted) window.speechSynthesis?.cancel();
        $('mute-btn').innerText = muted ? '🔇' : '🔊';
        $('mute-btn').title = muted ? 'Unmute A.R.I.A.' : 'Mute A.R.I.A.';
    };

    // --- Live Intel & Maintenance ---
    const intelPanel = $('live-intel-panel');
    $('global-status').onclick = (e) => {
        if (e.target.closest('button')) return;
        intelPanel.classList.toggle('collapsed');
    };
    $('close-intel').onclick = () => intelPanel.classList.add('collapsed');

    // Instructor-only data controls
    $('export-data-btn').classList.toggle('hidden', !isHost);
    $('purge-data-btn').classList.toggle('hidden', !isHost);

    $('export-data-btn').onclick = async () => {
        try {
            const rows = await backend.exportLogs(sessionCode);
            const keys = [...new Set(rows.flatMap(r => Object.keys(r.data_payload || {})))].sort();
            const header = ['created_at', 'session_id', 'team_key', 'team_name', 'mission_id', ...keys];
            const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
            const lines = [header.join(',')].concat(rows.map(r => [
                r.created_at, r.session_id ?? sessionCode, r.team_key, findTeamByKey(r.team_key)?.name ?? '', r.mission_id ?? '',
                ...keys.map(k => (r.data_payload || {})[k])
            ].map(cell).join(',')));
            const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `beacon_session_${sessionCode}_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            showNotice(`Exported ${rows.length} log rows.`, 'success');
        } catch (error) {
            showNotice(`Export failed: ${error.message}`, 'error');
        }
    };

    $('purge-data-btn').onclick = async () => {
        if (!confirm("☢️ This permanently deletes all logs and resets every team's progress for this session. Proceed?")) return;
        try {
            await backend.purge(sessionCode);
            $('intel-log').innerHTML = '<div class="log-entry system">> DATA PURGE COMPLETE. SECTOR RESET.</div>';
            teams.forEach(t => { t.progress = 0; t.authorized = false; if (t.diamond) { t.diamond.material.color.set(PROGRESS_COLORS[0]); t.diamond.material.emissive.set(PROGRESS_COLORS[0]); } });
            renderTeamList(); renderRoadmap(); updateGlobalStatus();
            speak("Sector 7 logs and teams cleared.");
        } catch (error) {
            showNotice(`Purge failed: ${error.message}`, 'error');
        }
    };
}

function renderRoadmap() {
    const grid = $('roadmap-grid');
    const teamProgress = (myTeamId !== null && teams[myTeamId]) ? teams[myTeamId].progress : -1;
    grid.innerHTML = MISSIONS.map((m, i) => {
        const cls = i < teamProgress ? 'completed' : (i === teamProgress ? 'active' : '');
        return `<div class="roadmap-item ${cls}" title="${esc(m.concept.title)}">${i + 1}. ${esc(m.title.toUpperCase())}<small>${esc(m.subsystem.name)}</small></div>`;
    }).join('');
}

function setupThreeJS() {
    const canvas = $('canvas3d');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.bg);
    scene.fog = new THREE.FogExp2(COLORS.bg, 0.005);
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 3000);
    camera.position.set(400, 300, 400);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    document.body.appendChild(labelRenderer.domElement);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85));
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // --- Textures ---
    const texLoader = new THREE.TextureLoader();
    const rockTex = texLoader.load('dark_tectonic_rock_texture_1778559759322.png');
    const metalTex = texLoader.load('brushed_scifi_metal_texture_1778559773847.png');

    // Environment
    const starGeo = new THREE.BufferGeometry();
    const starPos = [], starCols = [];
    const pool = [new THREE.Color(0x00ffcc), new THREE.Color(0x0066ff), new THREE.Color(0xff00ff)];
    for (let i = 0; i < 4000; i++) {
        starPos.push((Math.random() - 0.5) * 2000, (Math.random() - 0.5) * 2000, (Math.random() - 0.5) * 2000);
        const c = pool[Math.floor(Math.random() * 3)];
        starCols.push(c.r, c.g, c.b);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starCols, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.8, vertexColors: true })));
    const pLight = new THREE.PointLight(0xff00ff, 500, 200); pLight.position.set(-100, 50, -100); scene.add(pLight);

    // Island & Tower
    const islandMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.9, metalness: 0.1, flatShading: false, emissive: 0x00ffcc, emissiveIntensity: 0.2 });
    island = new THREE.Mesh(new THREE.CylinderGeometry(60, 65, 2, 32), islandMat); island.position.y = -1; scene.add(island);
    tower = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.5, metalness: 0.9, emissive: 0x0066ff, emissiveIntensity: 0.2 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 10, 6), towerMat); b.position.y = 5; tower.add(b);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 30, 6), towerMat); s.position.y = 25; tower.add(s);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(8, 4, 2, 6), towerMat); d.position.y = 41; tower.add(d);
    scene.add(tower);

    // Beacon
    beacon = new THREE.Group();
    beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 6, 6), new THREE.MeshPhongMaterial({ color: COLORS.cyan, emissive: COLORS.cyan, emissiveIntensity: 2 })));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 16, 100), new THREE.MeshPhongMaterial({ color: COLORS.blue, emissive: COLORS.blue, emissiveIntensity: 5 }));
    ring.rotation.x = Math.PI / 2; beacon.add(ring); beacon.ring = ring;
    beacon.position.y = 46; scene.add(beacon);

    // Ocean
    sea = new THREE.Mesh(new THREE.CircleGeometry(2000, 32), new THREE.MeshStandardMaterial({ color: 0x000b1a, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.8 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -2; scene.add(sea);

    // Victory Beam
    finalBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 1, 32), new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 20, transparent: true, opacity: 0.9 }));
    finalBeam.position.y = 52; finalBeam.scale.y = 0.01; finalBeam.visible = false; scene.add(finalBeam);

    // Particles
    const pGeo = new THREE.BufferGeometry(), pP = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) { pP[i * 3 + 1] = -100; }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pP, 3));
    particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: COLORS.cyan, size: 0.4, transparent: true, opacity: 0.8 }));
    scene.add(particles);

    // Relay Nodes
    teams.forEach((t, i) => {
        const a = (i / teams.length) * Math.PI * 2, r = 45;
        const group = new THREE.Group();
        group.add(new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), new THREE.MeshPhongMaterial({ color: 0x111111 })));
        const c = PROGRESS_COLORS[clampProgress(t.progress)];
        const diam = new THREE.Mesh(new THREE.OctahedronGeometry(1.5), new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 2 }));
        diam.position.y = 3; group.add(diam);
        group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        scene.add(group);
        t.node = group; t.diamond = diam;
        const div = document.createElement('div'); div.className = 'team-label'; div.textContent = t.name;
        const lab = new CSS2DObject(div); lab.position.set(0, 5, 0); group.add(lab);
    });

    animate();
}

function openBriefing(t) {
    if (!t) return;
    if (!isHost && myTeamId !== null && myTeamId !== t.id) {
        speak("Access Denied. Unauthorized secure link attempt.");
        ariaLog(`CRITICAL: Unauthorized access attempt on ${t.name} node.`, 'error-msg');
        return;
    }
    currentTeam = t;
    const done = t.progress >= TOTAL();
    const m = MISSIONS[Math.min(t.progress, TOTAL() - 1)];
    $('modal-team-name').innerText = t.name;
    $('modal-mission-num').innerText = done ? `${TOTAL()} — ALL SYSTEMS RESTORED` : `${t.progress + 1}: ${m.title.toUpperCase()}`;
    $('mission-challenge').innerText = done ? "The Last Beacon is transmitting. Take the certification exam from the Mission Status panel." : m.challenge(t);
    $('mission-lore').innerText = m.lore;
    $('mission-tech').innerHTML = m.docs;
    $('sketch-settings').innerText = `const char* HOST_ID  = "${sessionCode}";\nconst char* TEAM_KEY = "${t.key}";`;
    $('validation-msg').innerText = "";
    $('validation-msg').className = "";
    $('verify-btn').classList.toggle('hidden', done);
    $('verify-btn').innerText = isHost ? '✓ MARK COMPLETE (INSTRUCTOR OVERRIDE)' : 'HOW DOES MY MISSION GET VERIFIED?';

    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    document.querySelector('[data-tab="tab-mission"]').classList.add('active');
    $('tab-mission').classList.remove('hidden');
    $('briefing-modal').classList.remove('hidden');

    // Double-key: the instructor authorizes Mission 7 (the device checks teams.authorized).
    const existingAuthBtn = $('remote-auth-btn');
    if (existingAuthBtn) existingAuthBtn.remove();
    if (isHost && t.progress === TOTAL() - 1) {
        const authBtn = document.createElement('button');
        authBtn.id = 'remote-auth-btn';
        authBtn.className = 'big-btn success-msg';
        authBtn.style.marginTop = '20px';
        authBtn.innerText = t.authorized ? 'AUTHORIZED — WAITING FOR HARDWARE PULSE...' : '⚡ AUTHORIZE FINAL BEACON';
        authBtn.disabled = !!t.authorized;
        authBtn.onclick = async () => {
            authBtn.disabled = true;
            try {
                await backend.authorize(sessionCode, t.key);
                t.authorized = true;
                renderTeamList();
                speak("Transmission Authorized. Awaiting hardware pulse.");
                authBtn.innerText = "AUTHORIZED — WAITING FOR HARDWARE PULSE...";
                showNotice(`${t.name} authorized. They can now hold their button to fire the beacon.`, 'success');
            } catch (error) {
                authBtn.disabled = false;
                showNotice(`Authorization failed: ${error.message}`, 'error', 9000);
            }
        };
        $('tab-mission').appendChild(authBtn);
    }
    playSound(600, 'square', 0.1, 0.05);
}

function updateProgress(t, p) {
    if (!isValidProgress(p)) { console.warn(`Ignoring invalid progress ${p} for ${t.key}`); return; }
    p = +p;
    if (p <= t.progress) return;
    backend?.send('progress_update', { key: t.key, progress: p });
    backend?.reportProgress(sessionCode, t.key, p);
    updateLocalProgress(t, p);
}

function updateLocalProgress(t, p) {
    if (!isValidProgress(p)) { console.warn(`Ignoring invalid progress ${p} for ${t.key}`); return; }
    p = +p;
    if (t.progress >= p) return;
    t.progress = p;
    const c = PROGRESS_COLORS[p];
    if (t.diamond) {
        t.diamond.material.color.set(c);
        t.diamond.material.emissive.set(c);
    }
    renderTeamList();
    updateGlobalStatus();
    if (myTeamId === t.id) renderRoadmap();
    const m = MISSIONS[p - 1];
    if (m) ariaLog(`${t.name}: ${m.subsystem.name} restored.`);
    if (myTeamId === t.id && m) speak(m.ariaLine, { priority: true });
    else speak(`${t.name} restored the ${m ? m.subsystem.name : 'phase ' + p}.`);
}

function updateGlobalStatus() {
    const p = teams.length ? Math.floor((teams.reduce((acc, t) => acc + t.progress, 0) / (teams.length * TOTAL())) * 100) : 0;
    $('global-percent').innerText = `${p}%`;
    $('global-bar-fill').style.width = `${p}%`;
}

function renderTeamList() {
    const l = $('team-list');
    l.innerHTML = '';
    const total = TOTAL();
    teams.forEach(t => {
        const row = document.createElement('div');
        row.className = 'team-row' + (t.id === myTeamId ? ' mine' : '');
        const badge = t.progress >= total ? '<span class="chip done">BEACON LIT</span>'
            : (t.authorized ? '<span class="chip auth">AUTHORIZED</span>' : '');
        row.innerHTML = `
            <div class="team-info" data-team-id="${t.id}">
                <div class="team-meta">
                    <span class="team-name">${esc(t.name)} ${badge}</span>
                    <span class="team-participants">${isHost ? `<code>${esc(t.key)}</code> ` : ''}${esc((t.participants || []).join(', '))}</span>
                </div>
                <span>${t.progress}/${total}</span>
            </div>
            <div class="team-progress" data-team-id="${t.id}">
                ${Array(total).fill(0).map((_, i) => `<div class="segment ${i < t.progress ? 'active' : ''}" data-idx="${i}" title="${esc(MISSIONS[i]?.title || '')}"></div>`).join('')}
            </div>`;
        row.querySelector('.team-info').onclick = () => openBriefing(t);
        l.appendChild(row);
    });

    // Certification button for the local team
    const actionsEl = $('mission-actions');
    actionsEl.innerHTML = '';
    if (myTeamId !== null && teams[myTeamId] && teams[myTeamId].progress >= total) {
        actionsEl.classList.remove('hidden');
        const certBtn = document.createElement('button');
        certBtn.id = 'start-exam-btn';
        certBtn.className = 'big-btn pulse-glowing';
        certBtn.innerText = '🎓 START CERTIFICATION EXAM';
        certBtn.onclick = startExam;
        actionsEl.appendChild(certBtn);
    } else {
        actionsEl.classList.add('hidden');
    }

    // Instructor override: click a segment to advance a team (with confirmation).
    if (isHost) {
        l.querySelectorAll('.segment').forEach(seg => {
            seg.classList.add('clickable');
            seg.onclick = (e) => {
                const team = teams.find(x => x.id === parseInt(e.target.parentElement.dataset.teamId));
                const idx = parseInt(e.target.dataset.idx);
                if (idx + 1 <= team.progress) return;
                if (!confirm(`Instructor override: set ${team.name} to ${idx + 1}/${total} without a hardware report?`)) return;
                updateProgress(team, idx + 1);
                playSound(440, 'sine', 0.1, 0.05);
            };
        });
    }
}

function updateTeamSelector(teamData) {
    const sel = $('team-selector');
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = '<option value="" disabled selected>-- SELECT YOUR TEAM --</option>';
    teamData.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.key;
        opt.innerText = t.claimed ? `${t.name} (joined: ${(t.participants || []).join(', ')})` : t.name;
        sel.appendChild(opt);
    });
    if (current) sel.value = current;
}

function animate() {
    requestAnimationFrame(animate);
    const time = Date.now() * 0.001;
    TWEEN.update();
    controls.update();
    teams.forEach((t, i) => {
        if (!t.diamond) return;
        t.diamond.rotation.y += 0.05; t.diamond.position.y = 3 + Math.sin(time * 3 + i) * 0.5;
    });
    beacon.rotation.y -= 0.01; beacon.ring.rotation.z += 0.05; beacon.ring.position.y = Math.sin(time * 3) * 1;

    const pP = particles.geometry.attributes.position.array;
    const total = TOTAL();
    for (let i = 0; i < 500; i++) {
        if (pP[i * 3 + 1] < -50) {
            const t = teams[Math.floor(Math.random() * teams.length)];
            if (t && t.node && t.progress > 0 && Math.random() < (t.progress / total)) {
                pP[i * 3] = t.node.position.x;
                pP[i * 3 + 1] = 3;
                pP[i * 3 + 2] = t.node.position.z;
            }
        } else {
            const speed = 0.02 + (Math.random() * 0.02);
            pP[i * 3] += (0 - pP[i * 3]) * speed;
            pP[i * 3 + 1] += (46 - pP[i * 3 + 1]) * speed;
            pP[i * 3 + 2] += (0 - pP[i * 3 + 2]) * speed;
            if (Math.abs(pP[i * 3]) < 2 && Math.abs(pP[i * 3 + 1] - 46) < 2) pP[i * 3 + 1] = -100;
        }
    }
    particles.geometry.attributes.position.needsUpdate = true;
    composer.render(); labelRenderer.render(scene, camera);
}

function cinematicIntro() {
    new TWEEN.Tween(camera.position).to({ x: 50, y: 40, z: 50 }, 4000).easing(TWEEN.Easing.Cubic.Out).start();
    speak("Relay Nodes deployed. All stations in line-of-sight. Proceed with initialization.");
}

function triggerVictorySequence() {
    speak("Global synchronization complete. Final beacon signal initiated. Rescue incoming.", { priority: true });
    playSound(220, 'square', 3.0, 0.4);
    finalBeam.visible = true;
    new TWEEN.Tween(finalBeam.scale).to({ y: 500 }, 5000).easing(TWEEN.Easing.Exponential.In).start();
    new TWEEN.Tween(finalBeam.position).to({ y: 250 }, 5000).easing(TWEEN.Easing.Exponential.In).start();
    window.downloadCertificate = showCertificate;
    setTimeout(() => {
        ['mission-panel', 'aria-log', 'global-status', 'roadmap-btn', 'live-intel-panel'].forEach(id => $(id)?.classList.add('hidden'));
        $('victory-overlay').classList.remove('hidden');
    }, 6000);
}

function startAriaLog() {
    setInterval(() => {
        ariaLog(`${ARIA_MESSAGES[Math.floor(Math.random() * ARIA_MESSAGES.length)]}...`);
        playSound(800, 'triangle', 0.05, 0.03);
    }, 8000);
}

window.onresize = () => {
    if (!camera) return;
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
};

// Exposed for automated tests only.
window.__beacon = { get teams() { return teams; }, handleSerialToken, teamKeyOf, get sessionCode() { return sessionCode; } };

// Sunset Strikers — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The pitch rectangle inside the stands. */
export const PITCH = { x: 88, y: 84, w: 1104, h: 552 };

/** Goal mouth height, centred on the pitch's middle line. */
export const GOAL_MOUTH = 150;
export const GOAL_DEPTH = 26;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds of play in a match; the clock shows them as 0'..90'. */
export const MATCH_SECONDS = 90;

export const PLAYER_R = 13;
export const BALL_R = 8;

export const CAPTAIN_SPEED = 238;
export const TEAM_SPEED = 208;
export const KEEPER_SPEED = 226;
export const SPRINT_MULT = 1.28;

export const BALL_FRICTION = 1.35;
export const SHOT_BASE = 540;
export const SHOT_POWER = 300;
export const PASS_SPEED = 430;
export const CLEAR_SPEED = 470;
export const TACKLE_RANGE = 26;
export const TACKLE_COOLDOWN = 0.9;
export const KICK_COOLDOWN = 0.45;

/** Seconds the GOAL! celebration holds before kick-off resumes. */
export const GOAL_HOLD = 2.6;

export const TEAMS = {
  ember: {
    key: 'ember',
    name: 'EMBER FC',
    short: 'EMB',
    main: '#ff5a3c',
    dark: '#b3271e',
    light: '#ffb199',
    trim: '#ffd166',
    attackX: 1, // attacks the right-hand goal
  },
  azure: {
    key: 'azure',
    name: 'AZURE FC',
    short: 'AZR',
    main: '#2f7fe0',
    dark: '#174a8f',
    light: '#9cc6ff',
    trim: '#7ef0d4',
    attackX: -1, // attacks the left-hand goal
  },
};

/** Squad lists: number, name, role. Index 0 is the goalkeeper. */
export const SQUADS = {
  ember: [
    { number: 1, name: 'Gatot', role: 'gk' },
    { number: 4, name: 'Bimo', role: 'df' },
    { number: 6, name: 'Citra', role: 'df' },
    { number: 8, name: 'Dewi', role: 'mf' },
    { number: 10, name: 'Ari', role: 'fw' },
  ],
  azure: [
    { number: 1, name: 'Joko', role: 'gk' },
    { number: 3, name: 'Tono', role: 'df' },
    { number: 5, name: 'Sinta', role: 'df' },
    { number: 7, name: 'Maya', role: 'mf' },
    { number: 9, name: 'Rian', role: 'fw' },
  ],
};

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyMid: '#7a2d5e',
  skyLow: '#ff8a3d',
  stand: '#241a33',
  standLine: '#3a2b52',
  grassA: '#3f9e4d',
  grassB: '#379245',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  net: 'rgba(255,255,255,0.75)',
  post: '#f4f6f8',
  ball: '#f8fafc',
  ballPatch: '#1f2937',
  text: '#fff7ec',
  muted: '#e8d9c8',
  panel: 'rgba(20,12,34,0.82)',
  panelEdge: 'rgba(255,209,102,0.55)',
  gold: '#ffd166',
  shadow: 'rgba(0,0,0,0.30)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const DISPLAY_FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';

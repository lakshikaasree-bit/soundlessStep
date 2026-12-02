/**
 * Level Definitions for "Soundless Step"
 *
 * Physics reference:
 *  - Player size: 26x36
 *  - Max jump height: ~112px (keep vertical gaps <= 92px)
 *  - Max horizontal jump: ~200px (keep flat gaps <= 145px)
 *
 * Platform types:
 *  - "normal" : Stone platform (quiet when sneaking, emits ripples when running/landing hard)
 *  - "moss"   : Velvet moss pad (100% silent even on hard landings)
 *  - "chime"  : Resonant metal/chime plate (very loud unless sneaking with Shift)
 *  - "moving" : Moving stone platform (moves along axis "x" or "y")
 */
const LEVELS = [
  // =========================================================================
  // LEVEL 1: The Whispering Courtyard (Introduces movement, moss, and sleeping sentries)
  // =========================================================================
  {
    name: "The Whispering Courtyard",
    tip: "Hold SHIFT (or S) to walk silently past sleeping Echo Sentries.",
    width: 2150,
    height: 600,
    theme: {
      skyTop: "#091124",
      skyBottom: "#172546",
      hillFar: "#0f1a33",
      hillNear: "#13213e",
      accent: "#38bdf8"
    },
    spawn: { x: 70, y: 420 },
    goal: { x: 2010, y: 318, w: 46, h: 62 },
    platforms: [
      // Starting terrace
      { x: 20, y: 480, w: 320, h: 120, type: "normal" },
      // Gentle stepping stones
      { x: 410, y: 430, w: 140, h: 24, type: "normal" },
      { x: 615, y: 380, w: 160, h: 24, type: "moss" },
      // First stealth bridge with a sleeping sentry
      { x: 845, y: 420, w: 390, h: 180, type: "normal" },
      // Elevated optional shard ledge
      { x: 960, y: 332, w: 150, h: 22, type: "moss" },
      // Moss landing pad after drop
      { x: 1320, y: 470, w: 170, h: 26, type: "moss" },
      // Second terrace with patrolling sentry
      { x: 1560, y: 420, w: 310, h: 180, type: "normal" },
      // Exit shrine platform
      { x: 1935, y: 380, w: 185, h: 220, type: "moss" }
    ],
    hazards: [
      { x: 790, y: 560, w: 45, h: 20, type: "spikes" }
    ],
    sentries: [
      {
        x: 1080,
        y: 384,
        patrolMinX: 880,
        patrolMaxX: 1190,
        speed: 55,
        alertSpeed: 150,
        hearingRadius: 175,
        mode: "sleep"
      },
      {
        x: 1720,
        y: 384,
        patrolMinX: 1585,
        patrolMaxX: 1835,
        speed: 65,
        alertSpeed: 165,
        hearingRadius: 165,
        mode: "patrol"
      }
    ],
    checkpoints: [
      { x: 1390, y: 470 }
    ],
    shards: [
      { x: 480, y: 390 },
      { x: 695, y: 340 },
      { x: 1035, y: 292 },
      { x: 1170, y: 380 },
      { x: 1405, y: 430 },
      { x: 1715, y: 345 }
    ]
  },

  // =========================================================================
  // LEVEL 2: Hall of Chimes (Introduces Chime Plates & Moving Platforms)
  // =========================================================================
  {
    name: "Hall of Chimes",
    tip: "Amber Chime Plates ring loudly! Sneak (SHIFT) across them or jump onto Moss.",
    width: 2350,
    height: 620,
    theme: {
      skyTop: "#0e0f26",
      skyBottom: "#231e46",
      hillFar: "#171436",
      hillNear: "#1e1a42",
      accent: "#fbbf24"
    },
    spawn: { x: 65, y: 430 },
    goal: { x: 2210, y: 258, w: 46, h: 62 },
    platforms: [
      { x: 20, y: 490, w: 250, h: 130, type: "normal" },
      // Chime bridge watched by a sleeping sentry underneath/beside
      { x: 340, y: 445, w: 230, h: 24, type: "chime" },
      { x: 640, y: 445, w: 260, h: 175, type: "normal" },
      // Moving platform across wide chasm
      { x: 960, y: 420, w: 120, h: 22, type: "moving", axis: "x", distance: 150, speed: 95 },
      // Moss rest + checkpoint
      { x: 1295, y: 390, w: 160, h: 24, type: "moss" },
      // Chime + Sentry gauntlet
      { x: 1525, y: 430, w: 140, h: 24, type: "chime" },
      { x: 1665, y: 430, w: 260, h: 190, type: "normal" },
      // Vertical lift to the upper sanctuary
      { x: 1990, y: 420, w: 110, h: 22, type: "moving", axis: "y", distance: -100, speed: 75 },
      { x: 2145, y: 320, w: 175, h: 300, type: "moss" }
    ],
    hazards: [
      { x: 435, y: 429, w: 40, h: 16, type: "spikes" }
    ],
    sentries: [
      {
        x: 770,
        y: 409,
        patrolMinX: 660,
        patrolMaxX: 870,
        speed: 60,
        alertSpeed: 160,
        hearingRadius: 210,
        mode: "sleep"
      },
      {
        x: 1790,
        y: 394,
        patrolMinX: 1680,
        patrolMaxX: 1895,
        speed: 75,
        alertSpeed: 175,
        hearingRadius: 200,
        mode: "patrol"
      }
    ],
    checkpoints: [
      { x: 1370, y: 390 }
    ],
    shards: [
      { x: 390, y: 405 },
      { x: 525, y: 405 },
      { x: 770, y: 365 },
      { x: 1100, y: 360 },
      { x: 1375, y: 350 },
      { x: 1595, y: 390 },
      { x: 2045, y: 270 }
    ]
  },

  // =========================================================================
  // LEVEL 3: The Acoustic Vault (Introduces Sound-Triggered Acoustic Spikes)
  // =========================================================================
  {
    name: "The Acoustic Vault",
    tip: "Crimson Acoustic Spikes stay hidden in silence — loud noise snaps them open!",
    width: 2450,
    height: 640,
    theme: {
      skyTop: "#0a161c",
      skyBottom: "#142f38",
      hillFar: "#0d2028",
      hillNear: "#112933",
      accent: "#34d399"
    },
    spawn: { x: 65, y: 440 },
    goal: { x: 2305, y: 278, w: 46, h: 62 },
    platforms: [
      { x: 20, y: 500, w: 220, h: 140, type: "moss" },
      // Acoustic spike corridor: must sneak across stone!
      { x: 310, y: 465, w: 340, h: 175, type: "normal" },
      // Stepping moss islands
      { x: 720, y: 410, w: 110, h: 22, type: "moss" },
      { x: 890, y: 355, w: 120, h: 22, type: "chime" },
      // Mid checkpoint island
      { x: 1080, y: 415, w: 210, h: 225, type: "moss" },
      // Moving platform + sentry bridge
      { x: 1350, y: 415, w: 115, h: 22, type: "moving", axis: "x", distance: 120, speed: 105 },
      { x: 1640, y: 415, w: 370, h: 225, type: "normal" },
      // Upper moss perch for stealth bypass
      { x: 1735, y: 330, w: 150, h: 22, type: "moss" },
      // Final chime hop
      { x: 2075, y: 365, w: 115, h: 22, type: "chime" },
      { x: 2245, y: 340, w: 175, h: 300, type: "moss" }
    ],
    hazards: [
      // Acoustic spikes stay retracted when quiet, snap up when noise hits them!
      { x: 390, y: 445, w: 60, h: 20, type: "soundSpikes", triggerRadius: 190 },
      { x: 520, y: 445, w: 60, h: 20, type: "soundSpikes", triggerRadius: 190 },
      { x: 1780, y: 395, w: 65, h: 20, type: "soundSpikes", triggerRadius: 210 },
      { x: 1925, y: 399, w: 45, h: 16, type: "spikes" }
    ],
    sentries: [
      {
        x: 945,
        y: 319,
        patrolMinX: 900,
        patrolMaxX: 985,
        speed: 45,
        alertSpeed: 120,
        hearingRadius: 185,
        mode: "sleep"
      },
      {
        x: 1720,
        y: 379,
        patrolMinX: 1655,
        patrolMaxX: 1895,
        speed: 80,
        alertSpeed: 180,
        hearingRadius: 200,
        mode: "patrol"
      }
    ],
    checkpoints: [
      { x: 1185, y: 415 }
    ],
    shards: [
      { x: 420, y: 420 },
      { x: 550, y: 420 },
      { x: 775, y: 370 },
      { x: 1185, y: 375 },
      { x: 1470, y: 355 },
      { x: 1810, y: 288 },
      { x: 2132, y: 325 }
    ]
  },

  // =========================================================================
  // LEVEL 4: Sanctuary of Silence (Finale combining every mechanic)
  // =========================================================================
  {
    name: "Sanctuary of Silence",
    tip: "Combine soft landings, sneaking, and timing to claim the Grand Silent Shrine.",
    width: 2620,
    height: 660,
    theme: {
      skyTop: "#130b1f",
      skyBottom: "#2b163b",
      hillFar: "#1b102c",
      hillNear: "#231538",
      accent: "#fb7185"
    },
    spawn: { x: 65, y: 460 },
    goal: { x: 2475, y: 218, w: 48, h: 64 },
    platforms: [
      { x: 20, y: 520, w: 200, h: 140, type: "moss" },
      { x: 285, y: 470, w: 140, h: 22, type: "chime" },
      { x: 495, y: 420, w: 140, h: 22, type: "moss" },
      { x: 705, y: 455, w: 320, h: 205, type: "normal" },
      // Vertical mover + upper route
      { x: 1090, y: 450, w: 105, h: 22, type: "moving", axis: "y", distance: -105, speed: 85 },
      { x: 1270, y: 355, w: 190, h: 24, type: "moss" },
      // Chime + Acoustic Spike hallway
      { x: 1530, y: 410, w: 380, h: 250, type: "normal" },
      { x: 1640, y: 325, w: 130, h: 22, type: "chime" },
      // Horizontal mover toward final ascent
      { x: 1970, y: 385, w: 110, h: 22, type: "moving", axis: "x", distance: 135, speed: 115 },
      { x: 2265, y: 335, w: 110, h: 22, type: "moss" },
      { x: 2425, y: 282, w: 165, h: 378, type: "moss" }
    ],
    hazards: [
      { x: 775, y: 435, w: 60, h: 20, type: "soundSpikes", triggerRadius: 210 },
      { x: 925, y: 439, w: 45, h: 16, type: "spikes" },
      { x: 1595, y: 390, w: 60, h: 20, type: "soundSpikes", triggerRadius: 205 },
      { x: 1750, y: 390, w: 60, h: 20, type: "soundSpikes", triggerRadius: 205 }
    ],
    sentries: [
      {
        x: 860,
        y: 419,
        patrolMinX: 725,
        patrolMaxX: 990,
        speed: 75,
        alertSpeed: 185,
        hearingRadius: 215,
        mode: "sleep"
      },
      {
        x: 1705,
        y: 374,
        patrolMinX: 1545,
        patrolMaxX: 1880,
        speed: 85,
        alertSpeed: 195,
        hearingRadius: 220,
        mode: "patrol"
      },
      {
        x: 1705,
        y: 289,
        patrolMinX: 1650,
        patrolMaxX: 1745,
        speed: 55,
        alertSpeed: 140,
        hearingRadius: 190,
        mode: "sleep"
      }
    ],
    checkpoints: [
      { x: 1365, y: 355 }
    ],
    shards: [
      { x: 355, y: 430 },
      { x: 565, y: 380 },
      { x: 805, y: 395 },
      { x: 1142, y: 300 },
      { x: 1365, y: 315 },
      { x: 1705, y: 245 },
      { x: 1845, y: 365 },
      { x: 2320, y: 295 }
    ]
  }
];

// Game balance data: weapons, worlds (one per level), daily rewards, zombie health.

// kind: 'hit' = instant shot, 'laser' = goes through every zombie in a line,
//       'proj' = something that flies (bubble, arrow, bomb)
// dmg = damage per shot, delay = milliseconds between shots, price in coins
export const WEAPONS = [
  { id: 'pistol', icon: '🔫', price: 0,   dmg: 10, delay: 260,  kind: 'hit',
    name: { en: 'Pistol', ms: 'Pistol' },
    desc: { en: 'Your trusty starter blaster.', ms: 'Pistol permulaan kamu.' } },
  { id: 'bubble', icon: '🧼', price: 40,  dmg: 8,  delay: 230,  kind: 'proj', projSpeed: 24, slow: 2.5,
    name: { en: 'Bubble Gun', ms: 'Pistol Buih' },
    desc: { en: 'Traps zombies in bubbles and slows them down.', ms: 'Perangkap zombi dalam buih dan perlahankan mereka.' } },
  { id: 'bow',    icon: '🏹', price: 80,  dmg: 25, delay: 600,  kind: 'proj', projSpeed: 40,
    name: { en: 'Bow', ms: 'Busur Panah' },
    desc: { en: 'Strong arrows, but slow to reload.', ms: 'Anak panah kuat, tetapi lambat.' } },
  { id: 'smg',    icon: '💥', price: 150, dmg: 7,  delay: 95,   kind: 'hit', auto: true,
    name: { en: 'SMG', ms: 'SMG' },
    desc: { en: 'Hold FIRE for super fast shots!', ms: 'Tekan lama TEMBAK untuk tembakan sangat laju!' } },
  { id: 'laser',  icon: '⚡', price: 260, dmg: 20, delay: 220,  kind: 'laser',
    name: { en: 'Laser Gun', ms: 'Pistol Laser' },
    desc: { en: 'The beam goes through every zombie in a line.', ms: 'Laser tembus semua zombi dalam satu garisan.' } },
  { id: 'sniper', icon: '🎯', price: 400, dmg: 65, delay: 1100, kind: 'hit',
    name: { en: 'Sniper', ms: 'Senapang Sniper' },
    desc: { en: 'Huge damage, one slow shot at a time.', ms: 'Kuasa sangat tinggi, tembakan perlahan.' } },
  { id: 'bomb',   icon: '💣', price: 600, dmg: 45, delay: 900,  kind: 'proj', projSpeed: 17, arc: true, splash: 4.5,
    name: { en: 'Bomb', ms: 'Bom' },
    desc: { en: 'Explodes and hurts every zombie nearby.', ms: 'Meletup dan cederakan semua zombi berdekatan.' } },
];
export const weaponById = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];

// Worlds change every level, then repeat
export const WORLDS = ['graveyard', 'kampung', 'desert', 'snow', 'city', 'volcano'];
export const worldForLevel = (level) => WORLDS[(level - 1) % WORLDS.length];

// Coins for each 3-in-a-row: x3 → 10, x6 → 20, x9 → 30 … (max 50)
export const streakCoins = (streak) => Math.min(50, (streak / 3) * 10);
export const KILL_COINS = 2, RUNNER_KILL_COINS = 4;

// Daily login rewards for a 7-day cycle. Day 7 gives the next weapon you don't own yet.
export const DAILY = [20, 30, 40, 50, 60, 80, 'weapon'];
export const DAILY_ALL_OWNED = 150;

// Zombie health grows 30% with each level
export const ZOMBIE_BASE_HP = { mudah: 20, sederhana: 30, sukar: 30 };
export const zombieHp = (diff, level, runner) =>
  Math.round(ZOMBIE_BASE_HP[diff] * (1 + 0.3 * (level - 1)) * (runner ? 0.6 : 1));

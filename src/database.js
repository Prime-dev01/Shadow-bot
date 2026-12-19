const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { DEFAULT_CHEST_PRICE, MAX_LUCK } = require('./constants');

const DATA_DIR = process.env.SHADOW_DATA_DIR || path.join(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'shadowbot.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS balances (
  guild_id TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  balance  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);

CREATE TABLE IF NOT EXISTS daily_claims (
  guild_id      TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  last_claim_at INTEGER NOT NULL DEFAULT 0,
  streak        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_items (
  guild_id TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  item     TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (guild_id, user_id, item)
);

CREATE TABLE IF NOT EXISTS rewards (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id   TEXT NOT NULL,
  rarity     TEXT NOT NULL,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL,
  amount     INTEGER NOT NULL DEFAULT 0,
  role_id    TEXT,
  weight     REAL NOT NULL DEFAULT 1,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rewards_guild ON rewards (guild_id, active);

CREATE TABLE IF NOT EXISTS luck_boosts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id    TEXT NOT NULL,
  name        TEXT NOT NULL,
  multiplier  REAL NOT NULL,
  active      INTEGER NOT NULL DEFAULT 0,
  starts_at   INTEGER,
  ends_at     INTEGER,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_by  TEXT
);
CREATE INDEX IF NOT EXISTS idx_luck_guild ON luck_boosts (guild_id, active);

CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id    TEXT NOT NULL,
  type        TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  multiplier  REAL NOT NULL DEFAULT 2,
  active      INTEGER NOT NULL DEFAULT 1,
  started_at  INTEGER NOT NULL,
  ends_at     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_events_guild ON events (guild_id, active);

CREATE TABLE IF NOT EXISTS guild_config (
  guild_id         TEXT PRIMARY KEY,
  chest_price      INTEGER NOT NULL DEFAULT ${DEFAULT_CHEST_PRICE},
  base_luck        REAL NOT NULL DEFAULT 1,
  announce_channel TEXT
);
`);

const clampBalance = (n) => Math.max(0, Math.min(Math.floor(n), 1_000_000_000));

const stmts = {
  getBalance: db.prepare('SELECT balance FROM balances WHERE guild_id = ? AND user_id = ?'),
  upsertBalance: db.prepare(
    `INSERT INTO balances (guild_id, user_id, balance) VALUES (?, ?, ?)
     ON CONFLICT(guild_id, user_id) DO UPDATE SET balance = excluded.balance`
  ),
  topBalances: db.prepare(
    'SELECT user_id, balance FROM balances WHERE guild_id = ? ORDER BY balance DESC, user_id LIMIT ?'
  ),
  rankOf: db.prepare(
    `SELECT COUNT(*) + 1 AS rank FROM balances
     WHERE guild_id = ? AND (balance > ? OR (balance = ? AND user_id < ?))`
  ),

  getDaily: db.prepare('SELECT last_claim_at, streak FROM daily_claims WHERE guild_id = ? AND user_id = ?'),
  setDaily: db.prepare(
    `INSERT INTO daily_claims (guild_id, user_id, last_claim_at, streak) VALUES (?, ?, ?, ?)
     ON CONFLICT(guild_id, user_id) DO UPDATE SET last_claim_at = excluded.last_claim_at, streak = excluded.streak`
  ),

  addItem: db.prepare(
    `INSERT INTO user_items (guild_id, user_id, item, quantity) VALUES (?, ?, ?, 1)
     ON CONFLICT(guild_id, user_id, item) DO UPDATE SET quantity = quantity + 1`
  ),
  getItems: db.prepare('SELECT item, quantity FROM user_items WHERE guild_id = ? AND user_id = ? ORDER BY quantity DESC, item'),

  getConfig: db.prepare('SELECT * FROM guild_config WHERE guild_id = ?'),
  insertConfig: db.prepare('INSERT OR IGNORE INTO guild_config (guild_id) VALUES (?)'),
  setChestPrice: db.prepare('UPDATE guild_config SET chest_price = ? WHERE guild_id = ?'),
  setBaseLuck: db.prepare('UPDATE guild_config SET base_luck = ? WHERE guild_id = ?'),
  setAnnounceChannel: db.prepare('UPDATE guild_config SET announce_channel = ? WHERE guild_id = ?'),

  listRewards: db.prepare('SELECT * FROM rewards WHERE guild_id = ? AND active = 1 ORDER BY id'),
  listAllRewards: db.prepare('SELECT * FROM rewards WHERE guild_id = ? ORDER BY id'),
  getReward: db.prepare('SELECT * FROM rewards WHERE id = ? AND guild_id = ?'),
  insertReward: db.prepare(
    `INSERT INTO rewards (guild_id, rarity, name, type, amount, role_id, weight, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  deleteReward: db.prepare('DELETE FROM rewards WHERE id = ? AND guild_id = ?'),

  listLuckBoosts: db.prepare('SELECT * FROM luck_boosts WHERE guild_id = ? ORDER BY id'),
  getLuckBoost: db.prepare('SELECT * FROM luck_boosts WHERE id = ? AND guild_id = ?'),
  insertLuckBoost: db.prepare(
    `INSERT INTO luck_boosts (guild_id, name, multiplier, active, starts_at, ends_at, duration_ms, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ),
  setBoostActive: db.prepare(
    'UPDATE luck_boosts SET active = ?, starts_at = ?, ends_at = ? WHERE id = ? AND guild_id = ?'
  ),
  expireDueBoosts: db.prepare(
    'UPDATE luck_boosts SET active = 0 WHERE guild_id = ? AND active = 1 AND ends_at IS NOT NULL AND ends_at <= ?'
  ),
  expireDueBoostsReturning: db.prepare(
    `SELECT * FROM luck_boosts
     WHERE guild_id = ? AND active = 1 AND ends_at IS NOT NULL AND ends_at <= ?`
  ),
  activateScheduledBoosts: db.prepare(
    `SELECT * FROM luck_boosts
     WHERE guild_id = ? AND active = 0 AND starts_at IS NOT NULL AND starts_at <= ?
       AND (ends_at IS NULL OR ends_at > ?)`
  ),

  listEvents: db.prepare('SELECT * FROM events WHERE guild_id = ? ORDER BY id DESC'),
  getActiveEvent: db.prepare('SELECT * FROM events WHERE guild_id = ? AND active = 1 AND type = ? ORDER BY id DESC LIMIT 1'),
  getAnyActiveEvent: db.prepare('SELECT * FROM events WHERE guild_id = ? AND active = 1 ORDER BY id DESC LIMIT 1'),
  insertEvent: db.prepare(
    `INSERT INTO events (guild_id, type, name, description, multiplier, active, started_at, ends_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ),
  deactivateEvents: db.prepare('UPDATE events SET active = 0 WHERE guild_id = ? AND active = 1'),
  deactivateEventById: db.prepare('UPDATE events SET active = 0 WHERE id = ? AND guild_id = ?'),
  expireDueEvents: db.prepare(
    'SELECT * FROM events WHERE guild_id = ? AND active = 1 AND ends_at IS NOT NULL AND ends_at <= ?'
  ),
};

function ensureConfig(guildId) {
  stmts.insertConfig.run(guildId);
  return stmts.getConfig.get(guildId);
}

function getBalance(guildId, userId) {
  const row = stmts.getBalance.get(guildId, userId);
  return row ? row.balance : 0;
}

function addBalance(guildId, userId, delta) {
  const current = getBalance(guildId, userId);
  const next = clampBalance(current + Math.trunc(delta));
  stmts.upsertBalance.run(guildId, userId, next);
  return next;
}

function setBalance(guildId, userId, value) {
  const next = clampBalance(value);
  stmts.upsertBalance.run(guildId, userId, next);
  return next;
}

function topBalances(guildId, limit) {
  return stmts.topBalances.all(guildId, limit);
}

function rankOf(guildId, userId) {
  const balance = getBalance(guildId, userId);
  const row = stmts.rankOf.get(guildId, balance, balance, userId);
  return row.rank;
}

function getDaily(guildId, userId) {
  return stmts.getDaily.get(guildId, userId) || { last_claim_at: 0, streak: 0 };
}

function setDaily(guildId, userId, lastClaimAt, streak) {
  stmts.setDaily.run(guildId, userId, lastClaimAt, streak);
}

function addItem(guildId, userId, item) {
  stmts.addItem.run(guildId, userId, item);
}

function getItems(guildId, userId) {
  return stmts.getItems.all(guildId, userId);
}

function addReward(guildId, { rarity, name, type, amount = 0, roleId = null, weight = 1 }) {
  const info = stmts.insertReward.run(
    guildId, rarity, name, type, Math.trunc(amount), roleId, weight, 1, Date.now()
  );
  return stmts.getReward.get(info.lastInsertRowid, guildId);
}

function editReward(guildId, id, fields) {
  const reward = stmts.getReward.get(id, guildId);
  if (!reward) return null;
  const next = { ...reward, ...fields };
  db.prepare(
    `UPDATE rewards SET rarity = ?, name = ?, type = ?, amount = ?, role_id = ?, weight = ?, active = ?
     WHERE id = ? AND guild_id = ?`
  ).run(next.rarity, next.name, next.type, Math.trunc(next.amount), next.role_id, next.weight, next.active ? 1 : 0, id, guildId);
  return stmts.getReward.get(id, guildId);
}

function listLuckBoosts(guildId) {
  return stmts.listLuckBoosts.all(guildId);
}

function addLuckBoost(guildId, { name, multiplier, active, startsAt = null, endsAt = null, durationMs = 0, createdBy = null }) {
  const info = stmts.insertLuckBoost.run(guildId, name, multiplier, active ? 1 : 0, startsAt, endsAt, durationMs, createdBy);
  return stmts.getLuckBoost.get(info.lastInsertRowid, guildId);
}

function setBoostState(guildId, id, active, startsAt, endsAt) {
  stmts.setBoostActive.run(active ? 1 : 0, startsAt, endsAt, id, guildId);
  return stmts.getLuckBoost.get(id, guildId);
}

function totalLuck(guildId) {
  const config = ensureConfig(guildId);
  const now = Date.now();
  const live = stmts
    .listLuckBoosts
    .all(guildId)
    .filter((b) => b.active && (b.ends_at === null || b.ends_at > now));
  const bonus = live.reduce((sum, b) => sum + (b.multiplier - 1), 0);
  const total = Math.max(1, Math.min(MAX_LUCK, config.base_luck + bonus));
  return { total, base: config.base_luck, boosts: live };
}

function getActiveEvent(guildId, type) {
  return stmts.getActiveEvent.get(guildId, type) || null;
}

function getAnyActiveEvent(guildId) {
  return stmts.getAnyActiveEvent.get(guildId) || null;
}

function close() {
  db.close();
}

module.exports = {
  db,
  ensureConfig,
  getBalance,
  addBalance,
  setBalance,
  topBalances,
  rankOf,
  getDaily,
  setDaily,
  addItem,
  getItems,
  getConfig: ensureConfig,
  setChestPrice: (guildId, price) => { ensureConfig(guildId); stmts.setChestPrice.run(price, guildId); },
  setBaseLuck: (guildId, value) => { ensureConfig(guildId); stmts.setBaseLuck.run(value, guildId); },
  setAnnounceChannel: (guildId, channelId) => { ensureConfig(guildId); stmts.setAnnounceChannel.run(channelId, guildId); },
  listRewards: (guildId) => stmts.listRewards.all(guildId),
  listAllRewards: (guildId) => stmts.listAllRewards.all(guildId),
  getReward: (guildId, id) => stmts.getReward.get(id, guildId),
  addReward,
  editReward,
  deleteReward: (guildId, id) => stmts.deleteReward.run(id, guildId).changes > 0,
  listLuckBoosts,
  getLuckBoost: (guildId, id) => stmts.getLuckBoost.get(id, guildId),
  addLuckBoost,
  setBoostState,
  totalLuck,
  getActiveEvent,
  getAnyActiveEvent,
  insertEvent: (guildId, ev) => {
    const info = stmts.insertEvent.run(guildId, ev.type, ev.name, ev.description, ev.multiplier, ev.startedAt, ev.endsAt);
    return info.lastInsertRowid;
  },
  deactivateEvents: (guildId) => stmts.deactivateEvents.run(guildId),
  deactivateEventById: (guildId, id) => stmts.deactivateEventById.run(id, guildId).changes > 0,
  listEvents: (guildId) => stmts.listEvents.all(guildId),
  expireDueBoosts: (guildId, now) => {
    const due = stmts.expireDueBoostsReturning.all(guildId, now);
    if (due.length > 0) stmts.expireDueBoosts.run(guildId, now);
    return due;
  },
  dueScheduledBoosts: (guildId, now) => stmts.activateScheduledBoosts.all(guildId, now, now),
  expireDueEvents: (guildId, now) => {
    const due = stmts.expireDueEvents.all(guildId, now);
    for (const ev of due) stmts.deactivateEventById(guildId, ev.id);
    return due;
  },
  close,
};

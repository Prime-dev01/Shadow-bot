const db = require('./database');
const {
  TOKEN_DROP_CHANCE,
  TOKEN_DROP_COOLDOWN_MS,
  MIN_MESSAGE_LENGTH,
  TOKEN_EMOJI,
} = require('./constants');

const recentDrops = new Map();
const MAX_TRACKED = 10_000;

function isEligibleMessage(message) {
  if (message.author.bot || !message.guild) return false;
  const content = (message.content || '').trim();
  if (content.length < MIN_MESSAGE_LENGTH) return false;
  return true;
}

function tryTokenDrop(message) {
  if (!isEligibleMessage(message)) return null;

  const key = `${message.guildId}:${message.author.id}`;
  const now = Date.now();

  if (recentDrops.has(key)) {
    if (now < recentDrops.get(key)) return null;
  }
  recentDrops.set(key, now + TOKEN_DROP_COOLDOWN_MS);
  if (recentDrops.size > MAX_TRACKED) {
    for (const [k, expiry] of recentDrops) {
      if (expiry <= now) recentDrops.delete(k);
      if (recentDrops.size <= MAX_TRACKED / 2) break;
    }
  }

  if (Math.random() >= TOKEN_DROP_CHANCE) return null;

  const doubleEvent = db.getActiveEvent(message.guildId, 'double_tokens');
  const amount = doubleEvent ? Math.max(1, Math.round(doubleEvent.multiplier)) : 1;
  const balance = db.addBalance(message.guildId, message.author.id, amount);
  return { amount, balance, event: doubleEvent };
}

async function announceDrop(message, result) {
  try {
    await message.react(TOKEN_EMOJI);
  } catch {
    // Reaction permissions missing or message too old; the token is still granted.
  }
  void result;
}

module.exports = { tryTokenDrop, announceDrop, isEligibleMessage };

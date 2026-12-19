module.exports = {
  RARITIES: ['common', 'rare', 'epic', 'legendary', 'mythic'],

  RARITY_META: {
    common: { label: 'Common', emoji: '⬜', color: 0x9aa0a6, weight: 60 },
    rare: { label: 'Rare', emoji: '🟦', color: 0x3b82f6, weight: 25 },
    epic: { label: 'Epic', emoji: '🟪', color: 0xa855f7, weight: 10 },
    legendary: { label: 'Legendary', emoji: '🟨', color: 0xf59e0b, weight: 4 },
    mythic: { label: 'Mythic', emoji: '🟥', color: 0xef4444, weight: 1 },
  },

  REWARD_TYPES: ['tokens', 'role', 'item', 'custom'],

  EVENT_TYPES: ['double_tokens', 'bonus_rewards', 'custom'],

  DEFAULT_CHEST_PRICE: 10,

  // 1% chance per eligible message
  TOKEN_DROP_CHANCE: 0.01,
  TOKEN_DROP_COOLDOWN_MS: 60_000,
  MIN_MESSAGE_LENGTH: 5,
  TOKEN_EMOJI: '🪙',

  DAILY_BASE: 25,
  DAILY_STREAK_BONUS: 5,
  DAILY_STREAK_CAP: 10,
  DAILY_COOLDOWN_MS: 24 * 60 * 60 * 1000,
  DAILY_STREAK_WINDOW_MS: 48 * 60 * 60 * 1000,

  MAX_LUCK: 10,
  MAX_BALANCE: 1_000_000_000,
  MAX_CHEST_PRICE: 100_000,
  MAX_EVENT_MULTIPLIER: 10,
  BONUS_REWARDS_DEFAULT_MULTIPLIER: 1.5,

  CHEST_COMMAND_COOLDOWN_MS: 3_000,

  SCHEDULER_INTERVAL_MS: 30_000,

  BOT_COLOR: 0x2b2d42,
  ERROR_COLOR: 0xed4245,
  SUCCESS_COLOR: 0x57f287,
};

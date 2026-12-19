const db = require('./database');
const dba = require('./database');
const { RARITIES, RARITY_META, MAX_LUCK, BONUS_REWARDS_DEFAULT_MULTIPLIER } = require('./constants');
const { formatDuration } = require('./utils');

function pickWeighted(entries, weightFn) {
  const total = entries.reduce((sum, e) => sum + Math.max(0, weightFn(e)), 0);
  if (total <= 0) return null;
  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= Math.max(0, weightFn(entry));
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
}

function rollRarity(guildId, pools) {
  const luck = dba.totalLuck(guildId).total;
  const bonusEvent = dba.getActiveEvent(guildId, 'bonus_rewards');
  const eventMultiplier = bonusEvent ? Math.max(1, bonusEvent.multiplier || BONUS_REWARDS_DEFAULT_MULTIPLIER) : 1;

  const available = RARITIES.filter((r) => pools[r] && pools[r].length > 0);
  if (available.length === 0) return null;

  const weighted = available.map((rarity) => {
    let weight = RARITY_META[rarity].weight;
    if (rarity !== 'common') weight *= luck * eventMultiplier;
    return { rarity, weight };
  });

  const picked = pickWeighted(weighted, (e) => e.weight);
  return picked ? picked.rarity : null;
}

function describeReward(reward) {
  switch (reward.type) {
    case 'tokens':
      return `+${reward.amount.toLocaleString('en-US')} Shadow Tokens`;
    case 'role':
      return `Role: <@&${reward.role_id}>`;
    case 'item':
      return `Collectible: ${reward.name}`;
    case 'custom':
      return `Custom prize: ${reward.name}`;
    default:
      return reward.name;
  }
}

const openChestTx = db.db.transaction((guildId, userId, price) => {
  const config = db.getConfig(guildId);
  const balanceBefore = db.getBalance(guildId, userId);
  if (balanceBefore < price) {
    return { ok: false, reason: 'insufficient', balance: balanceBefore, price: config.chest_price };
  }

  const pools = {};
  for (const rarity of RARITIES) pools[rarity] = [];
  for (const reward of db.listRewards(guildId)) {
    if (pools[reward.rarity]) pools[reward.rarity].push(reward);
  }

  const rarity = rollRarity(guildId, pools);
  if (!rarity) {
    return { ok: false, reason: 'no_rewards', balance: balanceBefore, price: config.chest_price };
  }

  const reward = pickWeighted(pools[rarity], (r) => r.weight);

  db.setBalance(guildId, userId, balanceBefore - price);
  let balance = balanceBefore - price;
  let grantedRole = null;

  if (reward.type === 'tokens') {
    balance = db.addBalance(guildId, userId, reward.amount);
  } else if (reward.type === 'item') {
    db.addItem(guildId, userId, reward.name);
  }

  const luck = dba.totalLuck(guildId).total;
  const event = dba.getAnyActiveEvent(guildId);
  const meta = RARITY_META[rarity];

  return {
    ok: true,
    reward,
    rarity,
    meta,
    balance,
    balanceBefore,
    price,
    luck,
    event,
    grantedRole,
    description: describeReward(reward),
  };
});

async function openChest(guild, member, userId) {
  const guildId = guild.id;
  const price = db.getConfig(guildId).chest_price;
  const result = openChestTx(guildId, userId, price);
  if (!result.ok) return result;

  if (result.reward.type === 'role' && result.reward.role_id) {
    try {
      const role = guild.roles.cache.get(result.reward.role_id) || await guild.roles.fetch(result.reward.role_id).catch(() => null);
      if (role) {
        await member.roles.add(role, 'Shadow Chest reward');
        result.grantedRole = role;
      } else {
        result.roleIssue = 'That role no longer exists on this server. Ask an admin to edit the reward with `/editreward`.';
      }
    } catch {
      result.roleIssue = 'I could not give you the role. Make sure my highest role is above the reward role and I have the **Manage Roles** permission.';
    }
  }

  return result;
}

function chestStatusEmbedParts(guildId) {
  const luck = dba.totalLuck(guildId);
  const bonusEvent = dba.getActiveEvent(guildId, 'bonus_rewards');
  const lines = [`Current server luck: **x${luck.total.toFixed(2)}**`];
  const activeBoost = luck.boosts
    .filter((b) => b.ends_at)
    .sort((a, b) => b.ends_at - a.ends_at)[0];
  if (activeBoost) lines.push(`Luck boost expires in **${formatDuration(activeBoost.ends_at - Date.now())}**.`);
  if (bonusEvent) lines.push(`🎁 **Bonus rewards event** active: rare drops are boosted.`);
  return lines;
}

module.exports = { openChest, rollRarity, describeReward, chestStatusEmbedParts, MAX_LUCK };

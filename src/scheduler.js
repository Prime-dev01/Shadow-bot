const db = require('./database');
const { SCHEDULER_INTERVAL_MS, RARITY_META } = require('./constants');
const { formatDuration, baseEmbed } = require('./utils');

let timer = null;

function buildLuckExpiredEmbed(boost) {
  return baseEmbed(
    '🍀 Luck boost ended',
    `The luck boost **${boost.name}** (x${boost.multiplier.toFixed(2)}) has expired. Luck is back to normal.`
  );
}

function buildLuckStartedEmbed(boost) {
  const endsLine = boost.ends_at
    ? ` It runs for **${formatDuration(boost.ends_at - Date.now())}**.`
    : ' It has no end time.';
  return baseEmbed(
    '🍀 Luck boost started',
    `The luck boost **${boost.name}** (x${boost.multiplier.toFixed(2)}) is now active for everyone!${endsLine}`
  );
}

function buildEventExpiredEmbed(event) {
  return baseEmbed('🎉 Event ended', `The event **${event.name}** has ended. Thanks for participating!`);
}

async function announce(client, guildId, embed) {
  try {
    const config = db.getConfig(guildId);
    if (!config?.announce_channel) return;
    const channel = await client.channels.fetch(config.announce_channel).catch(() => null);
    if (channel && channel.isTextBased()) await channel.send({ embeds: [embed] });
  } catch {
    // Announcement is best-effort; never let it break the scheduler.
  }
}

async function tick(client) {
  const now = Date.now();
  for (const guild of client.guilds.cache.values()) {
    try {
      const expiredBoosts = db.expireDueBoosts(guild.id, now);
      for (const boost of expiredBoosts) {
        await announce(client, guild.id, buildLuckExpiredEmbed(boost));
      }

      const scheduled = db.dueScheduledBoosts(guild.id, now);
      for (const boost of scheduled) {
        if (boost.ends_at !== null && boost.ends_at <= now) continue;
        db.setBoostState(guild.id, boost.id, true, now, boost.ends_at);
        await announce(client, guild.id, buildLuckStartedEmbed(boost));
      }

      const expiredEvents = db.expireDueEvents(guild.id, now);
      for (const event of expiredEvents) {
        await announce(client, guild.id, buildEventExpiredEmbed(event));
      }
    } catch (error) {
      console.error(`[shadow-bot] scheduler error in guild ${guild.id}:`, error);
    }
  }
}

function startScheduler(client) {
  if (timer) return;
  timer = setInterval(() => {
    tick(client).catch((error) => console.error('[shadow-bot] scheduler tick failed:', error));
  }, SCHEDULER_INTERVAL_MS);
  timer.unref?.();
}

function stopScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { startScheduler, stopScheduler, tick, buildLuckStartedEmbed, buildLuckExpiredEmbed, buildEventExpiredEmbed };

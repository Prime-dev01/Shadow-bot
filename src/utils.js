const { EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { BOT_COLOR, ERROR_COLOR, SUCCESS_COLOR, TOKEN_EMOJI } = require('./constants');

function formatDuration(ms) {
  if (ms <= 0) return 'expired';
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (!days && !hours) parts.push(`${seconds}s`);
  return parts.join(' ');
}

function parseDuration(text) {
  if (!text) return null;
  const match = /^(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|week|weeks)$/i.exec(text.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000, sec: 1000, secs: 1000, second: 1000, seconds: 1000,
    m: 60_000, min: 60_000, mins: 60_000, minute: 60_000, minutes: 60_000,
    h: 3_600_000, hr: 3_600_000, hrs: 3_600_000, hour: 3_600_000, hours: 3_600_000,
    d: 86_400_000, day: 86_400_000, days: 86_400_000,
    w: 604_800_000, week: 604_800_000, weeks: 604_800_000,
  };
  return Math.floor(amount * multipliers[unit]);
}

function baseEmbed(title, description) {
  const embed = new EmbedBuilder().setColor(BOT_COLOR).setTimestamp();
  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  return embed;
}

function successEmbed(description) {
  return new EmbedBuilder().setColor(SUCCESS_COLOR).setDescription(description).setTimestamp();
}

function errorEmbed(description) {
  return new EmbedBuilder().setColor(ERROR_COLOR).setDescription(description).setTimestamp();
}

function tokens(amount) {
  return `${TOKEN_EMOJI} **${amount.toLocaleString('en-US')}** Shadow Token${amount === 1 ? '' : 's'}`;
}

function isAdmin(interaction) {
  const member = interaction.member;
  if (!member) return false;
  return Boolean(
    member.permissions?.has(PermissionFlagsBits.ManageGuild) ||
    member.permissions?.has(PermissionFlagsBits.Administrator)
  );
}

async function safeReply(interaction, payload) {
  try {
    if (interaction.deferred || interaction.replied) {
      return await interaction.editReply(payload);
    }
    return await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
  } catch {
    return null;
  }
}

module.exports = {
  formatDuration,
  parseDuration,
  baseEmbed,
  successEmbed,
  errorEmbed,
  tokens,
  isAdmin,
  safeReply,
};

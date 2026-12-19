const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const {
  DAILY_BASE, DAILY_STREAK_BONUS, DAILY_STREAK_CAP,
  DAILY_COOLDOWN_MS, DAILY_STREAK_WINDOW_MS,
} = require('../src/constants');
const { formatDuration, baseEmbed, successEmbed, errorEmbed } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Claim your daily Shadow Tokens. Keep your streak alive for bigger rewards.'),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const now = Date.now();
    const claim = db.getDaily(guildId, userId);

    if (now - claim.last_claim_at < DAILY_COOLDOWN_MS) {
      const readyAt = claim.last_claim_at + DAILY_COOLDOWN_MS;
      await interaction.reply({
        embeds: [errorEmbed(`⏳ You already claimed your daily tokens. Come back in **${formatDuration(readyAt - now)}**.`)],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const keptStreak = now - claim.last_claim_at <= DAILY_STREAK_WINDOW_MS;
    const streak = keptStreak ? claim.streak + 1 : 1;
    const bonus = Math.min(streak - 1, DAILY_STREAK_CAP) * DAILY_STREAK_BONUS;
    let amount = DAILY_BASE + bonus;

    const doubleEvent = db.getActiveEvent(guildId, 'double_tokens');
    let eventNote = '';
    if (doubleEvent) {
      amount = Math.max(1, Math.round(amount * (doubleEvent.multiplier || 2)));
      eventNote = `\n🎉 **${doubleEvent.name}** is active — your daily was multiplied!`;
    }

    db.setDaily(guildId, userId, now, streak);
    const balance = db.addBalance(guildId, userId, amount);

    const embed = successEmbed(
      `✅ Daily claimed: **+${amount}** Shadow Tokens!${eventNote}\n` +
      `🔥 Streak: **${streak} day${streak === 1 ? '' : 's'}** (bonus +${bonus})\n` +
      `You now hold **${balance.toLocaleString('en-US')}** tokens.`
    );
    embed.setFooter({ text: `Daily base ${DAILY_BASE} + ${DAILY_STREAK_BONUS} per streak day (max +${DAILY_STREAK_CAP * DAILY_STREAK_BONUS})` });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};

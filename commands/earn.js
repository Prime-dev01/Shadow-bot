const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { TOKEN_DROP_CHANCE, TOKEN_DROP_COOLDOWN_MS, DAILY_BASE, DAILY_STREAK_BONUS, DAILY_STREAK_CAP } = require('../src/constants');
const { baseEmbed } = require('../src/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('earn')
    .setDescription('Learn every way to earn Shadow Tokens.'),

  async execute(interaction) {
    const config = db.getConfig(interaction.guildId);
    const embed = baseEmbed('🪙 How to earn Shadow Tokens', [
      `💬 **Chat!** Every message has a **${(TOKEN_DROP_CHANCE * 100).toFixed(0)}%** chance to drop a token. ` +
        `You can find at most one drop every ${Math.round(TOKEN_DROP_COOLDOWN_MS / 1000)} seconds, and very short messages don't count.`,
      `📅 **/daily** — claim once every 24h for **${DAILY_BASE}** tokens, plus **${DAILY_STREAK_BONUS}** per streak day (up to +${DAILY_STREAK_CAP * DAILY_STREAK_BONUS}).`,
      `🎁 **/shadowchest** — chests can pay out tokens too. A chest costs **${config.chest_price}** tokens, so lucky pulls can multiply your balance.`,
      `🎉 **Events** — during Double Token events everything above pays double. Check \`/eventstatus\`.`,
    ].join('\n\n'));

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};

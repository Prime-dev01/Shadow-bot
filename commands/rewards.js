const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { RARITIES, RARITY_META, MAX_LUCK } = require('../src/constants');
const { baseEmbed } = require('../src/utils');

function describeReward(reward) {
  switch (reward.type) {
    case 'tokens':
      return `+${reward.amount.toLocaleString('en-US')} tokens`;
    case 'role':
      return `role <@&${reward.role_id}>`;
    case 'item':
      return `collectible "${reward.name}"`;
    case 'custom':
      return `custom prize: ${reward.name}`;
    default:
      return reward.name;
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rewards')
    .setDescription('See every reward hidden inside the Shadow Chest.')
    .setDefaultMemberPermissions(PermissionFlagsBits.UseApplicationCommands),

  async execute(interaction) {
    const rewards = db.listRewards(interaction.guildId);

    if (rewards.length === 0) {
      await interaction.reply({
        embeds: [baseEmbed('🎁 Shadow Chest rewards', 'No rewards are configured yet. Admins can add them with `/addreward`.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const config = db.getConfig(interaction.guildId);
    const luck = db.totalLuck(interaction.guildId).total;
    const bonusEvent = db.getActiveEvent(interaction.guildId, 'bonus_rewards');
    const eventMultiplier = bonusEvent ? Math.max(1, bonusEvent.multiplier || 1.5) : 1;

    const lines = [`Chest price: **${config.chest_price} tokens** · Luck: **x${luck.toFixed(2)}**${bonusEvent ? ` · Bonus event: x${eventMultiplier.toFixed(2)}` : ''}\n`];

    for (const rarity of RARITIES) {
      const inRarity = rewards.filter((r) => r.rarity === rarity);
      if (inRarity.length === 0) continue;

      let chance = RARITY_META[rarity].weight;
      if (rarity !== 'common') chance *= luck * eventMultiplier;
      const total = RARITIES.reduce((sum, r) => {
        let w = RARITY_META[r].weight;
        if (r !== 'common') w *= luck * eventMultiplier;
        return sum + w;
      }, 0);

      const meta = RARITY_META[rarity];
      const items = inRarity.map((r) => {
        const share = ((r.weight / inRarity.reduce((s, x) => s + x.weight, 0)) * (chance / total) * 100).toFixed(1);
        const idTag = interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ? ` (ID ${r.id})` : '';
        return `• ${r.name} — ${describeReward(r)} · ~${share}%${idTag}`;
      });

      lines.push(`${meta.emoji} **${meta.label}** (~${((chance / total) * 100).toFixed(1)}%)\n${items.join('\n')}`);
    }

    const embed = baseEmbed('🎁 Shadow Chest rewards', lines.join('\n\n')).setColor(0x2b2d42);
    if (interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      embed.setFooter({ text: 'Admins: manage these with /addreward, /editreward, /removereward.' });
    }

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};

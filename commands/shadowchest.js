const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const db = require('../src/database');
const { openChest, chestStatusEmbedParts } = require('../src/chest');
const { RARITY_META } = require('../src/constants');
const { baseEmbed, errorEmbed, tokens } = require('../src/utils');

const lastOpen = new Map();
const OPEN_COOLDOWN_MS = 3000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shadowchest')
    .setDescription('Open a Shadow Chest for a chance at rare rewards!')
    .setDefaultMemberPermissions(PermissionFlagsBits.UseApplicationCommands),

  async execute(interaction) {
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const now = Date.now();

    const key = `${guildId}:${userId}`;
    if (lastOpen.has(key) && now - lastOpen.get(key) < OPEN_COOLDOWN_MS) {
      await interaction.reply({
        embeds: [errorEmbed('🏆 Easy there! Wait a couple of seconds between chest openings.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const price = db.getConfig(guildId).chest_price;
    const balance = db.getBalance(guildId, userId);
    if (balance < price) {
      await interaction.reply({
        embeds: [errorEmbed(
          `💰 A Shadow Chest costs **${price}** tokens but you only have **${balance}**.\n` +
          'Earn more by chatting (1% token drop chance per message), `/daily`, or lucky chest token rewards!'
        )],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply();

    lastOpen.set(key, now);
    const result = await openChest(interaction.guild, interaction.member, userId);

    if (!result.ok) {
      const messages = {
        insufficient: `💰 The chest price changed to **${result.price}** and you no longer have enough tokens.`,
        no_rewards: '📦 No chest rewards are configured on this server yet. An admin needs to add some with `/addreward` first. You were not charged.',
      };
      await interaction.editReply({ embeds: [errorEmbed(messages[result.reason] || 'Something went wrong.')] });
      return;
    }

    const { meta, reward } = result;
    const lines = [`✨ **You won:** ${result.description}`, '', ...chestStatusEmbedParts(guildId)];
    if (result.roleIssue) lines.push(`⚠️ ${result.roleIssue}`);

    const embed = baseEmbed(`${meta.emoji} ${meta.label} reward!`, lines.join('\n'))
      .setColor(meta.color)
      .setThumbnail(interaction.user.displayAvatarURL());

    embed.addFields(
      { name: '💰 Paid', value: `${result.price} tokens`, inline: true },
      { name: '🪙 Balance', value: `${result.balance.toLocaleString('en-US')}`, inline: true },
      { name: '🍀 Luck', value: `x${result.luck.toFixed(2)}`, inline: true }
    );

    if (result.reward.type === 'custom') {
      embed.setFooter({ text: 'Custom prize — an admin will contact you to deliver it.' });
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

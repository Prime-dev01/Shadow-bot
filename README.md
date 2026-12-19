# 🌑 Shadow Bot

A complete Discord bot for the **Shadow Community**: a **Shadow Tokens** economy, a **Shadow Chest** reward system with five rarities, a **server-wide Global Luck system**, and **events** — all persisted in SQLite so nothing is lost on restart.

Built with **Node.js** and **discord.js v14**.

---

## ✨ Features

### 🪙 Shadow Tokens
- Every eligible message has a **1% chance** to drop **+1 Shadow Token** (with a 🪙 reaction so everyone sees the drop).
- Anti-spam built in: bots are ignored, very short messages don't count, and each member can find at most **one drop per 60 seconds**.
- Every member has their own balance, saved permanently in SQLite.
- Balances are **separate per server** — running the bot in multiple servers keeps each economy independent.
- **Double Token events** multiply drops (and `/daily` payouts).

### 🎁 Shadow Chest
- Members spend Shadow Tokens to open a chest (`/shadowchest`).
- **Five rarities:** Common ⬜ · Rare 🟦 · Epic 🟪 · Legendary 🟨 · Mythic 🟥
- Random rewards with **configurable chances** (weights per rarity and per reward).
- Reward types: **token payouts, Discord roles, VIP roles, collectible items** (shown in `/profile`), and **custom prizes** delivered manually by admins.
- Admins can **add, edit, remove, enable/disable** rewards and **change the chest price** — all with slash commands, no code changes.
- Chest openings run in a database transaction: no double-spending, even if the bot crashes mid-roll.

### 🍀 Global Luck (server-wide, not per member)
- Luck is **shared by the entire server**: higher luck means better rare-drop chances for **everyone**.
- Formula: `total luck = base luck + Σ(boost multiplier − 1)`, capped at **x10**.
- Base luck is permanent until changed; boosts have **timers and expire automatically**.
- Admins can **add, set, start, stop, schedule** boosts; members can **check current luck and remaining time**.
- Scheduled boosts start automatically (checked every 30 seconds) and are announced.

### 🎉 Events
- **Double Shadow Token** events — drops and daily claims pay more.
- **Bonus reward** events — rare chest drops boosted for everyone.
- **Custom events** with your own name and description.
- Open-ended or timed (auto-expire), one event at a time, with **automatic announcements** in a channel you choose.

---

## 📖 Commands

### Member commands
| Command | Description |
|---|---|
| `/help` | Overview of every command |
| `/balance [user]` | Check your (or someone else's) balance |
| `/daily` | Claim daily tokens with streak bonuses |
| `/shadowchest` | Open a Shadow Chest |
| `/rewards` | All chest rewards with approximate odds |
| `/leaderboard` | Top 10 richest members |
| `/profile [user]` | Balance, rank, streak and collectibles |
| `/luck` | Current server luck and boost timers |
| `/luckstatus` | Detailed luck: active + scheduled boosts |
| `/eventstatus` | Events currently running |
| `/earn` | Every way to earn tokens |

### Admin commands (require **Manage Server** permission)
| Command | Description |
|---|---|
| `/addtokens user amount` | Give tokens to a member |
| `/removetokens user amount` | Take tokens from a member |
| `/settokens user amount` | Set a balance exactly |
| `/addluck multiplier duration [name]` | Start a luck boost now (e.g. `2` for `2h`) |
| `/setluck value` | Set the permanent base luck (1–10) |
| `/scheduleluck multiplier duration start_in [name]` | Schedule a boost to start later |
| `/startluck [id]` | Start a scheduled/inactive boost immediately |
| `/stopluck [id]` | Stop one boost, or all of them |
| `/addreward rarity name type [amount] [role] [weight]` | Add a chest reward |
| `/editreward id [fields…]` | Edit any reward (also enable/disable) |
| `/removereward id` | Delete a reward |
| `/setchestprice price` | Set the chest cost (0 = free) |
| `/startevent type name [duration] [description] [multiplier]` | Start an event |
| `/stopevent` | Stop the running event |
| `/setannounce [channel]` | Choose (or clear) the announcement channel |

Durations use formats like `30m`, `2h`, `1d`, `1w`.

---

## 🚀 Setup

### 1. Create the Discord application
1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** → name it **Shadow Bot**.
2. Open **Bot** → **Reset Token** and copy the token (keep it secret!).
3. On the same **Bot** page, enable these **Privileged Gateway Intents**:
   - ✅ **SERVER MEMBERS INTENT**
   - ✅ **MESSAGE CONTENT INTENT** *(required — the bot reads messages to roll token drops)*

### 2. Invite the bot to your server
Replace `YOUR_APP_ID` (found in **General Information → Application ID**) and open:

```
https://discord.com/oauth2/authorize?client_id=YOUR_APP_ID&scope=bot%20applications.commands&permissions=277025507392
```

That permission set covers: View Channels, Send Messages, Embed Links, Add Reactions, Manage Roles *(to grant role/VIP rewards)*. If you don't want role rewards, `permissions=1024+8192+16384+64 = 21216` is enough.

### 3. Configure and run

```bash
# Requirements: Node.js 18 or newer
git clone https://github.com/Prime-dev01/Shadow-bot.git
cd Shadow-bot
npm install

cp .env.example .env       # Windows: copy .env.example .env
# Edit .env and paste your bot token into DISCORD_TOKEN
```

Register the slash commands, then start the bot:

```bash
npm run deploy     # global registration (can take up to ~1 hour to appear)
npm start
```

While testing, you can make commands appear **instantly** on one server:

```bash
npm run deploy:guild -- --guild YOUR_SERVER_ID
```

`YOUR_SERVER_ID`: enable Developer Mode in Discord (Settings → Advanced), then right-click your server → **Copy Server ID**.

### 4. First-time admin setup in Discord
1. `/setannounce #events` — where event and luck announcements are posted.
2. `/addreward` a few times to fill the chest, e.g.:
   - `/addreward rarity:Common name:Pocket Change type:tokens amount:5`
   - `/addreward rarity:Rare name:Shadow Blade type:item`
   - `/addreward rarity:Legendary name:VIP Access type:role role:@VIP`
   - `/addreward rarity:Mythic name:Custom Nitro Gift type:custom`
3. `/setchestprice 10` — chest cost.
4. Optionally `/setluck 1.2` for a permanent small luck edge.

You're done — members can now chat, earn tokens, and open chests.

---

## 🖥️ Hosting (including free hosts)

The bot is a plain Node.js process, so it runs anywhere Node 18+ is available. **Important:** SQLite stores data in the `data/` folder — pick a host with a **persistent disk**, otherwise balances reset on every restart.

Popular options:
- **Your own VPS / PC** (`npm start`, optionally with `pm2 start index.js --name shadow-bot` for auto-restart).
- **Railway / Render / Fly.io** — create a service from the repo, set `DISCORD_TOKEN` as an environment variable, and attach a persistent volume mounted at `/app/data` (or set `SHADOW_DATA_DIR` to the mount path).
- **Pterodactyl-based free hosts** — upload the files, set the startup command to `npm start`, add `DISCORD_TOKEN` as a variable, and make sure the host keeps files between restarts.

### Crash recovery
- The bot handles `unhandledRejection`, client and shard errors, and logs them instead of dying.
- On SIGINT/SIGTERM it closes the database cleanly (WAL mode, transactional writes), so no data is corrupted by crashes or restarts.
- Luck boosts and events store absolute timestamps: if the bot is down when a boost should expire or a scheduled boost should start, everything catches up automatically on the next scheduler tick (every 30 seconds).
- For maximum uptime run it under a process manager (`pm2 start index.js --name shadow-bot`) — PM2 restarts the bot automatically after crashes and on reboot.

---

## ⚙️ How the systems work

### Token drops
- Eligible message = not a bot, in a server, at least 5 characters.
- 1% drop chance, max 1 found drop per member per 60 seconds (anti-spam), 🪙 reaction marks the win.
- During a Double Token event, drops and `/daily` pay the event multiplier.

### Chest rolls
1. Rarity is rolled from base weights — Common 60, Rare 25, Epic 10, Legendary 4, Mythic 1.
2. Every rarity above Common is multiplied by **total luck × bonus-event multiplier**, so luck and events make rare tiers more likely.
3. A reward is then picked from that rarity by its `weight`.
4. Rarities with no configured rewards are skipped automatically, so you can run a pool with any subset of tiers.

### Luck
- `total = base luck + Σ(each active boost multiplier − 1)`, clamped to 1–10.
- Boosts expire by timestamp, scheduled boosts self-start, and both are announced if `/setannounce` is configured.

### Anti-exploit
- Admin commands are double-protected: Discord-level **Manage Server** permission *and* a runtime check.
- All amounts are validated and clamped; balances can't go negative or exceed safe limits.
- Chest opening is a SQLite transaction (check → charge → roll → pay), plus a 3-second per-user cooldown.
- Daily claims are stored server-side with timestamps — spamming `/daily` does nothing.

---

## 📁 Project structure

```
shadow-bot/
├── index.js              # Bot entrypoint: client, handlers, scheduler, shutdown
├── deploy-commands.js    # Slash command registration script
├── package.json
├── .env.example          # Copy to .env
├── src/
│   ├── constants.js      # All tunable numbers and rarity metadata
│   ├── database.js       # SQLite schema + all data access
│   ├── economy.js        # Message token drops
│   ├── chest.js          # Chest rolls and reward application
│   ├── scheduler.js      # Boost/event expiry + announcements
│   ├── utils.js          # Embeds, duration parsing, permission checks
│   └── commandLoader.js
└── commands/             # One file per slash command (25 commands)
```

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| Commands don't appear | Run `npm run deploy`, wait up to an hour, or use `npm run deploy:guild -- --guild ID` for instant registration. Re-invite the bot with the `applications.commands` scope (the invite link above includes it). |
| "Used disallowed intents" on startup | Enable **MESSAGE CONTENT INTENT** (and **SERVER MEMBERS INTENT**) in the Developer Portal → Bot page. |
| Role rewards fail | Move the bot's role **above** the reward role in Server Settings → Roles, and make sure it has **Manage Roles**. |
| Tokens reset after restart | Your host wipes files between restarts. Move to a host with persistent storage (see Hosting). |
| `DISCORD_TOKEN is missing` | Copy `.env.example` to `.env` and paste your token. |

---

Built for the **Shadow Community**. Have fun! 🌑

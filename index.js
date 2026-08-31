const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const PREFIX = '!';
const PLAYERS_PER_PAGE = 25;
const COLS = 2; // jumlah grup per halaman embed

// ─── Helper: ambil ping color ─────────────────────────────────────────────────
function pingColor(ms) {
  if (ms === null || ms === undefined) return '⚫';
  if (ms <= 60) return '🟢';
  if (ms <= 100) return '🟡';
  return '🔴';
}

// ─── Helper: fetch players dari cfx.re ────────────────────────────────────────
async function fetchPlayers(serverCode) {
  // cfx.re public API: https://servers-frontend.fivem.net/api/servers/single/<code>
  const infoUrl = `https://servers-frontend.fivem.net/api/servers/single/${serverCode}`;
  const playersUrl = `https://${serverCode}.users.cfx.re/players.json`;

  let serverName = serverCode.toUpperCase();
  let maxPlayers = 0;

  try {
    const infoRes = await fetch(infoUrl);
    if (infoRes.ok) {
      const info = await infoRes.json();
      serverName = info?.Data?.hostname?.replace(/\^[0-9]/g, '') || serverName;
      maxPlayers = info?.Data?.svMaxclients || 0;
    }
  } catch (_) {}

  // Fetch player list langsung dari server endpoint
  const res = await fetch(playersUrl, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Server tidak ditemukan atau offline (${res.status})`);

  const players = await res.json();
  return { players, serverName, maxPlayers };
}

// ─── Helper: filter & sort players ───────────────────────────────────────────
function filterPlayers(players, keyword) {
  if (!keyword) return players;
  const kw = keyword.toLowerCase();
  return players.filter(p => p.name?.toLowerCase().includes(kw));
}

// ─── Helper: buat embed halaman ───────────────────────────────────────────────
function buildEmbed(filtered, page, totalPages, serverName, totalOnline, maxPlayers, keyword) {
  const start = page * PLAYERS_PER_PAGE;
  const pageData = filtered.slice(start, start + PLAYERS_PER_PAGE);

  // Bagi jadi 2 grup / kolom
  const half = Math.ceil(pageData.length / COLS);
  const groups = [pageData.slice(0, half), pageData.slice(half)];

  const embed = new EmbedBuilder()
    .setTitle(`🌐 ${serverName} — Mencari: **${keyword || '*'}**`)
    .setColor(0x2f80ed)
    .setTimestamp()
    .setFooter({ text: `Halaman ${page + 1}/${totalPages} • Total: ${filtered.length} pemain • Real-time Data` });

  // Baris info server
  embed.setDescription(
    `🖥️ ${serverName}\n👥 **${totalOnline}/${maxPlayers || '?'}** Pemain Online`
  );

  groups.forEach((group, i) => {
    if (!group.length) return;
    const lines = group.map(p => {
      const dot = pingColor(p.ping);
      const ping = p.ping != null ? `${p.ping}ms` : 'N/A';
      return `${dot} \`${String(p.id).padStart(4)}\` **${p.name}** ${ping}`;
    });
    embed.addFields({
      name: `📋 Grup ${i + 1}`,
      value: lines.join('\n'),
      inline: true,
    });
  });

  return embed;
}

// ─── Command: !player <serverCode> <keyword> ──────────────────────────────────
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const cmd = args.shift().toLowerCase();

  if (cmd !== 'player') return;

  const serverCode = args.shift();
  const keyword = args.join(' ');

  if (!serverCode) {
    return message.reply('❌ Format: `!player <kode_server> <keyword>`\nContoh: `!player ime bfl`');
  }

  const loadingMsg = await message.reply('🔍 Mencari pemain...');

  try {
    const { players, serverName, maxPlayers } = await fetchPlayers(serverCode);
    const filtered = filterPlayers(players, keyword);

    if (!filtered.length) {
      return loadingMsg.edit(`❌ Tidak ada pemain dengan keyword **${keyword || '*'}** di server **${serverName}**.`);
    }

    const totalPages = Math.ceil(filtered.length / PLAYERS_PER_PAGE);
    let currentPage = 0;

    const embed = buildEmbed(filtered, currentPage, totalPages, serverName, players.length, maxPlayers, keyword);
    const reply = await loadingMsg.edit({ content: '', embeds: [embed] });

    // Kalau cuma 1 halaman, tidak perlu pagination
    if (totalPages <= 1) return;

    // Tambah reaction untuk pagination
    await reply.react('⬅️');
    await reply.react('➡️');

    const filter = (reaction, user) =>
      ['⬅️', '➡️'].includes(reaction.emoji.name) && user.id === message.author.id;

    const collector = reply.createReactionCollector({ filter, time: 60_000 });

    collector.on('collect', async (reaction, user) => {
      reaction.users.remove(user.id).catch(() => {});

      if (reaction.emoji.name === '➡️' && currentPage < totalPages - 1) currentPage++;
      else if (reaction.emoji.name === '⬅️' && currentPage > 0) currentPage--;
      else return;

      const newEmbed = buildEmbed(filtered, currentPage, totalPages, serverName, players.length, maxPlayers, keyword);
      await reply.edit({ embeds: [newEmbed] });
    });

    collector.on('end', () => {
      reply.reactions.removeAll().catch(() => {});
    });

  } catch (err) {
    console.error(err);
    loadingMsg.edit(`❌ Gagal mengambil data: **${err.message}**`);
  }
});

// ─── Ready ────────────────────────────────────────────────────────────────────
client.once('ready', () => {
  console.log(`✅ Bot online sebagai ${client.user.tag}`);
  client.user.setActivity('!player <server> <keyword>', { type: 3 }); // WATCHING
});

client.login(process.env.DISCORD_TOKEN);

const { Client, GatewayIntentBits, PermissionsBitField, ChannelType } = require('discord.js');
const http = require('http');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const PREFIX = '.';

client.once('ready', () => {
  console.log(`Bot aktif! Giriş yapılan hesap: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();

  if (command === 'sablonkur') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply('Bu komutu sadece yöneticiler kullanabilir.');
    }

    const guild = message.guild;
    const everyone = guild.roles.everyone.id;

    const sadeceOku = [
      {
        id: everyone,
        allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.ReadMessageHistory, PermissionsBitField.Flags.AddReactions],
        deny: [PermissionsBitField.Flags.SendMessages]
      }
    ];

    const yazabilir = [
      {
        id: everyone,
        allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.ReadMessageHistory, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.AddReactions, PermissionsBitField.Flags.AttachFiles],
        deny: []
      }
    ];

    const gizli = [
      {
        id: everyone,
        deny: [PermissionsBitField.Flags.ViewChannel]
      }
    ];

    const yapi = [
      { kategori: '📜 ┊ BAŞLANGIÇ', kanallar: [
        ['👋┊hoş-geldin', sadeceOku],
        ['📜┊kurallar', sadeceOku],
        ['📢┊duyurular', sadeceOku],
        ['🎭┊rol-al', sadeceOku],
        ['✅┊kayıt-ol', yazabilir]
      ]},
      { kategori: '💬 ┊ SOHBET', kanallar: [
        ['💬┊genel-sohbet', yazabilir],
        ['📷┊medya', yazabilir],
        ['😂┊mizah', yazabilir],
        ['🎮┊oyun-sohbet', yazabilir],
        ['🤖┊bot-komut', yazabilir]
      ]},
      { kategori: '🕌 ┊ İSLAMİ', kanallar: [
        ['📖┊ayet-ve-hadis', sadeceOku],
        ['🤲┊dua-istekleri', yazabilir],
        ['❓┊soru-cevap', yazabilir],
        ['📚┊ilmihal', sadeceOku],
        ['🕌┊namaz-vakitleri', sadeceOku],
        ['🌙┊cuma-mesajları', yazabilir]
      ]},
      { kategori: '🛡️ ┊ YÖNETİM', kanallar: [
        ['🛡️┊yetkili-sohbet', gizli],
        ['📝┊log', gizli],
        ['🚨┊şikayetler', gizli]
      ]}
    ];

    await message.reply('⏳ Şablon kuruluyor, biraz bekle...');

    for (const item of yapi) {
      const kat = await guild.channels.create({
        name: item.kategori,
        type: ChannelType.GuildCategory
      });

      for (const [kanalAdi, izin] of item.kanallar) {
        await guild.channels.create({
          name: kanalAdi,
          type: ChannelType.GuildText,
          parent: kat.id,
          permissionOverwrites: izin
        });
      }
    }

    const sesKat = await guild.channels.create({
      name: '🔊 ┊ SES KANALLARI',
      type: ChannelType.GuildCategory
    });

    await guild.channels.create({ name: '🔊┊Sohbet Odası 1', type: ChannelType.GuildVoice, parent: sesKat.id });
    await guild.channels.create({ name: '🔊┊Sohbet Odası 2', type: ChannelType.GuildVoice, parent: sesKat.id });
    await guild.channels.create({
      name: '📖┊Kur\'an Dinleme',
      type: ChannelType.GuildVoice,
      parent: sesKat.id,
      permissionOverwrites: [
        {
          id: everyone,
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.Connect],
          deny: [PermissionsBitField.Flags.Speak]
        }
      ]
    });

    await message.channel.send('✅ Şablon ve kanal izinleri kuruldu!');
  }
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('HATA: DISCORD_TOKEN ortam değişkeni bulunamadı!');
} else {
  client.login(token);
}

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif!');
}).listen(PORT, () => {
  console.log(`HTTP sunucusu ${PORT} portunda çalışıyor.`);
});
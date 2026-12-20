const { Client, GatewayIntentBits, PermissionsBitField, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const http = require('http');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const PREFIX = '.';

client.once('ready', () => {
  console.log(`Bot aktif! ${client.user.tag}`);
});

// Yeni katılanlara Kayıtsız rolü ver
client.on('guildMemberAdd', async (member) => {
  const rol = member.guild.roles.cache.find(r => r.name === 'Kayıtsız');
  if (rol) await member.roles.add(rol).catch(() => null);
});

// Butonlara basınca çalışır
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  const guild = interaction.guild;
  const member = interaction.member;

  const rolIsimleri = {
    sunni: 'Sünni',
    sii: 'Şii',
    kadin: 'Kadın',
    erkek: 'Erkek'
  };

  const secilen = rolIsimleri[interaction.customId];
  if (!secilen) return;

  // Aynı gruptan eski rolü sil
  if (interaction.customId === 'sunni' || interaction.customId === 'sii') {
    for (const isim of ['Sünni', 'Şii']) {
      const r = guild.roles.cache.find(x => x.name === isim);
      if (r && member.roles.cache.has(r.id)) await member.roles.remove(r).catch(() => null);
    }
  }
  if (interaction.customId === 'kadin' || interaction.customId === 'erkek') {
    for (const isim of ['Kadın', 'Erkek']) {
      const r = guild.roles.cache.find(x => x.name === isim);
      if (r && member.roles.cache.has(r.id)) await member.roles.remove(r).catch(() => null);
    }
  }

  const rol = guild.roles.cache.find(r => r.name === secilen);
  if (rol) await member.roles.add(rol).catch(() => null);

  // İkisini de seçti mi kontrol et
  const guncel = await guild.members.fetch(member.id);
  const mezhepVar = guncel.roles.cache.some(r => r.name === 'Sünni' || r.name === 'Şii');
  const cinsiyetVar = guncel.roles.cache.some(r => r.name === 'Kadın' || r.name === 'Erkek');

  if (mezhepVar && cinsiyetVar) {
    const uyeRol = guild.roles.cache.find(r => r.name === 'Üye');
    const kayitsizRol = guild.roles.cache.find(r => r.name === 'Kayıtsız');
    if (uyeRol) await guncel.roles.add(uyeRol).catch(() => null);
    if (kayitsizRol) await guncel.roles.remove(kayitsizRol).catch(() => null);
    return interaction.reply({ content: '✅ Kaydın tamamlandı! Artık bütün kanalları görebilirsin.', ephemeral: true });
  }

  return interaction.reply({ content: `✅ **${secilen}** rolün verildi. Diğer seçimi de yap.`, ephemeral: true });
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
    await message.reply('⏳ Bütün kanallar siliniyor ve şablon kuruluyor...');

    // Rolleri oluştur (varsa dokunma)
    async function rolAlVeyaOlustur(isim, renk) {
      let rol = guild.roles.cache.find(r => r.name === isim);
      if (!rol) rol = await guild.roles.create({ name: isim, color: renk });
      return rol;
    }

    const kayitsiz = await rolAlVeyaOlustur('Kayıtsız', 0x808080);
    const uye = await rolAlVeyaOlustur('Üye', 0x00FF00);
    await rolAlVeyaOlustur('Sünni', 0x3498DB);
    await rolAlVeyaOlustur('Şii', 0x2ECC71);
    await rolAlVeyaOlustur('Kadın', 0xFF69B4);
    await rolAlVeyaOlustur('Erkek', 0x2980B9);

    const everyone = guild.roles.everyone.id;
    const F = PermissionsBitField.Flags;

    // İzin tipleri
    const kayitKanali = [ // sadece Kayıtsız görür
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.SendMessages] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];
    const rolSecKanali = [ // sadece Kayıtsız görür, yazamaz
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, allow: [F.ViewChannel, F.ReadMessageHistory], deny: [F.SendMessages] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];
    const uyeSadeceOku = [ // sadece Üye görür, yazamaz
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.AddReactions], deny: [F.SendMessages] }
    ];
    const uyeYazabilir = [ // sadece Üye görür ve yazar
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.SendMessages, F.AddReactions, F.AttachFiles] }
    ];
    const gizli = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];

    // Bütün kanalları sil
    const kanallar = Array.from(guild.channels.cache.values());
    for (const kanal of kanallar) {
      await kanal.delete().catch(() => null);
    }

    const yapi = [
      { kategori: '📜 ┊ KAYIT', kanallar: [
        ['✅┊kayıt-ol', kayitKanali],
        ['🎭┊rol-seç', rolSecKanali]
      ]},
      { kategori: '📜 ┊ BAŞLANGIÇ', kanallar: [
        ['👋┊hoş-geldin', uyeSadeceOku],
        ['📜┊kurallar', uyeSadeceOku],
        ['📢┊duyurular', uyeSadeceOku]
      ]},
      { kategori: '🕌 ┊ İSLAMİ', kanallar: [
        ['📖┊ayet-ve-hadis', uyeSadeceOku],
        ['🤲┊dua-istekleri', uyeYazabilir],
        ['❓┊soru-cevap', uyeYazabilir],
        ['📚┊ilmihal', uyeSadeceOku],
        ['🕌┊namaz-vakitleri', uyeSadeceOku],
        ['🌙┊cuma-mesajları', uyeYazabilir]
      ]},
      { kategori: '💬 ┊ SOHBET', kanallar: [
        ['💬┊genel-sohbet', uyeYazabilir],
        ['📷┊medya', uyeYazabilir],
        ['😂┊mizah', uyeYazabilir],
        ['🎮┊oyun-sohbet', uyeYazabilir],
        ['🤖┊bot-komut', uyeYazabilir]
      ]},
      { kategori: '🛡️ ┊ YÖNETİM', kanallar: [
        ['🛡️┊yetkili-sohbet', gizli],
        ['📝┊log', gizli],
        ['🚨┊şikayetler', gizli]
      ]}
    ];

    let rolSecKanal = null;

    for (const item of yapi) {
      const kat = await guild.channels.create({ name: item.kategori, type: ChannelType.GuildCategory });
      for (const [kanalAdi, izin] of item.kanallar) {
        const yeniKanal = await guild.channels.create({
          name: kanalAdi,
          type: ChannelType.GuildText,
          parent: kat.id,
          permissionOverwrites: izin
        });
        if (kanalAdi.includes('rol-seç')) rolSecKanal = yeniKanal;
      }
    }

    const sesKat = await guild.channels.create({
      name: '🔊 ┊ SES KANALLARI',
      type: ChannelType.GuildCategory,
      permissionOverwrites: [
        { id: everyone, deny: [F.ViewChannel] },
        { id: uye.id, allow: [F.ViewChannel, F.Connect, F.Speak] }
      ]
    });
    await guild.channels.create({ name: '🔊┊Sohbet Odası 1', type: ChannelType.GuildVoice, parent: sesKat.id });
    await guild.channels.create({ name: '🔊┊Sohbet Odası 2', type: ChannelType.GuildVoice, parent: sesKat.id });

    // Rol seç butonlarını gönder
    if (rolSecKanal) {
      const satir1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('sunni').setLabel('Sünni').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('sii').setLabel('Şii').setStyle(ButtonStyle.Success)
      );
      const satir2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('kadin').setLabel('Kadın').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('erkek').setLabel('Erkek').setStyle(ButtonStyle.Secondary)
      );

      await rolSecKanal.send({
        content: '🎭 **Kayıt olmak için 2 seçim yap:**\n\n1️⃣ Mezhebini seç: **Sünni** veya **Şii**\n2️⃣ **Kadın** veya **Erkek** seç\n\nİkisini de seçince diğer kanallar açılacak.',
        components: [satir1, satir2]
      });
    }

    console.log('Şablon kuruldu!');
  }
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('HATA: DISCORD_TOKEN bulunamadı!');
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
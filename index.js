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

client.on('guildMemberAdd', async (member) => {
  const rol = member.guild.roles.cache.find(r => r.name === 'Kayıtsız');
  if (rol) await member.roles.add(rol).catch(() => null);

  const kanal = member.guild.channels.cache.find(c => c.name.includes('kayıt-ol'));
  if (kanal) {
    kanal.send(`👋 Hoş geldin ${member}!\nKayıt olmak için **🎭┊rol-seç** kanalına git ve 2 seçim yap.`).catch(() => null);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  const guild = interaction.guild;
  const member = interaction.member;

  const rolIsimleri = { sunni: 'Sünni', sii: 'Şii', kadin: 'Kadın', erkek: 'Erkek' };
  const secilen = rolIsimleri[interaction.customId];
  if (!secilen) return;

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

  const guncel = await guild.members.fetch(member.id);
  const mezhepVar = guncel.roles.cache.some(r => r.name === 'Sünni' || r.name === 'Şii');
  const cinsiyetVar = guncel.roles.cache.some(r => r.name === 'Kadın' || r.name === 'Erkek');

  if (mezhepVar && cinsiyetVar) {
    const uyeRol = guild.roles.cache.find(r => r.name === 'Üye');
    const kayitsizRol = guild.roles.cache.find(r => r.name === 'Kayıtsız');
    if (uyeRol) await guncel.roles.add(uyeRol).catch(() => null);
    if (kayitsizRol) await guncel.roles.remove(kayitsizRol).catch(() => null);

    const hosGeldin = guild.channels.cache.find(c => c.name.includes('hoş-geldin'));
    if (hosGeldin) hosGeldin.send(`🌙 ${guncel} aramıza katıldı, hoş geldin!`).catch(() => null);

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
    await message.reply('⏳ Kanallar siliniyor ve şablon kuruluyor...');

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

    const kayitKanali = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.SendMessages] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];
    const rolSecKanali = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, allow: [F.ViewChannel, F.ReadMessageHistory], deny: [F.SendMessages] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];
    const uyeSadeceOku = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.AddReactions], deny: [F.SendMessages] }
    ];
    const uyeYazabilir = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, allow: [F.ViewChannel, F.ReadMessageHistory, F.SendMessages, F.AddReactions, F.AttachFiles] }
    ];
    const gizli = [
      { id: everyone, deny: [F.ViewChannel] },
      { id: kayitsiz.id, deny: [F.ViewChannel] },
      { id: uye.id, deny: [F.ViewChannel] }
    ];

    // Kanallara atılacak hazır mesajlar
    const mesajlar = {
      'kayıt-ol': `✅ **KAYIT OL**\n\nHoş geldin! Şu an sadece bu kanalı ve **🎭┊rol-seç** kanalını görebiliyorsun.\n\nKayıt olmak için **🎭┊rol-seç** kanalına git:\n1️⃣ **Sünni** veya **Şii** seç\n2️⃣ **Kadın** veya **Erkek** seç\n\nİkisini de seçince diğer bütün kanallar açılacak.`,
      'kurallar': `📜 **SUNUCU KURALLARI**\n\n1. Küfür, hakaret ve argo kesinlikle yasaktır.\n2. Dinle ve Peygamberimizle (s.a.v) alay etmek yasaktır. Direkt ban.\n3. Mezhep kavgası ve birbirini tekfir etmek yasaktır. Sünni de Şii de kardeşimizdir.\n4. Siyasi tartışma yasaktır.\n5. Özelden rahatsız etmek, DM'den yazmak yasaktır.\n6. Reklam yapmak yasaktır. İzinsiz sunucu linki atma.\n7. Spam, flood ve caps lock ile yazmak yasaktır.\n8. +18 içerik, fotoğraf ve video kesinlikle yasaktır.\n9. Yetkililere saygısızlık yapma.\n\nKurallara uymayanlar uyarılır, devam ederse banlanır.`,
      'hoş-geldin': `👋 **HOŞ GELDİNİZ**\n\n🌙 Sunucumuza hoş geldiniz.\nÖnce **📜┊kurallar** kanalını okuyun, sonra sohbete katılın.\n\nAllah razı olsun, iyi sohbetler dileriz.`,
      'duyurular': `📢 **DUYURULAR**\n\nBütün önemli duyurular buradan yapılacak.\nBildirimleri açık tutmayı unutmayın.`,
      'ayet-ve-hadis': `📖 **AYET VE HADİS**\n\n> "Şüphesiz Allah, sabredenlerle beraberdir." (Bakara, 153)\n\n> "Müslüman, Müslüman'ın kardeşidir. Ona zulmetmez, onu yardımsız bırakmaz." (【entity-Buhari¦canonical_name=Buhari】, Müslim)`,
      'dua-istekleri': `🤲 **DUA İSTEKLERİ**\n\nDua istediğiniz konuyu buraya yazın, kardeşlerimiz sizin için dua etsin.\nBirbirimize dua etmeyi unutmayalım.`,
      'soru-cevap': `❓ **SORU - CEVAP**\n\nDini sorularınızı buraya yazabilirsiniz.\nBilmediğiniz konuda kesin konuşmayın, kaynak gösterin.`,
      'ilmihal': `📚 **İLMİHAL**\n\nTemel dini bilgiler burada paylaşılacak.\nAbdest, namaz, oruç gibi konular buradan takip edilebilir.`,
      'namaz-vakitleri': `🕌 **NAMAZ VAKİTLERİ**\n\nNamaz vakitleri buradan paylaşılacak.\nKendi şehrinizin vaktini kontrol etmeyi unutmayın.`,
      'cuma-mesajları': `🌙 **CUMA MESAJLARI**\n\nCuma mesajlarınızı buraya yazabilirsiniz.\nHayırlı Cumalar.`,
      'genel-sohbet': `💬 **GENEL SOHBET**\n\nSelamün aleyküm! Sohbet buradan başlıyor.\nNasılsınız, gününüz nasıl geçiyor?`,
      'medya': `📷 **MEDYA**\n\nFotoğraf ve videolarınızı buraya atabilirsiniz.\n+18 ve uygunsuz içerik yasaktır.`,
      'mizah': `😂 **MİZAH**\n\nKomik paylaşımlar buraya.\nDinle alay eden mizah kesinlikle yasaktır.`,
      'oyun-sohbet': `🎮 **OYUN SOHBET**\n\nOyun muhabbeti buradan yapılır.`,
      'bot-komut': `🤖 **BOT KOMUT**\n\nBot komutlarını buraya yazın, genel sohbeti kirletmeyin.`
    };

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

        // Hazır mesajı at ve sabitle
        for (const anahtar in mesajlar) {
          if (kanalAdi.includes(anahtar)) {
            const mesaj = await yeniKanal.send(mesajlar[anahtar]).catch(() => null);
            if (mesaj) await mesaj.pin().catch(() => null);
          }
        }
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

    if (rolSecKanal) {
      const satir1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('sunni').setLabel('Sünni').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('sii').setLabel('Şii').setStyle(ButtonStyle.Success)
      );
      const satir2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('kadin').setLabel('Kadın').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('erkek').setLabel('Erkek').setStyle(ButtonStyle.Secondary)
      );

      const mesaj = await rolSecKanal.send({
        content: '🎭 **Kayıt olmak için 2 seçim yap:**\n\n1️⃣ Mezhebini seç: **Sünni** veya **Şii**\n2️⃣ **Kadın** veya **Erkek** seç\n\nİkisini de seçince diğer kanallar açılacak.',
        components: [satir1, satir2]
      });
      await mesaj.pin().catch(() => null);
    }

    console.log('Şablon ve mesajlar kuruldu!');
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
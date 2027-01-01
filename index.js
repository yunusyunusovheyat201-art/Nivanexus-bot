const { Client, GatewayIntentBits } = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once("ready", () => {
  console.log(`Bot çalışıyor: ${client.user.tag}`);
});

let sablonKuruluyor = false;

client.on("messageCreate", async (message) => {
  if (message.author.bot || !message.guild) return;
  if (message.content !== ".sablonkur") return;
  if (!message.member.permissions.has("Administrator"))
    return message.reply("Bu komutu sadece yöneticiler kullanabilir.");
  if (sablonKuruluyor) return message.reply("Şablon zaten kuruluyor, bekle.");
  sablonKuruluyor = true;

  try {
    const sunucu = message.guild;

    for (const isim of ["Kayıtsız", "Sünni", "Şii", "Kadın", "Erkek"]) {
      const ayniRoller = [...sunucu.roles.cache.filter(r => r.name === isim).values()];
      for (let i = 1; i < ayniRoller.length; i++) {
        await ayniRoller[i].delete().catch(() => {});
      }
    }

    async function rolBulVeyaOlustur(isim, renk) {
      let rol = sunucu.roles.cache.find(r => r.name === isim);
      if (!rol) rol = await sunucu.roles.create({ name: isim, color: renk });
      return rol;
    }
    const kayitsiz = await rolBulVeyaOlustur("Kayıtsız", 0x808080);
    const sunni = await rolBulVeyaOlustur("Sünni", 0x2ecc71);
    const sii = await rolBulVeyaOlustur("Şii", 0x27ae60);
    await rolBulVeyaOlustur("Kadın", 0xe91e63);
    await rolBulVeyaOlustur("Erkek", 0x3498db);

    for (const kanal of [...sunucu.channels.cache.values()]) {
      await kanal.delete().catch(() => {});
    }

    const herkes = sunucu.roles.everyone.id;
    // Kayıtlılar (Sünni/Şii) görür, kayıtsız göremez
    const gizli = [
      { id: herkes, deny: ["ViewChannel"] },
      { id: kayitsiz.id, deny: ["ViewChannel"] },
      { id: sunni.id, allow: ["ViewChannel", "SendMessages", "Connect", "Speak"] },
      { id: sii.id, allow: ["ViewChannel", "SendMessages", "Connect", "Speak"] },
    ];
    const sadeceKayitsiz = [
      { id: herkes, deny: ["ViewChannel"] },
      { id: kayitsiz.id, allow: ["ViewChannel", "ReadMessageHistory"], deny: ["SendMessages"] },
      { id: sunni.id, deny: ["ViewChannel"] },
      { id: sii.id, deny: ["ViewChannel"] },
    ];
    const sadeceOku = [
      { id: herkes, deny: ["ViewChannel", "SendMessages"] },
      { id: kayitsiz.id, deny: ["ViewChannel"] },
      { id: sunni.id, allow: ["ViewChannel"], deny: ["SendMessages"] },
      { id: sii.id, allow: ["ViewChannel"], deny: ["SendMessages"] },
    ];

    async function kategori(isim, izinler) {
      return sunucu.channels.create({ name: isim, type: 4, permissionOverwrites: izinler });
    }
    async function yazi(isim, kat, izinler) {
      return sunucu.channels.create({ name: isim, type: 0, parent: kat.id, permissionOverwrites: izinler });
    }
    async function ses(isim, kat) {
      return sunucu.channels.create({ name: isim, type: 2, parent: kat.id, permissionOverwrites: gizli, bitrate: 96000 });
    }

    const katKayit = await kategori("📝 ┊ KAYIT", sadeceKayitsiz);
    const kayitOl = await yazi("📝┊kayıt-ol", katKayit, sadeceKayitsiz);
    const rolSec = await yazi("🎭┊rol-seç", katKayit, sadeceKayitsiz);

    const katBilgi = await kategori("📌 ┊ BİLGİ", gizli);
    const kurallar = await yazi("📜┊kurallar", katBilgi, sadeceOku);
    const duyuru = await yazi("📢┊duyuru", katBilgi, sadeceOku);
    const hosGeldin = await yazi("👋┊hoş-geldin", katBilgi, sadeceOku);

    const katIslami = await kategori("🕌 ┊ İSLAMİ", gizli);
    const ayet = await yazi("📖┊ayet", katIslami, sadeceOku);
    const gunlukVideo = await yazi("🎬┊günlük-video", katIslami, sadeceOku);
    const soruCevap = await yazi("❓┊soru-cevap", katIslami, gizli);
    await yazi("🤲┊dua", katIslami, gizli);
    await yazi("📿┊zikir", katIslami, gizli);
    await ses("📖 ┊ Kur'an 7/24", katIslami);
    await ses("🤲 ┊ Zikir", katIslami);
    await ses("🕌 ┊ İlim Meclisi", katIslami);

    const katSohbet = await kategori("💬 ┊ SOHBET", gizli);
    await yazi("💬┊sohbet", katSohbet, gizli);
    await yazi("🖼️┊medya", katSohbet, gizli);
    await yazi("🎮┊oyun", katSohbet, gizli);
    await yazi("🤖┊bot-komut", katSohbet, gizli);
    await yazi("💡┊öneri", katSohbet, gizli);
    await ses("🔊 ┊ Sohbet", katSohbet);
    await ses("🔊 ┊ Sohbet 2", katSohbet);
    await ses("🎮 ┊ Oyun", katSohbet);
    await ses("💤 ┊ AFK", katSohbet);

    await kayitOl.send("**Esselamu aleykum!**\nSunucuya hoş geldin. Kayıt olmak için **rol-seç** kanalından mezhebini ve cinsiyetini seç. İkisini de seçince kanallar açılır.");
    await rolSec.send({
      content: "**Mezhebini seç:**",
      components: [{ type: 1, components: [
        { type: 2, style: 3, label: "Sünni", custom_id: "mezhep_Sünni" },
        { type: 2, style: 3, label: "Şii", custom_id: "mezhep_Şii" },
      ]}],
    });
    await rolSec.send({
      content: "**Cinsiyetini seç:**",
      components: [{ type: 1, components: [
        { type: 2, style: 1, label: "Erkek", custom_id: "cinsiyet_Erkek" },
        { type: 2, style: 4, label: "Kadın", custom_id: "cinsiyet_Kadın" },
      ]}],
    });
    await kurallar.send("**📜 KURALLAR**\n1. Küfür, hakaret ve mezhep kavgası yasaktır.\n2. Sünni ve Şii kardeştir, fitne çıkaran atılır.\n3. +18, panel, ifşa ve kişisel bilgi paylaşmak yasaktır.\n4. Reklam sadece yöneticiden izinle yapılır.\n5. Herkese saygılı ol, burası Allah rızası için kuruldu.");
    await duyuru.send("**📢 Duyurular**\nSunucu duyuruları buradan paylaşılacak.");
    await hosGeldin.send("**👋 Hoş geldin!**\nAramıza katılan kardeşlerimiz burada karşılanır.");
    await ayet.send("**📖 Günün Ayeti**\nHer gün buraya bir ayet atılacak inşallah.");
    await gunlukVideo.send("**🎬 Günün Videosu**\nHer gün buraya İslami bir video/edit atılacak inşallah.");
    await soruCevap.send("**❓ Soru sorarken mezhebini belirt:** Sünni misin, Şii misin? Ona göre cevap verilsin, kavga çıkmasın.");
  } catch (hata) {
    console.log("Şablon hatası:", hata);
  } finally {
    sablonKuruluyor = false;
  }
});

client.on("guildMemberAdd", async (uye) => {
  const rol = uye.guild.roles.cache.find(r => r.name === "Kayıtsız");
  if (!rol) return console.log("Kayıtsız rolü bulunamadı!");
  await uye.roles.add(rol).catch(hata => console.log("Otorol hatası:", hata.message));
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;
  const [tur, isim] = interaction.customId.split("_");
  if (tur !== "mezhep" && tur !== "cinsiyet") return;

  const uye = interaction.member;
  const rol = interaction.guild.roles.cache.find(r => r.name === isim);
  if (!rol) return interaction.reply({ content: "Rol bulunamadı.", ephemeral: true });

  const grup = tur === "mezhep" ? ["Sünni", "Şii"] : ["Kadın", "Erkek"];
  for (const eskiIsim of grup) {
    const eski = interaction.guild.roles.cache.find(r => r.name === eskiIsim);
    if (eski && uye.roles.cache.has(eski.id)) await uye.roles.remove(eski);
  }
  await uye.roles.add(rol);

  const mezhepVar = ["Sünni", "Şii"].some(i => uye.roles.cache.some(r => r.name === i) || i === isim);
  const cinsiyetVar = ["Kadın", "Erkek"].some(i => uye.roles.cache.some(r => r.name === i) || i === isim);
  if (mezhepVar && cinsiyetVar) {
    const kayitsiz = interaction.guild.roles.cache.find(r => r.name === "Kayıtsız");
    if (kayitsiz) await uye.roles.remove(kayitsiz).catch(() => {});
    return interaction.reply({ content: "✅ Kaydın tamamlandı, kanallar açıldı. Hoş geldin!", ephemeral: true });
  }
  return interaction.reply({ content: `✅ ${isim} rolü verildi. Diğerini de seç.`, ephemeral: true });
});

client.login(process.env.TOKEN);
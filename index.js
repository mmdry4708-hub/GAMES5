const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

// 📂 ملفات
const riddles = require('./riddles.json');
const islamQuestions = require('./islam.json');
const words = require('./words.json');

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

const prefix = "!";

let points = {};
let streak = {};
let activeGame = null;
let challengeMode = false;

// 🧠 تنظيف النص (يشيل المسافات)
const normalize = txt => txt.replace(/\s+/g, "").toLowerCase();

client.on('ready', () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// 🎯 نقاط
function givePoints(userId, base = 10) {
    streak[userId] = (streak[userId] || 0) + 1;
    let total = base + (streak[userId] * 2);
    points[userId] = (points[userId] || 0) + total;
    return { total, streak: streak[userId] };
}

// ⚡ بونص سرعة
function speedBonus(timeLeft) {
    if (timeLeft > 7000) return 5;
    if (timeLeft > 4000) return 3;
    return 1;
}

// 🌍 اعلام
const flags = [
["السعودية","sa"],["الكويت","kw"],["مصر","eg"],["العراق","iq"],
["الإمارات","ae"],["قطر","qa"],["البحرين","bh"],["عمان","om"],
["فرنسا","fr"],["ألمانيا","de"],["إيطاليا","it"],["إسبانيا","es"],
["بريطانيا","gb"],["امريكا","us"],["كندا","ca"],
["البرازيل","br"],["الأرجنتين","ar"],["اليابان","jp"],
["الصين","cn"],["الهند","in"],["تركيا","tr"],["روسيا","ru"]
];

// 🎮 لغز / دين
function startGame(channel, list, title) {
    return new Promise(resolve => {
        activeGame = true;

        let item = list[Math.floor(Math.random() * list.length)];
        let startTime = Date.now();
        let answered = false;

        channel.send(`${title}\n\n${item.q}`);

        const collector = channel.createMessageCollector({ time: 10000 });

        collector.on('collect', m => {
            if (answered || m.author.bot) return;

            if (normalize(m.content).includes(normalize(item.a))) {
                answered = true;

                let bonus = speedBonus(10000 - (Date.now() - startTime));
                let res = givePoints(m.author.id, 10 + bonus);

                channel.send(`🏆 ${m.author}
💰 +${res.total}
⚡ +${bonus}
🔥 ستريك: ${res.streak}`);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) channel.send(`⏰ الإجابة: ${item.a}`);
            activeGame = null;
            setTimeout(resolve, 2000);
        });
    });
}

// ✍️ أسرع (يدعم المسافات)
function startTypingGame(channel) {
    return new Promise(resolve => {
        activeGame = true;

        let word = words[Math.floor(Math.random() * words.length)];
        let startTime = Date.now();
        let answered = false;

        channel.send(`🔥🔥 اكتب بسرعة 🔥🔥\n\n✍️ **${word}**`);

        const collector = channel.createMessageCollector({ time: 10000 });

        collector.on('collect', m => {
            if (answered || m.author.bot) return;

            if (normalize(m.content) === normalize(word)) {
                answered = true;

                let bonus = speedBonus(10000 - (Date.now() - startTime));
                let res = givePoints(m.author.id, 10 + bonus);

                channel.send(`🏆 ${m.author}
💰 +${res.total}
⚡ +${bonus}
🔥 ستريك: ${res.streak}`);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) channel.send("⏰ انتهى الوقت!");
            activeGame = null;
            setTimeout(resolve, 2000);
        });
    });
}

// 🌍 اعلام
function startFlagGame(channel) {
    return new Promise(resolve => {
        activeGame = true;

        let f = flags[Math.floor(Math.random() * flags.length)];
        let answered = false;

        const embed = new EmbedBuilder()
            .setTitle("🌍 خمن الدولة")
            .setImage(`https://flagcdn.com/w640/${f[1]}.png`);

        channel.send({ embeds: [embed] });

        const collector = channel.createMessageCollector({ time: 10000 });

        collector.on('collect', m => {
            if (answered || m.author.bot) return;

            if (normalize(m.content).includes(normalize(f[0]))) {
                answered = true;

                let res = givePoints(m.author.id, 10);
                channel.send(`🏆 ${m.author} فاز!`);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) channel.send(`⏰ الإجابة: ${f[0]}`);
            activeGame = null;
            setTimeout(resolve, 2000);
        });
    });
}

client.on('messageCreate', async message => {
    if (message.author.bot) return;

    // ✂️ حجر ورقة مقص
    if (["!حجر","!ورقة","!مقص"].includes(message.content)) {
        const choices = ["حجر","ورقة","مقص"];
        const bot = choices[Math.floor(Math.random()*3)];
        const user = message.content.slice(1);

        if (user === bot) return message.reply("تعادل 😅");

        if (
            (user==="حجر" && bot==="مقص") ||
            (user==="ورقة" && bot==="حجر") ||
            (user==="مقص" && bot==="ورقة")
        ) {
            let res = givePoints(message.author.id,5);
            return message.reply(`🎉 فزت! +${res.total}`);
        } else {
            return message.reply("❌ خسرت");
        }
    }

    if (!message.content.startsWith(prefix)) return;
    const command = message.content.slice(prefix.length);

    if (activeGame) return message.reply("في لعبة شغالة!");

    if (command === "لغز") return startGame(message.channel, riddles, "🧠 لغز");
    if (command === "دين") return startGame(message.channel, islamQuestions, "🕌 سؤال ديني");
    if (command === "اسرع") return startTypingGame(message.channel);
    if (command === "اعلام") return startFlagGame(message.channel);

    // 🎮 تحدي
    if (command === "تحدي") {
        if (challengeMode) return message.reply("في تحدي شغال!");

        challengeMode = true;
        message.channel.send("🔥 بدأ التحدي!");

        const games = ["riddle","islam","typing","flag"];

        for (let i=1;i<=3;i++){
            let g = games[Math.floor(Math.random()*games.length)];

            if (g==="riddle") await startGame(message.channel,riddles,`🧠 الجولة ${i}`);
            if (g==="islam") await startGame(message.channel,islamQuestions,`🕌 الجولة ${i}`);
            if (g==="typing") await startTypingGame(message.channel);
            if (g==="flag") await startFlagGame(message.channel);
        }

        message.channel.send("🏁 انتهى التحدي!");
        challengeMode = false;
    }
});

client.login(process.env.TOKEN);
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  AttachmentBuilder
} = require("discord.js");

const fs = require("fs");

// =========================
// CONFIG
// =========================
const OWNER_ID = "1486216962341081152"; // 🔴 IMPORTANT

const proofFile = "./proof.json";
const memoryFile = "./memory.json";

// =========================
// STATE
// =========================
let proof = {};
if (fs.existsSync(proofFile)) {
  proof = JSON.parse(fs.readFileSync(proofFile, "utf8"));
}

function saveProof() {
  fs.writeFileSync(proofFile, JSON.stringify(proof, null, 2));
}

let memory = {};
if (fs.existsSync(memoryFile)) {
  memory = JSON.parse(fs.readFileSync(memoryFile, "utf8"));
}

function saveMemory() {
  fs.writeFileSync(memoryFile, JSON.stringify(memory, null, 2));
}

function getUserMemory(userId) {
  if (!memory[userId]) memory[userId] = { messages: [] };
  return memory[userId];
}

// =========================
// CLIENT
// =========================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.Channel]
});

client.once("clientReady", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

// =========================
// AI FUNCTION
// =========================
async function askAI(userId, prompt) {
  const userMemory = getUserMemory(userId);

  userMemory.messages.push({ role: "user", content: prompt });
  userMemory.messages = userMemory.messages.slice(-10);

  const res = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are ForFitPie's Bot. You are a chill AI assistant."
          },
          ...userMemory.messages
        ]
      })
    }
  );

  const data = await res.json();

  const reply =
    data?.choices?.[0]?.message?.content || "AI failed 💀";

  userMemory.messages.push({ role: "assistant", content: reply });

  saveMemory();

  return reply;
}

// =========================
// GRAB VR LEVEL
// =========================
function createGrabVRLevel(prompt) {
  return {
    levelName: prompt,
    creator: "ForFitPie",
    objects: [{ id: 1, type: "platform" }]
  };
}

// =========================
// MESSAGE HANDLER
// =========================
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const msg = message.content;
  const lower = msg.toLowerCase();

  const isOwner = message.author.id === OWNER_ID;

  console.log(`[${message.author.tag}]: ${msg}`);

  // =========================
  // 🧑‍💻 CONSOLE MODE (YOU ONLY)
  // =========================
  if (isOwner && msg.startsWith("!console ")) {
    const command = msg.replace("!console ", "");

    return message.reply(
      `🧑‍💻 EXECUTED AS BOT:\n\`\`\`\n${command}\n\`\`\``
    );
  }

  // =========================
  // OWNER CHECK
  // =========================
  if (
    lower.includes("who made you") ||
    lower.includes("who created you")
  ) {
    return message.reply("ForFitPie is my creator 😎");
  }

  // =========================
  // PROOF SYSTEM
  // =========================
  if (lower.includes("i made it")) {
    proof[message.author.id] = true;
    saveProof();

    return message.reply("🧠 Type: `45imadeyouimforfitpie99`");
  }

  if (lower === "45imadeyouimforfitpie99") {
    if (proof[message.author.id]) {
      delete proof[message.author.id];
      saveProof();

      return message.reply("✅ Verified.");
    }
    return message.reply("❌ No request found.");
  }

  // =========================
  // GRAB VR
  // =========================
  if (lower.includes("grab vr level")) {
    const data = createGrabVRLevel(msg);

    const file = `grabvr-${Date.now()}.level`;

    fs.writeFileSync(file, JSON.stringify(data, null, 2));

    return message.reply({
      content: "🎮 Level created!",
      files: [new AttachmentBuilder(file)]
    });
  }

  // =========================
  // AI CHAT
  // =========================
  try {
    const reply = await askAI(message.author.id, msg);
    return message.reply(reply.slice(0, 2000));
  } catch (e) {
    return message.reply("AI broke 💀");
  }
});

// =========================
client.login(process.env.DISCORD_TOKEN);
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

const GRAPH_URL = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

async function sendWhatsApp(payload) {
  const res = await fetch(GRAPH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      ...payload,
    }),
  });
  if (!res.ok) {
    console.error("Meta API error:", await res.text());
  }
}

async function sendMainMenu(to) {
  await sendWhatsApp({
    to,
    type: "interactive",
    interactive: {
      type: "list",
      header: {
        type: "text",
        text: "KANNJANE CONSULTANTS",
      },
      body: {
        text:
          "Molo! Welcome to *KANNJANE CONSULTANTS* 👋\n\n" +
          "Custom kitchens, built-in cupboards, wardrobes, TV stands, ceilings & drywall.\n" +
          "📍 1515 Zone 2, Ezibeleni, Komani EC • ⭐ 4.6/5 Google\n\n" +
          "How can we help today?",
      },
      footer: {
        text: "Managed by lunai digital agency",
      },
      action: {
        button: "View Menu",
        sections: [
          {
            title: "Main Menu",
            rows: [
              { id: "services", title: "1. Our Services 🛠️" },
              { id: "work", title: "2. Our Work 🖼️" },
              { id: "quote", title: "3. Get Free Quote 📝" },
              { id: "materials", title: "4. Materials & Prices 🏬" },
              { id: "live", title: "5. Talk to Owner 👷" },
            ],
          },
        ],
      },
    },
  });
}

async function sendText(to, body) {
  await sendWhatsApp({
    to,
    type: "text",
    text: { body, preview_url: false },
  });
}

const REPLIES = {
  services:
    "🛠️ *Services - KANNJANE*\n" +
    "• Custom Kitchens\n" +
    "• Built-in Cupboards & Wardrobes\n" +
    "• TV Stands & Shelving\n" +
    "• Ceilings & Drywall\n" +
    "• Full House Fittings\n\n" +
    "Reply *3* or type *quote* to get a free quote.",

  work:
    "🖼️ *Our Work - 4.6/5 Google*\n" +
    "Latest: White built-in wardrobe 3 drawers (Ezibeleni)\n" +
    "Toolboxes orange/black with logo, van white + brown stripe.\n" +
    "Hot engraved round logo on wood available.\n\n" +
    "Reply *3* for a quote or *menu* to go back.",

  quote:
    "📝 *Instant Quote - Send:*\n" +
    "1. Service\n" +
    "2. Size (m)\n" +
    "3. Location\n" +
    "4. Photo\n" +
    "5. Budget: Under R5k / R5k-15k / R15k+ / Browsing\n\n" +
    "*Lead Filter:* R5k+ = hot lead to Mlondolozi (083 525 9808)\n" +
    "Under R5k = info pack + materials guide.",

  materials:
    "🏬 *Materials - Komani Stores*\n" +
    "Build-It Komani, Cashbuild Queenstown, BUCO, Pennypinchers\n\n" +
    "*Budget:* Melamine R450/sheet (3-5yr)\n" +
    "*Mid:* Supawood wrap (8-12yr moisture resistant)\n" +
    "*Premium:* Solid + granite (15yr+)",

  live:
    "👷 *Talk to Owner*\n" +
    "Mlondolozi - Managing Director\n" +
    "📞 083 525 9808\n" +
    "✉️ mlondolozi@kannjaneconsultants.co.za\n" +
    "📍 1515 Zone 2 Ezibeleni, Komani EC\n" +
    "@kannjaneconsultants\n\n" +
    "R15k+ = priority 2hr callback",
};

export default async function handler(req, res) {
  // 1. Meta Webhook Verification (GET)
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  // 2. Incoming WhatsApp Messages (POST)
  if (req.method === "POST") {
    try {
      const entry = req.body?.entry?.[0]?.changes?.[0]?.value;
      const message = entry?.messages?.[0];

      if (!message) {
        return res.status(200).send("OK");
      }

      const from = message.from;

      // Handle interactive list selection
      if (message.type === "interactive" && message.interactive?.list_reply) {
        const selectedId = message.interactive.list_reply.id;
        if (REPLIES[selectedId]) {
          await sendText(from, REPLIES[selectedId]);
        } else {
          await sendMainMenu(from);
        }
      }
      // Handle text messages (1-5 or keywords)
      else if (message.type === "text") {
        const text = message.text.body.trim().toLowerCase();
        if (text === "1" || text.includes("service")) {
          await sendText(from, REPLIES.services);
        } else if (text === "2" || text.includes("work") || text.includes("photo")) {
          await sendText(from, REPLIES.work);
        } else if (text === "3" || text.includes("quote")) {
          await sendText(from, REPLIES.quote);
        } else if (text === "4" || text.includes("material") || text.includes("price")) {
          await sendText(from, REPLIES.materials);
        } else if (text === "5" || text.includes("owner") || text.includes("talk")) {
          await sendText(from, REPLIES.live);
        } else {
          await sendMainMenu(from);
        }
      }

      return res.status(200).send("OK");
    } catch (err) {
      console.error("Webhook error:", err);
      return res.status(200).send("OK");
    }
  }

  return res.status(405).send("Method Not Allowed");
}

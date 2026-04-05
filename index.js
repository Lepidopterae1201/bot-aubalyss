require('dotenv').config();
const { Client, GatewayIntentBits, Events, Partials } = require("discord.js"); // Ajout de Partials
const express = require('express');
const path = require('path');
const handleCommand = require("./src/commands");
const storage = require("./storage");

// --- INITIALISATION DU SERVEUR D'IMAGES ---
const app = express();
const PORT_EXPRESS = 3000;

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.listen(PORT_EXPRESS, () => {
    console.log(`🌐 Serveur d'images accessible sur le port ${PORT_EXPRESS}`);
});

// --- INITIALISATION DU BOT ---
const client = new Client({
    // AJOUT DES INTENTS : MessageContent pour lire le texte, GuildMessages/Reactions pour les emoji
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent 
    ],
    // AJOUT DES PARTIALS : Permet de détecter des réactions sur des messages anciens
    partials: [Partials.Message, Partials.Reaction, Partials.User]
});

// --- GESTION DES ÉVÉNEMENTS ---

client.on(Events.Error, (error) => {
    console.error("[Erreur Discord] :", error);
});

client.once(Events.ClientReady, (readyClient) => {
    console.info(`✅ Aubalyss est en ligne ! Connecté en tant que : ${readyClient.user.tag}`);
});

// 1. GESTION DES RÉACTIONS (Livre d'or automatique)
client.on(Events.MessageReactionAdd, async (reaction, user) => {
    // 1. Sécurité : Ignorer les bots (y compris soi-même pour éviter une boucle infinie)
    if (user.bot) return;

    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error) {
            console.error('Erreur lors de la récupération de la réaction:', error);
            return;
        }
    }

    const serverID = reaction.message.guildId;
    if (!serverID) return;

    const db = storage.load();
    const guildData = db.guilds?.[serverID];
    if (!guildData) return;

    const settings = guildData.quoteSettings || { emoji: "⭐" };

    // Vérification de l'emoji
    const emojiKey = reaction.emoji.id 
        ? `<:${reaction.emoji.name}:${reaction.emoji.id}>` 
        : reaction.emoji.name;

    if (emojiKey === settings.emoji || reaction.emoji.name === settings.emoji) {
        
        // 2. LIMITATION : Vérifier si le message a déjà été cité
        const quotes = guildData.quotes || {};
        const alreadyQuoted = Object.values(quotes).some(q => q.msgId === reaction.message.id);
        
        if (alreadyQuoted) {
            // Le message est déjà dans la base de données, on ne fait rien
            return;
        }

        // 3. ENREGISTREMENT
        const id = Math.random().toString(36).substring(2, 9);
        const quote = {
            id,
            userId: reaction.message.author.id,
            userName: reaction.message.author.username,
            text: reaction.message.content,
            date: new Date().toLocaleDateString("fr-FR"),
            addedBy: user.username,
            msgId: reaction.message.id
        };

        if (!guildData.quotes) guildData.quotes = {};
        guildData.quotes[id] = quote;
        storage.save(db);

        // 4. RÉACTION DU BOT (Feedback visuel)
        // Le bot ajoute l'émoji configuré pour montrer que c'est validé
        try {
            await reaction.message.react(settings.emoji);
        } catch (err) {
            console.error("Erreur lors de l'ajout de la réaction bot :", err);
        }

        // 5. ANNONCE (Optionnelle selon tes réglages)
        if (settings.shouldAnnounce && settings.announceChannel) {
            const announceChan = reaction.message.guild.channels.cache.get(settings.announceChannel);
            if (announceChan) {
                await announceChan.send({
                    content: `📖 **Une nouvelle perle a été gravée !** (Ajoutée par ${user.username})`,
                    embeds: [{
                        color: 0xF1C40F,
                        title: `ID: ${id}`,
                        description: `>>> "${quote.text}"`,
                        fields: [
                            { name: "Auteur", value: `<@${quote.userId}>`, inline: true },
                            { name: "Date", value: quote.date, inline: true }
                        ]
                    }]
                });
            }
        }
    }
});

client.on(Events.InteractionCreate, async (interaction) => {
    
    // On définit commandName ici pour qu'il soit utilisable partout dans la fonction
    const commandName = interaction.commandName;

    // 2. GESTION DES COMMANDES ( / )
    if (interaction.isChatInputCommand()) {
        await handleCommand(interaction, client);
    }

    // 3. GESTION DE L'AUTOCOMPLÉTION
    if (interaction.isAutocomplete()) {
        const focusedValue = interaction.options.getFocused().toLowerCase();
        const db = storage.load();
        const serverID = interaction.guildId;
        
        // --- Autocomplétion pour HELP ---
        // Maintenant commandName est bien défini !
        if (commandName === 'help') {
            const categories = [
                { name: '🎲 Dés & Macros', value: 'dice' },
                { name: '⚔️ Initiative (Combat)', value: 'init' },
                { name: '📜 Codex (Wiki)', value: 'wiki' },
                { name: '📖 Livre d\'Or (Citations)', value: 'quote' },
                { name: '🛠️ Administration', value: 'admin' }
            ];

            const filtered = categories.filter(choice => 
                choice.name.toLowerCase().includes(focusedValue)
            );

            return await interaction.respond(filtered);
        }

        // Autocomplete pour le WIKI
        if (commandName === 'wiki') { // Changé interaction.commandName en commandName pour la cohérence
            const serverWiki = db.guilds?.[serverID]?.wiki || {};
            const choices = Object.values(serverWiki)
                .filter(entry => {
                    const title = (entry.fields.name || entry.fields.nom || "").toLowerCase();
                    return title.includes(focusedValue) || entry.id.toLowerCase().includes(focusedValue);
                })
                .slice(0, 25);

            return await interaction.respond(
                choices.map(choice => ({
                    name: `${choice.fields.name || choice.fields.nom} [${choice.id}]`,
                    value: choice.id
                }))
            );
        }
    }
});

const TOKEN = process.env.TOKEN;
if (!TOKEN) {
    console.error("❌ Erreur : TOKEN manquant dans le .env");
    process.exit(1);
}

client.login(TOKEN).catch(err => {
    console.error("❌ Impossible de se connecter :", err.message);
});
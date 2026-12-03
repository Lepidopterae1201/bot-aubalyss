require('dotenv').config();
const { Client, GatewayIntentBits, Events, Partials } = require("discord.js");
const express = require('express');
const path = require('path');
const handleCommand = require("./src/commands");
const storage = require("./storage");
const fs = require("fs")
const jsonPath = path.join(__dirname, "./src/utils/interactions.json");
const interactionsData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

// --- INITIALISATION DU SERVEUR D'IMAGES ---
const app = express();
const PORT_EXPRESS = 3001;

const uploadsPath = path.join(__dirname, 'uploads');

console.log(`Checking uploads directory: ${uploadsPath}`);

app.use('/uploads', express.static(uploadsPath));

const imageServer = app.listen(PORT_EXPRESS, '127.0.0.1', () => {
    console.log(`🌐 Serveur d'images accessible sur le port ${PORT_EXPRESS}`);
});

imageServer.on('error', (err) => {
    console.error(`❌ Erreur serveur d'images (port ${PORT_EXPRESS}) :`, err.message);
});

// --- INITIALISATION DU BOT ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent 
    ],
    partials: [Partials.Message, Partials.Reaction, Partials.User]
});

// --- GESTION DES ÉVÉNEMENTS ---

client.on(Events.Error, (error) => {
    console.error("[Erreur Discord] :", error);
});

client.once(Events.ClientReady, (readyClient) => {
    console.info(`✅ Aubalyss est en ligne ! Connecté en tant que : ${readyClient.user.tag}`);
});

// GESTION DES RÉACTIONS (Livre d'or automatique)
client.on(Events.MessageReactionAdd, async (reaction, user) => {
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
    const emojiKey = reaction.emoji.id ? `<:${reaction.emoji.name}:${reaction.emoji.id}>` : reaction.emoji.name;

    if (emojiKey === settings.emoji || reaction.emoji.name === settings.emoji) {
        const quotes = guildData.quotes || {};
        const alreadyQuoted = Object.values(quotes).some(q => q.msgId === reaction.message.id);
        
        if (alreadyQuoted) return;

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

        try {
            await reaction.message.react(settings.emoji);
        } catch (err) {
            console.error("Erreur réaction bot :", err);
        }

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

// ANNONCES DES ANNIVERSAIRES
// ANNONCES DES ANNIVERSAIRES
const checkBirthdays = async (client) => {
    const db = storage.load();
    const now = new Date();
    // Format "JJ-MM" pour la date et "HH:mm" pour l'heure actuelle
    const today = now.toLocaleDateString("fr-FR", { day: '2-digit', month: '2-digit' }).replace('/', '-');
    const currentTime = now.toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });

    // AJOUT DE SÉCURITÉ ICI : Si db.guilds n'existe pas, on prend un objet vide {}
    for (const [guildId, guildData] of Object.entries(db.guilds || {})) {
        const bdayData = guildData.birthdays;
        
        // AJOUT DE SÉCURITÉ ICI : Si la section birthdays ou users n'existe pas encore sur ce serveur, on passe
        if (!bdayData || !bdayData.settings || !bdayData.settings.channelId || !bdayData.users) continue;

        // On vérifie si l'heure de ce serveur correspond (par défaut 09:00 si non défini)
        const scheduledTime = bdayData.settings.time || "09:00";
        if (currentTime !== scheduledTime) continue;

        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        const channel = guild.channels.cache.get(bdayData.settings.channelId);
        const role = bdayData.settings.roleId ? guild.roles.cache.get(bdayData.settings.roleId) : null;

        for (const [userId, data] of Object.entries(bdayData.users)) {
            const userDate = typeof data === 'string' ? data : data.date;
            const birthYear = typeof data === 'object' ? data.year : null;

            if (userDate === today) {
                const member = await guild.members.fetch(userId).catch(() => null);
                if (!member) continue;

                let ageMsg = birthYear ? ` Tu fêtes tes **${now.getFullYear() - birthYear} ans** !` : "";
                if (channel) await channel.send(`🎉 Joyeux anniversaire <@${userId}> !${ageMsg} 🎂`);
                if (role) await member.roles.add(role).catch(() => {});
            }
        }
    }
};

// On change le setInterval pour vérifier toutes les minutes (60 000 ms)
client.once(Events.ClientReady, (readyClient) => {
    setInterval(() => checkBirthdays(readyClient), 60000); 
});

// GESTION DES INTERACTIONS (Commandes, Autocomplete, Formulaires)
client.on(Events.InteractionCreate, async (interaction) => {
    
    // --- COMMANDES SLASH ---
    if (interaction.isChatInputCommand()) {
        await handleCommand(interaction, client);
    }

    // --- FORMULAIRES (MODALS) ---
    if (interaction.isModalSubmit()) {
        console.log("MODAL REÇU ID :", interaction.customId);
        // GESTION DES CITATIONS
        if (interaction.customId.startsWith('quote_edit_')) {
            const quoteId = interaction.customId.split('_')[2];
            const newText = interaction.fields.getTextInputValue('quote_new_text');
            
            const db = storage.load();
            const serverID = interaction.guildId;
            
            if (db.guilds[serverID]?.quotes[quoteId]) {
                db.guilds[serverID].quotes[quoteId].text = newText;
                storage.save(db);

                await interaction.reply({ 
                    content: `✅ La citation \`${quoteId}\` a été modifiée avec succès !`, 
                    ephemeral: true 
                });
            } else {
                await interaction.reply({ content: "❌ Erreur : Citation introuvable.", ephemeral: true });
            }
        }

        // --- GESTION DES FICHES DE PERSO ---
        if (interaction.customId.startsWith('char_bio_')) {
            await interaction.deferReply({ ephemeral: true }); 
            try {
                const db = storage.load();
                const charId = interaction.customId.split('_').slice(2).join('_');
                const serverID = interaction.guildId;
                const manager = db.guilds[serverID]?.campaignManager;

                let char = null;
                let targetCampaign = null;

                // RECHERCHE GLOBALE : On scanne toutes les sessions pour trouver le perso
                for (const sessionName in manager.sessions) {
                    const found = manager.sessions[sessionName].characters?.[charId];
                    if (found) {
                        char = found;
                        targetCampaign = manager.sessions[sessionName];
                        break;
                    }
                }

                if (char) {
                    char.bioPublic = interaction.fields.getTextInputValue('public');
                    char.bioPrivate = interaction.fields.getTextInputValue('private');

                    storage.save(db);
                    
                    await interaction.editReply({ 
                        content: `📜 Biographie de **${char.name}** mise à jour dans la campagne **${targetCampaign.name}** !` 
                    });
                } else {
                    await interaction.editReply({ 
                        content: `❌ Erreur : Le personnage "${charId}" est introuvable dans toutes les sessions du serveur.` 
                    });
                }
            } catch (err) {
                console.error("CRASH DANS LE MODAL :", err);
                await interaction.editReply({ content: "❌ Crash interne lors de l'enregistrement." });
            }
        }
    }

    // --- AUTOCOMPLÉTION ---
    if (interaction.isAutocomplete()) {
        const commandName = interaction.commandName;
        const focusedOption = interaction.options.getFocused(true);
        const focusedValue = focusedOption.value.toLowerCase();
        
        const db = storage.load();
        const serverID = interaction.guildId;
        const manager = db.guilds[serverID]?.campaignManager;

        // Autocomplete pour HELP
        if (commandName === 'help' && focusedOption.name === 'category') {
            const categories = [
                { name: '🎲 Dés & Macros', value: 'dice' },
                { name: '🎨 Dés Personnalisés', value: 'custom-dice' },
                { name: '🗺️ Campagnes (Univers)', value: 'campaign' },
                { name: '👤 Personnages (Fiches)', value: 'char' },
                { name: '⚔️ Initiative (Combat)', value: 'init' },
                { name: '📜 Codex (Wiki)', value: 'wiki' },
                { name: '📖 Livre d\'Or (Citations)', value: 'quote' },
                { name: '🎂 Anniversaires', value: 'birthday' },
                { name: '🎭 Interactions', value: 'interact' },
                { name: '🛠️ Administration', value: 'admin' }
            ];
            const filtered = categories.filter(c => c.name.toLowerCase().includes(focusedValue));
            return await interaction.respond(filtered);
        }

        // Autocomplete pour INITIATIVE
        if (commandName === 'init') {
            const initData = db.guilds[serverID]?.initiative || {};
            const sessions = initData.sessions || {};
            const activeSession = sessions[initData.activeSession];

            // Autocomplétion pour les noms de sessions (switch, delete-session)
            if (focusedOption.name === 'name') {
                const choices = Object.keys(sessions).map(name => ({ name: `⚔️ Combat : ${name}`, value: name }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // Autocomplétion pour cibler un personnage dans la timeline (edit, remove)
            if (focusedOption.name === 'target' && activeSession && activeSession.list) {
                const choices = activeSession.list.map(p => ({ 
                    name: `[Init: ${p.score}] ${p.name}`, 
                    value: p.name 
                }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }
        }

        // Autocomplete pour WIKI
        if (commandName === 'wiki') {
            const serverWiki = db.guilds[serverID]?.wiki || {};
            if (focusedOption.name === 'id') {
                const choices = Object.values(serverWiki).map(e => ({
                    name: `${e.fields.name || e.id} (${e.id})`,
                    value: e.id
                }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            if (focusedOption.name === 'disk_name') {
                const targetID = interaction.options.getString('id');
                const entry = serverWiki[targetID];
                if (entry?.files) {
                    const fileChoices = entry.files.map(f => ({ name: f.name, value: f.path }));
                    const filteredFiles = fileChoices.filter(f => f.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                    return await interaction.respond(filteredFiles);
                }
                return await interaction.respond([]);
            }
        }

        // Autocomplete pour CAMPAIGN
        const sessions = manager?.sessions || {};
        const campaign = sessions[manager?.active];
    
        if (commandName === 'campaign' && (focusedOption.name === 'name')) {
                const sessions = manager?.sessions || {};
                const choices = Object.keys(sessions).map(name => ({ name, value: name }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

        if (focusedOption.name === 'system') {
            const systems = [
                { name: 'Roll Above (D20 + Stat vs Seuil)', value: 'roll_above' },
                { name: 'Roll Under (D20 <= Stat)', value: 'roll_under' },
                { name: 'Stat Only (Lancer la valeur de la stat)', value: 'stat_only' },
                { name: 'Success Count (Compter les succès)', value: 'success_count' }
            ];
            const filtered = systems.filter(s => s.name.toLowerCase().includes(focusedValue));
            return await interaction.respond(filtered);
        }

        // Autocomplete pour CHARACTER
        if (commandName === 'char') {
            const manager = db.guilds[serverID]?.campaignManager;
            const sessions = manager?.sessions || {};

            // 1. Autocomplétion pour le choix de la campagne (utilisée dans list et create)
            if (focusedOption.name === 'campaign') {
                const choices = Object.keys(sessions).map(name => ({ name, value: name }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // 2. Autocomplétion globale pour 'character' ou 'id' (Scanne TOUTES les campagnes)
            if (focusedOption.name === 'character' || focusedOption.name === 'id') {
                let accessibleChars = [];
                const userId = interaction.user.id;
                const isAdmin = interaction.member.permissions.has("Administrator");
                
                for (const sessionName in sessions) {
                    const campaignChars = Object.values(sessions[sessionName].characters || {});
                    
                    const filtered = campaignChars.filter(c => {
                        const isOwner = c.ownerId === userId;
                        const isPublic = c.visibility === "public";
                        const isEditor = c.permissions?.editors?.includes(userId);
                        const isVisitor = c.permissions?.visitors?.includes(userId);
                        
                        // On affiche si : Propriétaire OR Admin OR Public OR Permission spécifique
                        return isOwner || isAdmin || isPublic || isEditor || isVisitor;
                    }).map(c => ({ 
                        name: `${c.name} (${sessionName})${c.ownerId === userId ? ' 👤' : ''}`, 
                        value: c.id 
                    }));

                    accessibleChars.push(...filtered);
                }

                const filtered = accessibleChars
                    .filter(c => c.name.toLowerCase().includes(focusedValue))
                    .slice(0, 25);
                    
                return await interaction.respond(filtered);
            }

            // 3. Pour les stats et vitals, on reste sur la campagne active par défaut
            const campaign = sessions[manager?.active];
            if (!campaign) return await interaction.respond([]);

            // Bloc pour remove-vital (inchangé mais prioritaire)
            if (focusedOption.name === 'name' && interaction.options.getSubcommand() === 'remove-vital') {
                const selectedCharId = interaction.options.getString('character') || campaign.userActiveChar?.[interaction.user.id];
                const character = campaign.characters?.[selectedCharId];
                let choices = character?.vitals ? Object.keys(character.vitals).map(v => ({ name: `📊 Vital : ${v}`, value: v })) : [];
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // Bloc pour les stats (Roll, Set-stat, etc.)
            if ((focusedOption.name === 'stat' || focusedOption.name === 'name') && interaction.options.getSubcommand() !== 'remove-vital') {
                const selectedCharId = interaction.options.getString('character') || campaign.userActiveChar?.[interaction.user.id];
                const character = campaign.characters?.[selectedCharId];
                const userMacros = db.macros?.[interaction.user.id] || {};
                let choices = character?.stats ? Object.keys(character.stats).map(s => ({ name: `📊 Stat : ${s}`, value: s })) : [];
                choices.push(...Object.keys(userMacros).map(m => ({ name: `💾 Macro : ${m}`, value: m })));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }
        }

        // Autocompletion pour custom_dice
        if (commandName === 'custom-dice') {
            const dicePool = db.guilds[serverID]?.customDice || {};
            if (focusedOption.name === 'die_name') {
                const choices = Object.keys(dicePool).map(n => ({ name: n, value: n }));
                const filtered = choices.filter(c => c.name.includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            if (focusedOption.name === 'face_id') {
                const dieName = interaction.options.getString('die_name');
                const die = dicePool[dieName];
                if (die && die.faces) {
                    const choices = die.faces.map(f => ({ name: `${f.name} (x${f.weight})`, value: f.path }));
                    const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                    return await interaction.respond(filtered);
                }
                return await interaction.respond([]);
            }
        }

        // Autocomplete pour QUOTE (Livre d'or)
        if (commandName === 'quote' && focusedOption.name === 'id') {
            const quotes = db.guilds[serverID]?.quotes || {};
            const choices = Object.values(quotes).map(q => ({
                name: `[${q.id}] ${q.userName}: ${q.text.substring(0, 50)}...`,
                value: q.id
            }));
            const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
            return await interaction.respond(filtered);
        }

        // Autocomplétion Interact
        // Génération dynamique de la liste des choix pour l'autocomplétion Discord
        const choices = Object.keys(interactionsData).map(key => ({
            name: interactionsData[key].label,
            value: key
        }));

        const interactCommand = new SlashCommandBuilder()
            .setName('interagir')
            .setDescription('Lancer une interaction rigolote avec un autre joueur')
            .addStringOption(o => o.setName('action')
                .setDescription('L\'action à effectuer')
                .setRequired(true)
                .addChoices(...choices)
            )
            .addUserOption(o => o.setName('cible').setDescription('Le joueur visé').setRequired(true));

        module.exports = interactCommand;
    }
});

const TOKEN = process.env.TOKEN;
client.login(TOKEN).catch(err => console.error("❌ Erreur Login :", err.message));
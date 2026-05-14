require('dotenv').config();
const { Client, GatewayIntentBits, Events, Partials } = require("discord.js");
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
const checkBirthdays = async (client) => {
    const db = storage.load();
    const now = new Date();
    // Format "JJ-MM" pour la date et "HH:mm" pour l'heure actuelle
    const today = now.toLocaleDateString("fr-FR", { day: '2-digit', month: '2-digit' }).replace('/', '-');
    const currentTime = now.toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });

    for (const [guildId, guildData] of Object.entries(db.guilds)) {
        const bdayData = guildData.birthdays;
        if (!bdayData || !bdayData.settings.channelId) continue;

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

                let ageMsg = birthYear ? ` Tu fètes tes **${now.getFullYear() - birthYear} ans** !` : "";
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
        if (interaction.customId.startsWith('char_stats_')) {
            const charId = interaction.customId.split('_')[2];
            const db = storage.load();
            const serverID = interaction.guildId;
            const campaign = db.guilds[serverID].campaignManager.sessions[db.guilds[serverID].campaignManager.active];
            const char = campaign.characters[charId];

            if (char) {
                char.vitals["PV"] = interaction.fields.getTextInputValue('hp');
                char.vitals["Énergie"] = interaction.fields.getTextInputValue('energy');
                char.stats["Force"] = parseInt(interaction.fields.getTextInputValue('str')) || 0;
                char.stats["Agilité"] = parseInt(interaction.fields.getTextInputValue('agi')) || 0;
                char.stats["Intelligence"] = parseInt(interaction.fields.getTextInputValue('int')) || 0;

                storage.save(db);
                await interaction.reply({ content: `✅ Statistiques de **${char.name}** mises à jour !`, ephemeral: true });
            }
        }

        if (interaction.customId.startsWith('char_bio_')) {
            const charId = interaction.customId.split('_')[2];
            const db = storage.load();
            const serverID = interaction.guildId;
            const campaign = db.guilds[serverID].campaignManager.sessions[db.guilds[serverID].campaignManager.active];
            const char = campaign.characters[charId];

            if (char) {
                char.bioPublic = interaction.fields.getTextInputValue('public');
                char.bioPrivate = interaction.fields.getTextInputValue('private');

                storage.save(db);
                await interaction.reply({ content: `📜 Biographie de **${char.name}** mise à jour !`, ephemeral: true });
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
        if (commandName === 'help') {
            const categories = [
                { name: '🎲 Dés & Macros', value: 'dice' },
                { name: '🎨 Dés Personnalisés', value: 'custom-dice' },
                { name: '🗺️ Campagnes (Univers)', value: 'campaign' },
                { name: '👤 Personnages (Fiches)', value: 'char' },
                { name: '⚔️ Initiative (Combat)', value: 'init' },
                { name: '📜 Codex (Wiki)', value: 'wiki' },
                { name: '📖 Livre d\'Or (Citations)', value: 'quote' },
                { name: '🎂 Anniversaires', value: 'birthday' },
                { name: '🛠️ Administration', value: 'admin' }
            ];
            const filtered = categories.filter(c => c.name.toLowerCase().includes(focusedValue));
            return await interaction.respond(filtered);
        }

        // Autocomplete pour INITIATIVE
        if (commandName === 'init') {
            const initiatives = db.guilds[serverID]?.initiatives || {};
            const activeSession = initiatives.sessions?.[initiatives.active];

            // Autocomplete pour les noms de sessions
            if (focusedOption.name === 'nom') {
                const choices = Object.keys(initiatives.sessions || {}).map(name => ({ name, value: name }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // Autocomplete pour les combattants (pour la commande edit)
            if (focusedOption.name === 'cible' && activeSession) {
                const choices = activeSession.list.map(p => ({ name: `${p.score} : ${p.name}`, value: p.name }));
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

            if (focusedOption.name === 'nom_disque') {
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

        // Autocomplete pour CAMPAIGN (Switch, Settings, Delete)
        if (commandName === 'campaign') {
            const sessions = manager?.sessions || {};
            if (focusedOption.name === 'name' || focusedOption.name === 'nom') {
                const choices = Object.keys(sessions).map(name => ({ name, value: name }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }
        }

        // Autocomplete pour CHARACTER
        if (commandName === 'char') {
            const campaign = manager?.sessions[manager.active];
            if (!campaign) return await interaction.respond([]);

            // Suggestion des PERSONNAGES (Filtré par Propriétaire)
            // Utilisé pour : personnage (roll, show, stats-regler) ou id (switch)
            if (focusedOption.name === 'personnage' || focusedOption.name === 'id') {
                const choices = Object.values(campaign.characters)
                    .filter(c => c.ownerId === interaction.user.id) // Uniquement ses propres persos
                    .map(c => ({ name: c.name, value: c.id }));
                
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // Suggestion des STATISTIQUES (Basé sur la fiche actuelle)
            // Utilisé pour : stat (roll, set-stat)
            if (focusedOption.name === 'stat') {
                const charId = interaction.options.getString('personnage') || campaign.userActiveChar?.[interaction.user.id];
                const character = campaign.characters[charId];
                const userMacros = db.macros?.[interaction.user.id] || {};
                
                let choices = [];

                // On ajoute les stats de la fiche
                if (character && character.stats) {
                    choices.push(...Object.keys(character.stats).map(s => ({ name: `📊 Stat : ${s}`, value: s })));
                }

                // On ajoute les macros de l'utilisateur
                choices.push(...Object.keys(userMacros).map(m => ({ name: `💾 Macro : ${m}`, value: m })));

                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }
        }

        // Autocomplete pour customDice
        if (commandName === 'custom-dice') {
            const dicePool = db.guilds[serverID]?.customDice || {};
            const focusedOption = interaction.options.getFocused(true);

            // Suggestion des noms de dés
            if (focusedOption.name === 'nom') {
                const choices = Object.keys(dicePool).map(n => ({ name: n, value: n }));
                const filtered = choices.filter(c => c.name.includes(focusedOption.value.toLowerCase())).slice(0, 25);
                return await interaction.respond(filtered);
            }

            // Suggestion des faces d'un dé précis
            if (focusedOption.name === 'face_id') {
                const dieName = interaction.options.getString('nom');
                const die = dicePool[dieName];
                if (die && die.faces) {
                    const choices = die.faces.map(f => ({ name: `${f.name} (x${f.weight})`, value: f.path }));
                    const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedOption.value.toLowerCase())).slice(0, 25);
                    return await interaction.respond(filtered);
                }
                return await interaction.respond([]);
            }
        }

        // Autocomplete pour QUOTE (Livre d'or)
        if (commandName === 'quote') {
            const quotes = db.guilds[serverID]?.quotes || {};
            if (focusedOption.name === 'id') {
                const choices = Object.values(quotes).map(q => ({
                    name: `[${q.id}] ${q.userName}: ${q.text.substring(0, 50)}...`,
                    value: q.id
                }));
                const filtered = choices.filter(c => c.name.toLowerCase().includes(focusedValue)).slice(0, 25);
                return await interaction.respond(filtered);
            }
        }
    }
});

const TOKEN = process.env.TOKEN;
client.login(TOKEN).catch(err => console.error("❌ Erreur Login :", err.message));
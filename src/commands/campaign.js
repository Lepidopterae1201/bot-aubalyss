const storage = require("../../storage");
const { EmbedBuilder } = require("discord.js");

/**
 * MODULE CAMPAIGN
 * Gère les différents univers de jeu (sessions) et leurs règles globales.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();

    // --- INITIALISATION SÉCURISÉE ---
    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    
    if (!db.guilds[serverID].campaignManager) {
        db.guilds[serverID].campaignManager = { active: null, sessions: {} };
    }
    const manager = db.guilds[serverID].campaignManager;

    // --- LOGIQUE DE SÉLECTION ---
    const targetName = interaction.options.getString("name") || manager.active;
    
    // Sécurité : On s'assure que sessions existe bien avant d'y chercher la campagne
    if (!manager.sessions) manager.sessions = {};
    const campaign = targetName ? manager.sessions[targetName] : null;

    // --- HELPER PERMISSIONS ---
    const canEdit = (camp) => {
        if (!camp || !camp.permissions) return false;
        return camp.ownerId === interaction.user.id || 
               (camp.permissions.editors && camp.permissions.editors.includes(interaction.user.id)) ||
               interaction.member.permissions.has("Administrator");
    };

    switch (sub) {
        // --- CREATE ---
        case "create": {
            const name = interaction.options.getString("name");
            const system = interaction.options.getString("system");
            const dice = interaction.options.getInteger("dice") || 20;

            if (manager.sessions[name]) return interaction.reply("❌ Already exists.");

            manager.sessions[name] = {
                name: name,
                ownerId: interaction.user.id,
                visibility: "public",
                rules: { system: system, dice: dice },
                characters: {},
                userActiveChar: {},
                permissions: { editors: [], visitors: [] },
                journal: []
            };
            if (!manager.active) manager.active = name;
            
            storage.save(db);
            await interaction.reply(`🗺️ Campaign **${name}** created.`);
            break;
        }

        // --- SWITCH ---
        case "switch": {
            const target = interaction.options.getString("name");
            if (!manager.sessions[target]) return interaction.reply("❌ Campaign not found.");
            
            manager.active = target;
            storage.save(db);
            await interaction.reply(`🔄 Context switched to campaign: **${target}**`);
            break;
        }

        // --- LIST ---
        case "list": {
            const sessions = Object.keys(manager.sessions);
            if (sessions.length === 0) return interaction.reply("📭 No campaigns found on this server.");

            const list = sessions.map(s => (s === manager.active ? `✅ **${s}** (Active)` : `⚪ ${s}`)).join("\n");
            await interaction.reply(`📋 **Campaigns List:**\n${list}`);
            break;
        }

        case "show": {
            if (!campaign) return interaction.reply("❌ Aucune campagne active ou spécifiée sur ce serveur.");

            const systemNames = {
                'roll_above': 'Roll Above (D20 + Stat)',
                'roll_under': 'Roll Under (D20 <= Stat)',
                'stat_only': 'Stat Only (X dés)',
                'success_count': 'Success Count (Succès)'
            };

            // Initialisation de secours pour éviter le crash sur campaign.rules
            const rules = campaign.rules || { system: 'roll_above', dice: 20 };

            const embed = new EmbedBuilder()
                .setTitle(`🗺️ Campagne : ${campaign.name}`)
                .addFields(
                    { 
                        name: "⚙️ Système", 
                        value: `\`${systemNames[rules.system] || "Standard"}\` (D${rules.dice || 20})`, 
                        inline: true 
                    },
                    { name: "👁️ Visibilité", value: `\`${campaign.visibility || "public"}\``, inline: true },
                    { name: "📚 Journal", value: `\`${campaign.journal?.length || 0}\` entrées`, inline: true }
                );

            const characters = Object.values(campaign.characters || {});
            if (characters.length > 0) {
                const charList = characters.map(c => 
                    `• **${c.name}** (<@${c.ownerId}>) ${c.xp ? `— *${c.xp} XP*` : ''}`
                ).join("\n");
                embed.addFields({ name: "👤 Personnages & Joueurs", value: charList });
            } else {
                embed.addFields({ name: "👤 Personnages", value: "*Aucun personnage enregistré.*" });
            }

            await interaction.reply({ embeds: [embed] });
            break;
        }

        // --- SETTINGS ---
        case "settings": {
            if (!campaign) return interaction.reply("❌ Campaign not found.");
            if (!canEdit(campaign)) return interaction.reply("❌ Forbidden.");

            const newVis = interaction.options.getString("visibility");
            const newSystem = interaction.options.getString("system");
            const newDice = interaction.options.getInteger("dice");

            if (!campaign.rules) campaign.rules = {};
            if (newVis) campaign.visibility = newVis;
            if (newSystem) campaign.rules.system = newSystem;
            if (newDice) campaign.rules.dice = newDice;
            
            storage.save(db);
            await interaction.reply(`⚙️ Settings updated for **${targetName}**.`);
            break;
        }

        // --- GRANT ---
        case "grant": {
            if (!campaign) return interaction.reply("❌ Campaign not found.");
            if (!canEdit(campaign)) return interaction.reply("❌ Forbidden.");
            const user = interaction.options.getUser("user");
            const role = interaction.options.getString("role");

            if (!campaign.permissions) campaign.permissions = { editors: [], visitors: [] };
            if (!campaign.permissions.editors) campaign.permissions.editors = [];
            if (!campaign.permissions.visitors) campaign.permissions.visitors = [];

            if (role === "editor") {
                if (!campaign.permissions.editors.includes(user.id)) campaign.permissions.editors.push(user.id);
            } else {
                if (!campaign.permissions.visitors.includes(user.id)) campaign.permissions.visitors.push(user.id);
            }

            storage.save(db);
            await interaction.reply(`✅ ${user.username} is now ${role} for ${targetName}.`);
            break;
        }

        // --- JOURNAL D'AVENTURE ---
        case "journal-add": {
            if (!campaign) return interaction.reply("❌ No active campaign.");
            if (!canEdit(campaign)) return interaction.reply("❌ Seul le MJ peut écrire dans le journal.");
            
            const entryText = interaction.options.getString("entry");
            if (!campaign.journal) campaign.journal = [];

            const date = new Date().toLocaleDateString("fr-FR", { day: 'numeric', month: 'long', year: 'numeric' });
            campaign.journal.push({
                date,
                text: entryText,
                author: interaction.user.username
            });

            storage.save(db);
            await interaction.reply(`🖋️ Nouvelle page ajoutée au journal de **${campaign.name}** !`);
            break;
        }

        case "journal-list": {
            if (!campaign || !campaign.journal || campaign.journal.length === 0) {
                return interaction.reply("📭 Le journal est encore vierge.");
            }

            const embed = new EmbedBuilder()
                .setTitle(`📖 Chroniques : ${campaign.name}`)
                .setColor(0xF1C40F);

            campaign.journal.slice(-5).reverse().forEach(entry => {
                embed.addFields({ name: `🗓️ ${entry.date}`, value: `${entry.text}\n*(Par ${entry.author})*` });
            });

            await interaction.reply({ embeds: [embed] });
            break;
        }

        // --- GESTION DE L'EXPÉRIENCE ---
        case "xp-grant": {
            if (!campaign) return interaction.reply("❌ No active campaign.");
            if (!canEdit(campaign)) return interaction.reply("❌ Seul le MJ peut distribuer de l'XP.");
            
            const amount = interaction.options.getInteger("amount");
            const targetPlayer = interaction.options.getUser("player");
            let logs = [];

            if (!campaign.userActiveChar) campaign.userActiveChar = {};
            if (!campaign.characters) campaign.characters = {};

            if (targetPlayer) {
                const charId = campaign.userActiveChar[targetPlayer.id];
                const character = charId ? campaign.characters[charId] : null;
                if (!character) return interaction.reply("❌ Ce joueur n'a pas de personnage actif.");
                
                character.xp = (character.xp || 0) + amount;
                logs.push(`**${character.name}** (+${amount} XP)`);
            } else {
                const chars = Object.values(campaign.characters);
                if (chars.length === 0) return interaction.reply("📭 Aucun personnage enregistré dans cette campagne.");
                
                chars.forEach(c => {
                    c.xp = (c.xp || 0) + amount;
                    logs.push(`**${c.name}** (+${amount} XP)`);
                });
            }

            storage.save(db);
            await interaction.reply(`✨ **Progression !**\n${logs.join("\n")}`);
            break;
        }
        
        // --- DELETE ---
        case "delete": {
            const targetDelete = interaction.options.getString("name");
            const confirm = interaction.options.getString("confirm");

            if (!manager.sessions[targetDelete]) return interaction.reply("❌ Campaign not found.");
            if (confirm !== "DELETE") return interaction.reply("⚠️ Type `DELETE` to confirm.");

            delete manager.sessions[targetDelete];
            if (manager.active === targetDelete) manager.active = Object.keys(manager.sessions)[0] || null;

            storage.save(db);
            await interaction.reply(`🗑️ Campaign **${targetDelete}** wiped.`);
            break;
        }
    }
};
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const path = require("path");
const { downloadImage, generateID } = require("../utils/helpers");
const rollDice = require("../utils/diceEngine")

/**
 * MODULE CHARACTER
 * Gère l'intégralité du cycle de vie des personnages à travers toutes les campagnes.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();

    // --- 0. SÉCURISATION AMONT DE LA STRUCTURE DATA ---
    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].campaignManager) {
        db.guilds[serverID].campaignManager = { active: null, sessions: {} };
    }

    const manager = db.guilds[serverID].campaignManager;
    if (!manager.sessions) manager.sessions = {};

    // --- 1. SÉCURITÉ GLOBALE ---
    if (!manager.active || !manager.sessions[manager.active]) {
        return interaction.reply({ content: "⚠️ Aucune campagne active trouvée sur ce serveur.", flags: [MessageFlags.Ephemeral] });
    }

    const SERVER_URL = "https://aubalyss.fr";
    let targetCampaign = manager.sessions[manager.active];
    if (!targetCampaign.characters) targetCampaign.characters = {};
    if (!targetCampaign.userActiveChar) targetCampaign.userActiveChar = {};
    if (!targetCampaign.permissions) targetCampaign.permissions = { editors: [], visitors: [] };

    // --- 2. LOGIQUE DE SÉLECTION DU PERSONNAGE (RECHERCHE GLOBALE) ---
    const charIdParam = interaction.options.getString("character");
    let char = null;

    if (charIdParam) {
        // On cherche d'abord dans la session active
        char = targetCampaign.characters[charIdParam];

        // Si non trouvé, on scanne toutes les sessions
        if (!char) {
            for (const sessionName in manager.sessions) {
                const session = manager.sessions[sessionName];
                if (session.characters?.[charIdParam]) {
                    char = session.characters[charIdParam];
                    targetCampaign = session; // On bascule sur la bonne session
                    break;
                }
            }
        }
    } else {
        // Si aucun ID n'est fourni, on prend le perso actif du joueur dans la session active
        const activeId = targetCampaign.userActiveChar[interaction.user.id];
        char = activeId ? targetCampaign.characters[activeId] : null;
    }

    // Assurer les structures de base de la campagne sélectionnée au cas où elle change
    if (!targetCampaign.permissions) targetCampaign.permissions = { editors: [], visitors: [] };
    if (!targetCampaign.permissions.editors) targetCampaign.permissions.editors = [];
    if (!targetCampaign.permissions.visitors) targetCampaign.permissions.visitors = [];

    // --- 3. GESTION DES ACCÈS ---
    const canAccessCampaign = 
        targetCampaign.visibility !== "private" || 
        targetCampaign.ownerId === interaction.user.id || 
        targetCampaign.permissions.editors.includes(interaction.user.id) || 
        targetCampaign.permissions.visitors.includes(interaction.user.id) ||
        interaction.member.permissions.has("Administrator");

    if (!canAccessCampaign) {
        return interaction.reply({ content: "🔒 Cette campagne est privée et vous n'y avez pas accès.", flags: [MessageFlags.Ephemeral] });
    }

    const canEditCharacter = (targetChar) => {
        if (!targetChar) return false;
        if (!targetChar.permissions) targetChar.permissions = { editors: [], visitors: [] };
        if (!targetChar.permissions.editors) targetChar.permissions.editors = [];

        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");
    };

    const canViewCharacter = (targetChar) => {
        if (!targetChar) return false;
        if (targetChar.visibility !== "private") return true;
        
        if (!targetChar.permissions) targetChar.permissions = { editors: [], visitors: [] };
        if (!targetChar.permissions.editors) targetChar.permissions.editors = [];
        if (!targetChar.permissions.visitors) targetChar.permissions.visitors = [];

        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               targetChar.permissions.visitors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");
    };

    // --- 4. TRAITEMENT DES SOUS-COMMANDES ---
    switch (sub) {
        // --- CREATE ---
        case "create": {
            const charName = interaction.options.getString("name");
            const campaignId = interaction.options.getString("campaign") || manager.active;
            const avatar = interaction.options.getAttachment("portrait");
            const createTarget = manager.sessions[campaignId];

            if (!createTarget) return interaction.reply({ content: "❌ Campagne cible introuvable.", flags: [MessageFlags.Ephemeral] });
            if (!createTarget.characters) createTarget.characters = {};

            const newId = "char_" + generateID();
            let fileName = "default_avatar.png";
            if (avatar) {
                fileName = `char_${generateID()}${path.extname(avatar.name)}`;
                await downloadImage(avatar.url, fileName);
            }

            createTarget.characters[newId] = {
                id: newId,
                ownerId: interaction.user.id,
                name: charName,
                avatar: fileName,
                visibility: "public",
                stats: { },
                vitals: { },
                tokens: 0,
                bioPublic: "Un nouveau héros s'éveille.",
                bioPrivate: "Aucun secret pour le moment.",
                permissions: { editors: [], visitors: [] },
                overrides: {}
            };

            if (!createTarget.userActiveChar) createTarget.userActiveChar = {};
            createTarget.userActiveChar[interaction.user.id] = newId;

            storage.save(db);
            await interaction.reply(`👤 **${charName}** a été créé dans la campagne **${campaignId}** !`);
            break;
        }

        // --- LIST ---
        case "list": {
            const selectedCampaignName = interaction.options.getString("campaign") || manager.active;
            const listTarget = manager.sessions[selectedCampaignName];

            if (!listTarget) return interaction.reply({ content: "❌ Campagne introuvable.", flags: [MessageFlags.Ephemeral] });

            const charEntries = Object.values(listTarget.characters || {});
            if (charEntries.length === 0) return interaction.reply(`📭 Aucun personnage dans **${selectedCampaignName}**.`);

            const embed = new EmbedBuilder()
                .setTitle(`👤 Personnages : ${selectedCampaignName}`)
                .setColor(0x5865F2);

            const description = charEntries.map(c => {
                const isOwner = c.ownerId === interaction.user.id;
                const isActive = listTarget.userActiveChar?.[interaction.user.id] === c.id;
                return `${isActive ? '🔹' : '🔸'} **${c.name}** (${isOwner ? 'Propriétaire' : 'PNJ'})${isActive ? ' *(Actif)*' : ''}`;
            }).join("\n");

            embed.setDescription(description);
            await interaction.reply({ embeds: [embed] });
            break;
        }

        // --- SHOW ---
        case "show": {
            const targetUser = interaction.options.getUser("player");
            const isHidden = interaction.options.getBoolean("hidden") ?? true;
            let displayChar = char;

            if (targetUser) {
                const otherId = targetCampaign.userActiveChar?.[targetUser.id];
                displayChar = otherId ? targetCampaign.characters[otherId] : null;
            }

            if (!displayChar) {
                return interaction.reply({ content: "❌ Aucun personnage trouvé.", flags: [MessageFlags.Ephemeral] });
            }

            if (!canViewCharacter(displayChar)) {
                return interaction.reply({ content: "🔒 Cette fiche est privée.", flags: [MessageFlags.Ephemeral] });
            }

            const embed = new EmbedBuilder()
                .setTitle(displayChar.name)
                .setThumbnail(`${SERVER_URL}/uploads/${displayChar.avatar}`)
                .setColor(displayChar.ownerId === interaction.user.id ? 0x2ECC71 : 0x3498DB);

            if (displayChar.tokens > 0) embed.addFields({ name: "✨ Tokens", value: "⭐".repeat(displayChar.tokens) });

            let vitalsStr = "";
            for (const [k, v] of Object.entries(displayChar.vitals || {})) vitalsStr += `**${k}:** \`${v}\`  `;
            embed.addFields({ name: "📊 Vitals", value: vitalsStr || "N/A" });

            for (const [n, v] of Object.entries(displayChar.stats || {})) embed.addFields({ name: n, value: `**${v}**`, inline: true });

            if (displayChar.xp) embed.addFields({ name: "✨ Expérience", value: `\`${displayChar.xp}\` XP`, inline: true });

            embed.addFields({ name: "📖 Biographie", value: displayChar.bioPublic || "Aucune.", inline: false });

            if (canEditCharacter(displayChar) && isHidden) {
                embed.addFields({ 
                    name: "🕵️ Notes Privées", 
                    value: displayChar.bioPrivate || "Aucun secret enregistré." 
                });
            } else if (canEditCharacter(displayChar) && !isHidden && displayChar.bioPrivate) {
                embed.setFooter({ text: "🔒 Tes notes privées ont été masquées pour cet affichage public." });
            }

            await interaction.reply({ 
                embeds: [embed], 
                flags: isHidden ? [MessageFlags.Ephemeral] : [] 
            });
            break;
        }

        // --- ROLL ---
        case "roll": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            const statInput = interaction.options.getString("stat"); 
            const bonus = interaction.options.getInteger("bonus") || 0;
            const malus = interaction.options.getInteger("malus") || 0;
            
            if (!char.stats) char.stats = {};
            if (!char.overrides) char.overrides = {};

            const userMacros = db.macros?.[interaction.user.id] || {};
            const statVal = char.stats[statInput] || 0;
            const system = char.overrides.system || targetCampaign.rules?.system || "roll_above";
            const faces = interaction.options.getInteger("faces") || char.overrides.dice || targetCampaign.rules?.dice || 20;

            let formula;
            let rollTitle = `Test de ${statInput}`;

            if (statInput && userMacros[statInput.toLowerCase()]) {
                formula = userMacros[statInput.toLowerCase()];
                rollTitle = `Action : ${statInput}`;
                if (bonus !== 0) formula += ` + ${bonus}`;
                if (malus !== 0) formula += ` - ${malus}`;
            } else {
                switch (system) {
                    case "roll_under":
                        formula = `1d${faces} <= ${statVal + bonus - malus}`;
                        break;
                    case "stat_only":
                        formula = `${statVal}d${faces} + ${bonus - malus}`;
                        rollTitle = `Réserve : ${statInput}`;
                        break;
                    case "success_count":
                        formula = `${statVal}d${faces}ms4`; 
                        rollTitle = `Succès : ${statInput}`;
                        break;
                    default:
                        formula = `1d${faces} + ${statVal} + ${bonus - malus}`;
                }
            }

            try {
                const roll = rollDice(formula);
                const embed = new EmbedBuilder()
                    .setAuthor({ name: `${char.name} - ${rollTitle}`, iconURL: `${SERVER_URL}/uploads/${char.avatar}` })
                    .setColor(roll.check ? (roll.check.isSuccess ? 0x2ecc71 : 0xe74c3c) : 0x5865F2)
                    .addFields({ 
                        name: `# ${roll.value}${roll.type || ""}`, 
                        value: `**Détails:** \`[${roll.formula} (${roll.detail})]\`` + 
                            (roll.check ? `\n**Résultat:** ${roll.check.label} (Cible ${roll.check.condition})` : ""),
                        inline: false 
                    });
                await interaction.reply({ embeds: [embed] });
            } catch (e) {
                await interaction.reply({ content: "❌ Erreur formule : " + e.message, flags: [MessageFlags.Ephemeral] });
            }
            break;
        }

        // --- SET-STAT ---
        case "set-stat": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });
            
            const sName = interaction.options.getString("name");
            const sVal = interaction.options.getInteger("value");
            
            if (!char.stats) char.stats = {};
            char.stats[sName] = sVal;
            
            storage.save(db);
            await interaction.reply({ content: `✅ **${sName}** réglé sur **${sVal}** pour ${char.name}.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        // REMOVE-STAT
        case "remove-stat": {
            if (!char || !canEditCharacter(char)) return interaction.reply({ content: "❌ Erreur accès/perso.", flags: [MessageFlags.Ephemeral] });
            const sName = interaction.options.getString("name");
            
            if (char.stats?.[sName] !== undefined) {
                delete char.stats[sName];
                storage.save(db);
                await interaction.reply({ content: `🗑️ Stat **${sName}** supprimée.`, flags: [MessageFlags.Ephemeral] });
            } else {
                await interaction.reply({ content: "⚠️ Stat introuvable.", flags: [MessageFlags.Ephemeral] });
            }
            break;
        }

        // --- SET-VITAL ---
        case "set-vital": {
            if (!char || !canEditCharacter(char)) return interaction.reply({ content: "❌ Erreur accès/perso.", flags: [MessageFlags.Ephemeral] });
            const vName = interaction.options.getString("name");
            const vVal = interaction.options.getString("value");
            
            if (!char.vitals) char.vitals = {};
            char.vitals[vName] = vVal;
            
            storage.save(db);
            await interaction.reply({ content: `📊 **${vName}** : **${vVal}**.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        // --- REMOVE-VITAL ---
        case "remove-vital": {
            if (!char || !canEditCharacter(char)) return interaction.reply({ content: "❌ Erreur accès/perso.", flags: [MessageFlags.Ephemeral] });
            const vName = interaction.options.getString("name");
            
            if (char.vitals?.[vName]) {
                delete char.vitals[vName];
                storage.save(db);
                await interaction.reply({ content: `🗑️ Vital **${vName}** supprimé.`, flags: [MessageFlags.Ephemeral] });
            } else {
                await interaction.reply({ content: "⚠️ Vital introuvable.", flags: [MessageFlags.Ephemeral] });
            }
            break;
        }

        // --- TOKENS ---
        case "token-add":
        case "token-remove": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });
            
            if (char.tokens === undefined) char.tokens = 0;
            if (sub === "token-add") char.tokens++;
            else if (char.tokens > 0) char.tokens--;

            storage.save(db);
            await interaction.reply({ content: `🪙 **${char.name}** tokens: **${char.tokens}**` });
            break;
        }

        case "visibility-edit": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Only the owner can change settings.", flags: [MessageFlags.Ephemeral] });
            
            const visibility = interaction.options.getString("visibility");
            if (visibility) char.visibility = visibility;
            
            storage.save(db);
            await interaction.reply({ content: `⚙️ Settings updated for **${char.name}**.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        case "visibility-grant": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Only the owner can share access.", flags: [MessageFlags.Ephemeral] });
            
            const user = interaction.options.getUser("user");
            const role = interaction.options.getString("role");
            
            if (!char.permissions) char.permissions = { editors: [], visitors: [] };
            if (!char.permissions.editors) char.permissions.editors = [];
            if (!char.permissions.visitors) char.permissions.visitors = [];

            if (role === "editor") char.permissions.editors.push(user.id);
            else char.permissions.visitors.push(user.id);
            
            storage.save(db);
            await interaction.reply({content:`🤝 Access granted to **${user.username}** as **${role}**.`, flags: [MessageFlags.Ephemeral]});
            break;
        }

        // --- SETTINGS OVERRIDE ---
        case "settings-override": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage sélectionné.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });

            if (!char.overrides) char.overrides = {};
            
            const nSys = interaction.options.getString("system");
            const nDice = interaction.options.getInteger("faces");

            if (nSys) char.overrides.system = (nSys === "inherit") ? undefined : nSys;
            if (nDice) char.overrides.dice = nDice;

            storage.save(db);
            await interaction.reply({ content: `⚙️ Rules updated for **${char.name}**.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        // --- BIO ---
        case "edit-bio": {
            if (!char || !canEditCharacter(char)) return interaction.reply({ content: "❌ Personnage introuvable ou accès refusé.", flags: [MessageFlags.Ephemeral] });
            
            const modal = new ModalBuilder()
                .setCustomId(`char_bio_${char.id}`)
                .setTitle(`Bio: ${char.name}`);
            const pub = new TextInputBuilder().setCustomId('public').setLabel("Bio Publique").setStyle(TextInputStyle.Paragraph).setValue(char.bioPublic || "").setRequired(false);
            const priv = new TextInputBuilder().setCustomId('private').setLabel("Notes Privées").setStyle(TextInputStyle.Paragraph).setValue(char.bioPrivate || "").setRequired(false);
            modal.addComponents(new ActionRowBuilder().addComponents(pub), new ActionRowBuilder().addComponents(priv));
            await interaction.showModal(modal);
            break;
        }

        // --- SWITCH ---
        case "switch": {
            const targetId = interaction.options.getString("character");
            if (!targetCampaign.characters) targetCampaign.characters = {};
            const targetChar = targetCampaign.characters[targetId];

            if (!targetChar || targetChar.ownerId !== interaction.user.id) {
                return interaction.reply({ 
                    content: "❌ Sélection invalide.", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            if (!targetCampaign.userActiveChar) targetCampaign.userActiveChar = {};
            targetCampaign.userActiveChar[interaction.user.id] = targetId;

            manager.active = targetCampaign.name; 
            storage.save(db);
            
            await interaction.reply({
                content: `🔄 **${targetChar.name}** est désormais votre personnage actif et la campagne **${targetCampaign.name}** devient votre contexte principal.`
            });
            break;
        }

        // --- DELETE ---
        case "delete": {
            if (!char || char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Propriété requise.", flags: [MessageFlags.Ephemeral] });
            
            delete targetCampaign.characters[char.id];
            storage.save(db);
            await interaction.reply(`🗑️ **${char.name}** supprimé.`);
            break;
        }
    }
};
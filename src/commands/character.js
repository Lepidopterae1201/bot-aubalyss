const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const path = require("path");
const { downloadImage, generateID } = require("../utils/helpers");
const rollDice = require("../utils/diceEngine")

/**
 * MODULE CHARACTER
 * Gère l'intégralité du cycle de vie des personnages dans une campagne active.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    const manager = db.guilds[serverID]?.campaignManager;

    // --- 1. SÉCURITÉ CAMPAGNE ---
    if (!manager || !manager.active) {
        return interaction.reply({ content: "⚠️ No active campaign found.", flags: [MessageFlags.Ephemeral] });
    }

    const campaign = manager.sessions[manager.active];
    if (!campaign) {
        return interaction.reply({ content: "⚠️ Campaign session data is missing.", flags: [MessageFlags.Ephemeral] });
    }

    const SERVER_URL = "https://aubalyss.fr";

    // --- 2. LOGIQUE DE SÉLECTION DU PERSONNAGE ---
    const charIdParam = interaction.options.getString("character");
    let char = null;
    let targetCampaign = campaign; // Par défaut, la campagne active

    if (charIdParam) {
        // 1. On cherche d'abord dans la campagne active (performance)
        char = campaign.characters?.[charIdParam];

        // 2. Si pas trouvé, on scanne TOUTES les sessions du manager
        if (!char) {
            for (const sessionName in manager.sessions) {
                const found = manager.sessions[sessionName].characters?.[charIdParam];
                if (found) {
                    char = found;
                    targetCampaign = manager.sessions[sessionName]; // On change le contexte pour cette commande
                    break;
                }
            }
        }
    } else {
        // Comportement par défaut : personnage actif de la campagne active
        const activeId = campaign.userActiveChar?.[interaction.user.id];
        char = campaign.characters?.[activeId];
    }

    // --- 3. GESTION DES ACCÈS ET PERMISSIONS ---
    
    const canAccessCampaign = 
        campaign.visibility !== "private" || 
        campaign.ownerId === interaction.user.id || 
        campaign.permissions.editors.includes(interaction.user.id) || 
        campaign.permissions.visitors.includes(interaction.user.id) ||
        interaction.member.permissions.has("Administrator");

    if (!canAccessCampaign) {
        return interaction.reply({ content: "🔒 This campaign is private and you don't have access.", flags: [MessageFlags.Ephemeral] });
    }

    const canEditCharacter = (targetChar) => {
        if (!targetChar) return false;
        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const path = require("path");
const { downloadImage, generateID } = require("../utils/helpers");
const rollDice = require("../utils/diceEngine")
    };

    const canViewCharacter = (targetChar) => {
        if (!targetChar) return false;
        if (targetChar.visibility !== "private") return true;
        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               targetChar.permissions.visitors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");
    };

    switch (sub) {
        // --- CREATE ---
        case "create": {
            const charName = interaction.options.getString("name");
            const campaignId = interaction.options.getString("campaign") || manager.active; // Utilise l'option ou la campagne active
            const avatar = interaction.options.getAttachment("portrait");
            
            // On récupère la session cible
            const targetCampaign = manager.sessions[campaignId];

            if (!targetCampaign) {
                return interaction.reply({ content: "❌ Campagne introuvable. Veuillez en sélectionner une valide.", flags: [MessageFlags.Ephemeral] });
            }

            const newId = "char_" + generateID();

            let fileName = "default_avatar.png";
            if (avatar) {
                fileName = `char_${generateID()}${path.extname(avatar.name)}`;
                await downloadImage(avatar.url, fileName);
            }

            // On enregistre dans la campagne sélectionnée
            targetCampaign.characters[newId] = {
                id: newId,
                ownerId: interaction.user.id,
                name: charName,
                avatar: fileName,
                visibility: "public",
                stats: { },
                vitals: { "HP": "20/20"},
                tokens: 0,
                bioPublic: "A new hero rises.",
                bioPrivate: "No secrets yet.",
                permissions: { editors: [], visitors: [] },
                overrides: {}
            };

            // Définit ce personnage comme actif pour l'utilisateur dans cette campagne précise
            if (!targetCampaign.userActiveChar) targetCampaign.userActiveChar = {};
            targetCampaign.userActiveChar[interaction.user.id] = newId;

            storage.save(db);
            await interaction.reply(`👤 **${charName}** créé avec succès dans la campagne **${campaignId}** !`);
            break;
        }

        // --- SET-VITAL ---
        case "set-vital": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage trouvé.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            const vName = interaction.options.getString("name");
            const vVal = interaction.options.getString("value");

            if (!char.vitals) char.vitals = {};
            char.vitals[vName] = vVal;

            storage.save(db);
            await interaction.reply({ content: `📊 Ressource **${vName}** réglée sur **${vVal}** pour **${char.name}**.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        // --- REMOVE-VITAL ---
        case "remove-vital": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage trouvé.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            const vName = interaction.options.getString("name");

            if (char.vitals && char.vitals[vName] !== undefined) {
                delete char.vitals[vName];
                storage.save(db);
                await interaction.reply({ content: `🗑️ Ressource **${vName}** supprimée pour **${char.name}**.`, flags: [MessageFlags.Ephemeral] });
            } else {
                await interaction.reply({ content: "⚠️ Ressource introuvable.", flags: [MessageFlags.Ephemeral] });
            }
            break;
        }

        // --- LIST ---
        case "list": {
            const selectedCampaignName = interaction.options.getString("campaign") || manager.active;
            const targetCampaign = manager.sessions[selectedCampaignName];

            if (!targetCampaign) {
                return interaction.reply({ content: "❌ Campagne introuvable.", flags: [MessageFlags.Ephemeral] });
            }

            const charEntries = Object.values(targetCampaign.characters || {});
            if (charEntries.length === 0) {
                return interaction.reply(`📭 Aucun personnage dans la campagne **${selectedCampaignName}**.`);
            }

            const embed = new EmbedBuilder()
                .setTitle(`👤 Personnages : ${selectedCampaignName}`)
                .setColor(0x5865F2);

            const description = charEntries.map(c => {
                const isOwner = c.ownerId === interaction.user.id;
                const isActive = targetCampaign.userActiveChar?.[interaction.user.id] === c.id;
                return `${isActive ? '🔹' : '🔸'} **${c.name}** (${isOwner ? 'Propriétaire' : 'PNJ/Autre'})${isActive ? ' *(Actif)*' : ''}`;
            }).join("\n");

            embed.setDescription(description);
            await interaction.reply({ embeds: [embed] });
            break;
        }

        // --- SHOW ---
        case "show": {
            // "joueur" -> "player"
            const targetUser = interaction.options.getUser("player");
            let displayChar = char;

            if (targetUser) {
                const otherId = campaign.userActiveChar?.[targetUser.id];
                displayChar = campaign.characters[otherId];
            }

            if (!displayChar) return interaction.reply("❌ Character not found.");
            if (!canViewCharacter(displayChar)) return interaction.reply({ content: "🔒 This character sheet is private.", flags: [MessageFlags.Ephemeral] });

            const embed = new EmbedBuilder()
                .setTitle(displayChar.name)
                .setThumbnail(`${SERVER_URL}/uploads/${displayChar.avatar}`)
                .setColor(displayChar.ownerId === interaction.user.id ? 0x2ECC71 : 0x3498DB);

            if (displayChar.tokens > 0) embed.addFields({ name: "✨ Tokens", value: "⭐".repeat(displayChar.tokens) });

            let vitals = "";
            for (const [k, v] of Object.entries(displayChar.vitals)) vitals += `**${k}:** \`${v}\`  `;
            embed.addFields({ name: "📊 Vitals", value: vitals || "N/A" });

            for (const [n, v] of Object.entries(displayChar.stats)) embed.addFields({ name: n, value: `**${v}**`, inline: true });

            if (displayChar.xp) {
                embed.addFields({ name: "✨ Expérience", value: `\`${displayChar.xp}\` XP`, inline: true });
            }

            embed.addFields({ name: "📖 Biography", value: displayChar.bioPublic, inline: false });

            if (canEditCharacter(displayChar)) {
                embed.addFields({ name: "🕵️ Private Notes", value: displayChar.bioPrivate });
            }

            await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
            break;
        }

        // --- ROLL ---
        case "roll": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });

            const statInput = interaction.options.getString("stat"); 
            const bonus = interaction.options.getInteger("bonus") || 0;
            const malus = interaction.options.getInteger("malus") || 0;
            
            const userMacros = db.macros?.[interaction.user.id] || {};
            const statVal = char.stats[statInput] || 0;

            // Récupération du système (priorité : override perso > règles campagne > défaut)
            const system = char.overrides?.system || campaign.rules.system || "roll_above";
            const faces = interaction.options.getInteger("faces") || char.overrides?.dice || campaign.rules.dice || 20;

            let formula;
            let rollTitle = `Test de ${statInput}`;

            // 1. GESTION DES MACROS (Prioritaires)
            if (userMacros[statInput.toLowerCase()]) {
                formula = userMacros[statInput.toLowerCase()];
                rollTitle = `Action : ${statInput}`;
                if (bonus !== 0) formula += ` + ${bonus}`;
                if (malus !== 0) formula += ` - ${malus}`;
            } 
            // 2. GESTION DES SYSTÈMES DYNAMIQUES
            else {
                switch (system) {
                    case "roll_under":
                        // Format : 1d20 <= Seuil (Stat + Bonus - Malus)
                        formula = `1d${faces} <= ${statVal + bonus - malus}`;
                        break;

                    case "stat_only":
                        // Format : Lancer X dés (X = valeur de la stat)
                        formula = `${statVal}d${faces} + ${bonus - malus}`;
                        rollTitle = `Lancer de réserve : ${statInput}`;
                        break;

                    case "success_count":
                        // Format : X dés lancés, on compte les succès (seuil >= 4 par défaut ici)
                        // Note : 'ms4' est la syntaxe standard pour 'margin success 4'
                        formula = `${statVal}d${faces}ms4`; 
                        rollTitle = `Jet de succès : ${statInput}`;
                        break;

                    case "roll_above":
                    default:
                        // Format Classique : 1d20 + Stat + Bonus - Malus
                        formula = `1d${faces} + ${statVal} + ${bonus - malus}`;
                        break;
                }
            }

            try {
                const roll = rollDice(formula);
                const embed = new EmbedBuilder()
                    .setAuthor({ 
                        name: `${char.name} - ${rollTitle}`, 
                        iconURL: `${SERVER_URL}/uploads/${char.avatar}` 
                    })
                    // Couleur dynamique selon la réussite (si le moteur de dés gère le .check)
                    .setColor(roll.check ? (roll.check.isSuccess ? 0x2ecc71 : 0xe74c3c) : 0x5865F2)
                    .addFields({ 
                        name: `# ${roll.value}${roll.type || ""}`, 
                        value: `**Détails:** \`[${roll.formula} (${roll.detail})]\`` + 
                            (roll.check ? `\n**Résultat:** ${roll.check.label} (Cible ${roll.check.condition})` : ""),
                        inline: false 
                    });

                // Réponse éphémère ou non selon tes besoins (ici standard pour voir les jets du MJ/joueurs)
                await interaction.reply({ embeds: [embed] });
            } catch (e) {
                console.error("Erreur de jet :", e);
                await interaction.reply({ content: "❌ Erreur dans la formule de dé : " + e.message, flags: [MessageFlags.Ephemeral] });
            }
            break;
        }

        // --- SET-STAT ---
        case "set-stat": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });

            // "nom" -> "name" | "valeur" -> "value"
            const sName = interaction.options.getString("name");
            const sVal = interaction.options.getInteger("value");
            char.stats[sName] = sVal;

            storage.save(db);
            await interaction.reply(`✅ **${sName}** set to **${sVal}** for ${char.name}.`);
            break;
        }

        // REMOVE-STAT
        case "remove-stat": {
            if (!char) return interaction.reply({ content: "❌ Aucun personnage trouvé.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            const sName = interaction.options.getString("name");

            if (char.stats && char.stats[sName] !== undefined) {
                delete char.stats[sName];
                storage.save(db);
                await interaction.reply({ 
                    content: `🗑️ Statistique **${sName}** supprimée pour **${char.name}**.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            } else {
                await interaction.reply({ 
                    content: `⚠️ La statistique **${sName}** n'existe pas pour ce personnage.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }
            break;
        }

        // --- TOKENS ---
        case "token-add":
        case "token-remove": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });
            
            if (sub === "token-add") char.tokens++;
            else if (char.tokens > 0) char.tokens--;

            storage.save(db);
            await interaction.reply(`🪙 **${char.name}** tokens: **${char.tokens}**`);
            break;
        }

        case "visibility-edit": {
            if (char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Only the owner can change settings.", flags: [MessageFlags.Ephemeral] });
            const visibility = interaction.options.getString("visibility");
            if (visibility) char.visibility = visibility;
            storage.save(db);
            await interaction.reply({ content: `⚙️ Settings updated for **${char.name}**.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        case "visibility-grant": {
            if (char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Only the owner can share access.", flags: [MessageFlags.Ephemeral] });
            const user = interaction.options.getUser("user");
            const role = interaction.options.getString("role");
            if (role === "editor") char.permissions.editors.push(user.id);
            else char.permissions.visitors.push(user.id);
            storage.save(db);
            await interaction.reply(`🤝 Access granted to **${user.username}** as **${role}**.`);
            break;
        }

        // --- SETTINGS OVERRIDE ---
        case "settings-override": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });

            if (!char.overrides) char.overrides = {};
            
            // "systeme" -> "system"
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
            const serverID = interaction.guildId;
            const manager = db.guilds[serverID]?.campaignManager;
            const activeSession = manager?.active;
            const campaign = manager?.sessions[activeSession];

            // On récupère l'ID (la clé du dictionnaire characters)
            const charId = interaction.options.getString('character') || campaign?.userActiveChar?.[interaction.user.id];
            const char = campaign?.characters[charId];

            if (!char) return interaction.reply({ content: "❌ Personnage introuvable.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            // Configuration du Modal
            const modal = new ModalBuilder()
                .setCustomId(`char_bio_${charId}`)
                .setTitle(`Bio: ${char.name}`);

            const pub = new TextInputBuilder()
                .setCustomId('public')
                .setLabel("Public Bio")
                .setStyle(TextInputStyle.Paragraph)
                .setValue(char.bioPublic || "")
                .setRequired(false);

            const priv = new TextInputBuilder()
                .setCustomId('private')
                .setLabel("Private Notes")
                .setStyle(TextInputStyle.Paragraph)
                .setValue(char.bioPrivate || "")
                .setRequired(false);

            modal.addComponents(
                new ActionRowBuilder().addComponents(pub), 
                new ActionRowBuilder().addComponents(priv)
            );

            // --- CETTE LIGNE ÉTAIT MANQUANTE ---
            await interaction.showModal(modal);
            break;
        }

        // --- SWITCH ---
        case "switch": {
            const targetId = interaction.options.getString("id");
            if (!campaign.characters[targetId] || campaign.characters[targetId].ownerId !== interaction.user.id) {
                return interaction.reply({ content: "❌ Invalid character selection.", flags: [MessageFlags.Ephemeral] });
            }
            campaign.userActiveChar[interaction.user.id] = targetId;
            storage.save(db);
            await interaction.reply(`🔄 **${campaign.characters[targetId].name}** is now your active character.`);
            break;
        }

        // --- DELETE ---
        case "delete": {
            if (char.ownerId !== interaction.user.id) return interaction.reply({ content: "❌ Ownership required.", flags: [MessageFlags.Ephemeral] });

            delete campaign.characters[char.id];
            storage.save(db);
            await interaction.reply(`🗑️ **${char.name}** deleted.`);
            break;
        }
    }
};
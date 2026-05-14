const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const path = require("path");
const { downloadImage, generateID } = require("../utils/helpers");
const rollDice = require("../utils/diceEngine");

/**
 * MODULE CHARACTER
 * Gère l'intégralité du cycle de vie des personnages dans une campagne active.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    const manager = db.guilds[serverID].campaignManager;

    // --- 1. SÉCURITÉ CAMPAGNE ---
    if (!manager || !manager.active) {
        return interaction.reply({ content: "⚠️ No active campaign found.", flags: [MessageFlags.Ephemeral] });
    }

    const campaign = manager.sessions[manager.active];
    const SERVER_URL = "https://aubalyss.fr";

    // --- 2. LOGIQUE DE SÉLECTION DU PERSONNAGE ---
    // "personnage" -> "character"
    const charIdParam = interaction.options.getString("character");
    const activeId = campaign.userActiveChar?.[interaction.user.id];
    const targetCharId = charIdParam || activeId;
    const char = campaign.characters[targetCharId];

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
               interaction.member.permissions.has("Administrator");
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
            // "nom" -> "name"
            const charName = interaction.options.getString("name");
            const avatar = interaction.options.getAttachment("portrait");
            const newId = "char_" + generateID();

            let fileName = "default_avatar.png";
            if (avatar) {
                fileName = `char_${generateID()}${path.extname(avatar.name)}`;
                await downloadImage(avatar.url, fileName);
            }

            campaign.characters[newId] = {
                id: newId,
                ownerId: interaction.user.id,
                name: charName,
                avatar: fileName,
                visibility: "public",
                stats: { "Force": 10, "Agility": 10, "Intelligence": 10 },
                vitals: { "HP": "20/20", "Energy": "10/10" },
                tokens: 0,
                bioPublic: "A new hero rises.",
                bioPrivate: "No secrets yet.",
                permissions: { editors: [], visitors: [] },
                overrides: {}
            };

            if (!campaign.userActiveChar) campaign.userActiveChar = {};
            campaign.userActiveChar[interaction.user.id] = newId;

            storage.save(db);
            await interaction.reply(`👤 **${charName}** created successfully!`);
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

            await interaction.reply({ embeds: [embed] });
            break;
        }

        // --- ROLL ---
        case "roll": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", flags: [MessageFlags.Ephemeral] });

            const statInput = interaction.options.getString("stat"); 
            const bonus = interaction.options.getInteger("bonus") || 0;
            const malus = interaction.options.getInteger("malus") || 0;
            
            const userMacros = db.macros?.[interaction.user.id] || {};
            const system = char.overrides?.system || campaign.rules.system || "d20";
            const faces = interaction.options.getInteger("faces") || char.overrides?.dice || campaign.rules.dice || 20;

            let formula;
            let rollTitle = `Test de ${statInput}`;

            if (userMacros[statInput.toLowerCase()]) {
                formula = userMacros[statInput.toLowerCase()];
                rollTitle = `Action : ${statInput}`;
                if (bonus !== 0) formula += ` + ${bonus}`;
                if (malus !== 0) formula += ` - ${malus}`;
            } 
            else {
                const statVal = char.stats[statInput] || 0;
                formula = `1d${faces}`;

                if (system === "roll_under") {
                    const target = statVal + bonus - malus;
                    formula += ` <= ${target}`;
                } else {
                    if (statVal !== 0) formula += ` + ${statVal}`;
                    if (bonus !== 0) formula += ` + ${bonus}`;
                    if (malus !== 0) formula += ` - ${malus}`;
                }
            }

            try {
                const roll = rollDice(formula);
                const embed = new EmbedBuilder()
                    .setAuthor({ 
                        name: `${char.name} - ${rollTitle}`, 
                        iconURL: `${SERVER_URL}/uploads/${char.avatar}` 
                    })
                    .setColor(roll.check ? (roll.check.isSuccess ? 0x2ecc71 : 0xe74c3c) : 0x5865F2)
                    .addFields({ 
                        name: `# ${roll.value}${roll.type}`, 
                        value: `**Détails:** \`[${roll.formula} (${roll.detail})]\`` + 
                               (roll.check ? `\n**Résultat:** ${roll.check.label} (Cible ${roll.check.condition})` : ""),
                        inline: false 
                    });

                await interaction.reply({ embeds: [embed] });
            } catch (e) {
                await interaction.reply({ content: "❌ Erreur : " + e.message, flags: [MessageFlags.Ephemeral] });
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
            // On s'assure de récupérer l'ID correct utilisé comme clé dans l'objet characters
            const charId = interaction.options.getString('character') || db.guilds[serverID].campaignManager.sessions[db.guilds[serverID].campaignManager.active].activeChar;
            const char = campaign.characters[charId];

            if (!char) return interaction.reply({ content: "❌ Personnage introuvable.", flags: [MessageFlags.Ephemeral] });
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Accès refusé.", flags: [MessageFlags.Ephemeral] });

            // On passe charId (la clé) et non char.name pour le customId
            const modal = new ModalBuilder().setCustomId(`char_bio_${charId}`).setTitle(`Bio: ${char.name}`);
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
            
            // "confirmation" -> "confirm"
            if (interaction.options.getString("confirm") !== char.name) return interaction.reply({ content: "❌ Confirmation failed.", flags: [MessageFlags.Ephemeral] });

            delete campaign.characters[char.id];
            storage.save(db);
            await interaction.reply(`🗑️ **${char.name}** deleted.`);
            break;
        }
    }
};
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require("discord.js");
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
        return interaction.reply({ content: "⚠️ No active campaign found.", ephemeral: true });
    }

    const campaign = manager.sessions[manager.active];
    const SERVER_URL = "https://aubalyss.fr";

    // --- 2. LOGIQUE DE SÉLECTION DU PERSONNAGE ---
    // On utilise le paramètre "personnage" (ID) s'il existe, sinon le personnage actif du joueur.
    const charIdParam = interaction.options.getString("personnage");
    const activeId = campaign.userActiveChar?.[interaction.user.id];
    const targetCharId = charIdParam || activeId;
    const char = campaign.characters[targetCharId];

    // --- 3. GESTION DES ACCÈS ET PERMISSIONS ---
    
    // Vérifier si l'utilisateur peut voir la campagne (si privée)
    const canAccessCampaign = 
        campaign.visibility !== "private" || 
        campaign.ownerId === interaction.user.id || 
        campaign.permissions.editors.includes(interaction.user.id) || 
        campaign.permissions.visitors.includes(interaction.user.id) ||
        interaction.member.permissions.has("Administrator");

    if (!canAccessCampaign) {
        return interaction.reply({ content: "🔒 This campaign is private and you don't have access.", ephemeral: true });
    }

    /**
     * Helper : Vérifie si l'utilisateur peut MODIFIER le personnage (Owner ou Editor)
     */
    const canEditCharacter = (targetChar) => {
        if (!targetChar) return false;
        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");
    };

    /**
     * Helper : Vérifie si l'utilisateur peut VOIR le personnage
     */
    const canViewCharacter = (targetChar) => {
        if (!targetChar) return false;
        if (targetChar.visibility !== "private") return true;
        return targetChar.ownerId === interaction.user.id || 
               targetChar.permissions.editors.includes(interaction.user.id) || 
               targetChar.permissions.visitors.includes(interaction.user.id) || 
               interaction.member.permissions.has("Administrator");
    };

    switch (sub) {
        // --- CREATE : Initialisation d'une nouvelle fiche ---
        case "create":
            const charName = interaction.options.getString("nom");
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
                visibility: "public", // Par défaut public au sein de la campagne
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

        // --- SHOW : Affichage de la fiche (Public ou Privé) ---
        case "show":
            const targetUser = interaction.options.getUser("joueur");
            let displayChar = char;

            if (targetUser) {
                const otherId = campaign.userActiveChar?.[targetUser.id];
                displayChar = campaign.characters[otherId];
            }

            if (!displayChar) return interaction.reply("❌ Character not found.");
            if (!canViewCharacter(displayChar)) return interaction.reply({ content: "🔒 This character sheet is private.", ephemeral: true });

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

            // On affiche les secrets uniquement aux éditeurs/proprio
            if (canEditCharacter(displayChar)) {
                embed.addFields({ name: "🕵️ Private Notes", value: displayChar.bioPrivate });
            }

            await interaction.reply({ embeds: [embed] });
            break;

        // --- ROLL : Le moteur de jeu avec Bonus/Malus et Overrides ---
        case "roll": {
            if (!canEditCharacter(char)) return interaction.reply({ content: "❌ Access denied.", ephemeral: true });

            const statInput = interaction.options.getString("stat"); // Peut être "Force" ou "AttaqueEpee"
            const bonus = interaction.options.getInteger("bonus") || 0;
            const malus = interaction.options.getInteger("malus") || 0;
            
            const userMacros = db.macros?.[interaction.user.id] || {};
            const system = char.overrides?.system || campaign.rules.system || "d20";
            const faces = interaction.options.getInteger("faces") || char.overrides?.dice || campaign.rules.dice || 20;

            let formula;
            let rollTitle = `Test de ${statInput}`;

            // --- PRIORITÉ 1 : LA MACRO ---
            if (userMacros[statInput.toLowerCase()]) {
                formula = userMacros[statInput.toLowerCase()];
                rollTitle = `Action : ${statInput}`;
                
                // On applique les bonus/malus même sur une macro
                if (bonus !== 0) formula += ` + ${bonus}`;
                if (malus !== 0) formula += ` - ${malus}`;
            } 
            // --- PRIORITÉ 2 : LA STATISTIQUE DU PERSO ---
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

            // --- EXÉCUTION ---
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
                await interaction.reply({ content: "❌ Erreur : " + e.message, ephemeral: true });
            }
            break;
        }

        // --- SET-STAT : Modification manuelle d'une valeur ---
        case "set-stat": {
            const check = validateOwnership();
            if (!check.valid) return interaction.reply(check.msg);

            const sName = interaction.options.getString("nom");
            const sVal = interaction.options.getInteger("valeur");
            char.stats[sName] = sVal;

            storage.save(db);
            await interaction.reply(`✅ **${sName}** set to **${sVal}** for ${char.name}.`);
            break;
        }

        // --- TOKENS ---
        case "token-add":
        case "token-remove": {
            if (!canEditCharacter(char)) return interaction.reply("❌ Access denied.");
            
            if (sub === "token-add") char.tokens++;
            else if (char.tokens > 0) char.tokens--;

            storage.save(db);
            await interaction.reply(`🪙 **${char.name}** tokens: **${char.tokens}**`);
            break;
        }

        case "visibility-edit": {
            if (char.ownerId !== interaction.user.id) return interaction.reply("❌ Only the owner can change settings.");
            const visibility = interaction.options.getString("visibility");
            if (visibility) char.visibility = visibility;
            storage.save(db);
            await interaction.reply({ content: `⚙️ Settings updated for **${char.name}**.`, ephemeral: true });
            break;
        }

        case "visibility-grant": {
            if (char.ownerId !== interaction.user.id) return interaction.reply("❌ Only the owner can share access.");
            const user = interaction.options.getUser("user");
            const role = interaction.options.getString("role");
            if (role === "editor") char.permissions.editors.push(user.id);
            else char.permissions.visitors.push(user.id);
            storage.save(db);
            await interaction.reply(`🤝 Access granted to **${user.username}** as **${role}**.`);
            break;
        }

        // --- SETTINGS OVERRIDE : Exceptions aux règles ---
        case "settings-override": {
            const check = validateOwnership();
            if (!check.valid) return interaction.reply(check.msg);

            if (!char.overrides) char.overrides = {};
            
            const nSys = interaction.options.getString("systeme");
            const nDice = interaction.options.getInteger("faces");

            if (nSys) char.overrides.system = (nSys === "inherit") ? undefined : nSys;
            if (nDice) char.overrides.dice = nDice;

            storage.save(db);
            await interaction.reply({ content: `⚙️ Rules updated for **${char.name}**.`, ephemeral: true });
            break;
        }

        // --- BIO (MODAL) ---
        case "edit-bio": {
            if (!canEditCharacter(char)) return interaction.reply("❌ Access denied.");

            const modal = new ModalBuilder().setCustomId(`char_bio_${char.id}`).setTitle(`Bio: ${char.name}`);
            const pub = new TextInputBuilder().setCustomId('public').setLabel("Public Bio").setStyle(TextInputStyle.Paragraph).setValue(char.bioPublic);
            const priv = new TextInputBuilder().setCustomId('private').setLabel("Private Notes").setStyle(TextInputStyle.Paragraph).setValue(char.bioPrivate);

            modal.addComponents(new ActionRowBuilder().addComponents(pub), new ActionRowBuilder().addComponents(priv));
            await interaction.showModal(modal);
            break;
        }

        // --- SWITCH ---
        case "switch":
            const targetId = interaction.options.getString("id");
            if (!campaign.characters[targetId] || campaign.characters[targetId].ownerId !== interaction.user.id) {
                return interaction.reply("❌ Invalid character selection.");
            }
            campaign.userActiveChar[interaction.user.id] = targetId;
            storage.save(db);
            await interaction.reply(`🔄 **${campaign.characters[targetId].name}** is now your active character.`);
            break;

        // --- DELETE ---
        case "delete":
            if (char.ownerId !== interaction.user.id) return interaction.reply("❌ Ownership required.");
            if (interaction.options.getString("confirmation") !== char.name) return interaction.reply("❌ Confirmation failed.");

            delete campaign.characters[char.id];
            storage.save(db);
            await interaction.reply(`🗑️ **${char.name}** deleted.`);
            break;
    }
};
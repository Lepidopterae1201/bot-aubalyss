const storage = require("../../storage");

/**
 * MODULE CAMPAIGN
 * Gère les différents univers de jeu (sessions) et leurs règles globales.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();

    // --- INITIALISATION ---
    if (!db.guilds[serverID].campaignManager) {
        db.guilds[serverID].campaignManager = { active: null, sessions: {} };
    }
    const manager = db.guilds[serverID].campaignManager;

    // --- LOGIQUE DE SÉLECTION ---
    // Nom fourni en option ou, par défaut, la campagne active
    const targetName = interaction.options.getString("name") || manager.active;
    const campaign = manager.sessions[targetName];

    // --- HELPER PERMISSIONS ---
    const canEdit = (camp) => {
        if (!camp) return false;
        return camp.ownerId === interaction.user.id || 
               camp.permissions.editors.includes(interaction.user.id) ||
               interaction.member.permissions.has("Administrator");
    };

    switch (sub) {
        // --- CREATE : Initialise une nouvelle aventure ---
        case "create":
            if (manager.sessions[interaction.options.getString("name")]) return interaction.reply("❌ Already exists.");

            manager.sessions[interaction.options.getString("name")] = {
                name: interaction.options.getString("name"),
                ownerId: interaction.user.id,
                visibility: "public", // 'public' or 'private'
                rules: { system: interaction.options.getString("system"), dice: 20 },
                characters: {},
                userActiveChar: {},
                permissions: { editors: [], visitors: [] }
            };
            if (!manager.active) manager.active = interaction.options.getString("name");
            
            storage.save(db);
            await interaction.reply(`🗺️ Campaign **${interaction.options.getString("name")}** created.`);
            break;

        // --- SWITCH : Change d'univers actif ---
        case "switch": {
            const target = interaction.options.getString("name");
            if (!manager.sessions[target]) return interaction.reply("❌ Campaign not found.");
            
            manager.active = target;
            storage.save(db);
            await interaction.reply(`🔄 Context switched to campaign: **${target}**`);
            break;
        }

        // --- LIST : Affiche toutes les campagnes enregistrées ---
        case "list": {
            const sessions = Object.keys(manager.sessions);
            if (sessions.length === 0) return interaction.reply("📭 No campaigns found on this server.");

            const list = sessions.map(s => (s === manager.active ? `✅ **${s}** (Active)` : `⚪ ${s}`)).join("\n");
            await interaction.reply(`📋 **Campaigns List:**\n${list}`);
            break;
        }

        // --- SETTINGS : Modifie les règles de la campagne active ---
        case "settings":
            if (!campaign) return interaction.reply("❌ Campaign not found.");
            if (!canEdit(campaign)) return interaction.reply("❌ You don't have permission to edit this campaign.");

            // Mise à jour des règles ou de la visibilité
            const newVis = interaction.options.getString("visibility");
            if (newVis) campaign.visibility = newVis;
            
            // ... (autres règles : system, dice, etc)
            
            storage.save(db);
            await interaction.reply(`⚙️ Settings updated for **${targetName}**.`);
            break;

        case "grant": // Donner accès à la campagne (editor/visitor)
            if (!campaign || !canEdit(campaign)) return interaction.reply("❌ Forbidden.");
            const user = interaction.options.getUser("user");
            const role = interaction.options.getString("role");

            if (role === "editor") campaign.permissions.editors.push(user.id);
            else campaign.permissions.visitors.push(user.id);

            storage.save(db);
            await interaction.reply(`✅ ${user.username} is now ${role} for ${targetName}.`);
            break;

        // --- JOURNAL D'AVENTURE ---
    case "journal-add": {
        if (!canEdit(campaign)) return interaction.reply("❌ Seul le MJ peut écrire dans le journal.");
        
        const entree = interaction.options.getString("entree");
        if (!campaign.journal) campaign.journal = [];

        const date = new Date().toLocaleDateString("fr-FR", { day: 'numeric', month: 'long', year: 'numeric' });
        campaign.journal.push({
            date,
            text: entree,
            author: interaction.user.username
        });

        storage.save(db);
        await interaction.reply(`🖋️ Nouvelle page ajoutée au journal de **${campaign.name}** !`);
        break;
    }

    case "journal-list": {
        if (!campaign.journal || campaign.journal.length === 0) {
            return interaction.reply("📭 Le journal est encore vierge pour le moment.");
        }

        const embed = new EmbedBuilder()
            .setTitle(`📖 Chroniques de : ${campaign.name}`)
            .setColor(0xF1C40F);

        // On affiche les 5 dernières entrées
        campaign.journal.slice(-5).reverse().forEach(entry => {
            embed.addFields({ name: `🗓️ ${entry.date}`, value: `${entry.text}\n*(Par ${entry.author})*` });
        });

        await interaction.reply({ embeds: [embed] });
        break;
    }

    // --- GESTION DE L'EXPÉRIENCE ---
    case "xp-grant": {
        if (!canEdit(campaign)) return interaction.reply("❌ Seul le MJ peut distribuer de l'XP.");
        
        const montant = interaction.options.getInteger("montant");
        const cible = interaction.options.getUser("joueur");
        let logs = [];

        if (cible) {
            // Un seul joueur
            const charId = campaign.userActiveChar?.[cible.id];
            const character = campaign.characters[charId];
            if (!character) return interaction.reply("❌ Ce joueur n'a pas de personnage actif.");
            
            character.xp = (character.xp || 0) + montant;
            logs.push(`**${character.name}** (+${montant} XP)`);
        } else {
            // Tout le groupe
            Object.values(campaign.characters).forEach(c => {
                c.xp = (c.xp || 0) + montant;
                logs.push(`**${c.name}** (+${montant} XP)`);
            });
        }

        storage.save(db);
        await interaction.reply(`✨ **Progression !**\n${logs.join("\n")}`);
        break;
    }
        
        // --- DELETE : Supprime une campagne et ses fiches ---
        case "delete": {
            const targetDelete = interaction.options.getString("name");
            const confirm = interaction.options.getString("confirm");

            if (!manager.sessions[targetDelete]) return interaction.reply("❌ Campaign not found.");
            if (confirm !== "DELETE") return interaction.reply("⚠️ Please type `DELETE` in the confirmation field to proceed.");

            delete manager.sessions[targetDelete];
            if (manager.active === targetDelete) manager.active = Object.keys(manager.sessions)[0] || null;

            storage.save(db);
            await interaction.reply(`🗑️ Campaign **${targetDelete}** and all its characters have been wiped.`);
            break;
        }
    }
};
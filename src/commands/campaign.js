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
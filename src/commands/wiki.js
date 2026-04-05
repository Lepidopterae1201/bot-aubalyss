const { PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const storage = require("../../storage");
const { canModify, generateID, downloadImage } = require("../utils/helpers");
const path = require("path");

module.exports = async (interaction, serverID, client) => {
    const db = storage.load();
    const subcommand = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);
    
    // À MODIFIER par ton URL de serveur pour que les images s'affichent
    const SERVER_URL = "https://aubalyss.fr:3000";

    // Initialisation structure
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].wiki) db.guilds[serverID].wiki = {};
    if (!db.guilds[serverID].wikiSettings) {
        db.guilds[serverID].wikiSettings = { admins: { users: [], roles: [] }, channel: null };
    }

    const serverWiki = db.guilds[serverID].wiki;
    const settings = db.guilds[serverID].wikiSettings;

    // --- LOGIQUE ADMIN (/wiki admin)
    if (group === "admin") {
        const isOwner = interaction.guild.ownerId === interaction.user.id;
        const hasManageRoles = interaction.member.permissions.has(PermissionFlagsBits.ManageRoles);

        if (!isOwner && !hasManageRoles) {
            return interaction.reply({ content: "🚫 Accès refusé. Tu dois être le propriétaire ou pouvoir 'Gérer les rôles'.", ephemeral: true });
        }

        const targetUser = interaction.options.getUser('utilisateur');
        
        if (subcommand === "add") {
            if (!settings.admins.users.includes(targetUser.id)) settings.admins.users.push(targetUser.id);
            await interaction.reply({ content: `✅ Privilèges wiki ajoutés pour **${targetUser.username}**.` });
        } else if (subcommand === "remove") {
            settings.admins.users = settings.admins.users.filter(id => id !== targetUser.id);
            await interaction.reply({ content: `✅ Privilèges wiki retirés pour **${targetUser.username}**.` });
        }

        storage.save(db);
        return;
    }

    // --- SETCHANNEL (/wiki setchannel) ---
    if (subcommand === "setchannel") {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
            return interaction.reply({ content: "🚫 Tu dois pouvoir 'Gérer les salons' pour configurer les annonces.", ephemeral: true });
        }

        const targetChannel = interaction.options.getChannel('salon');
        settings.channel = targetChannel.id;
        storage.save(db);

        return interaction.reply(`📢 Le Codex annoncera désormais les nouveautés dans ${targetChannel} !`);
    }

    // --- LIST (/wiki list) ---
    if (subcommand === "list") {
        const entries = Object.values(serverWiki);
        if (entries.length === 0) return interaction.reply({ content: "Le Codex est vide pour le moment. 🦦", ephemeral: true });

        const list = entries.map(e => `• [\`${e.id}\`] **${e.fields.name || e.fields.nom || e.fields.title}**`).join("\n");
        
        // On utilise un Embed pour une liste plus jolie
        const embed = new EmbedBuilder()
            .setTitle("📜 CODEX")
            .setDescription(list)
            .setColor(0x00AE86);

        return interaction.reply({ embeds: [embed] });
    }

    // --- REMOVE (/wiki remove) ---
    if (subcommand === "remove") {
        const targetID = interaction.options.getString('id').toLowerCase();
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", ephemeral: true });
        
        // Note: Assure-toi que ton helper 'canModify' accepte l'objet interaction
        if (!(await canModify(interaction, entry, settings))) {
            return interaction.reply({ content: "🚫 Tu n'as pas la permission de supprimer cette entrée.", ephemeral: true });
        }

        const title = entry.fields.name || entry.fields.nom || entry.fields.title || targetID;
        delete serverWiki[targetID];
        storage.save(db);

        await interaction.reply(`🗑️ **${title}** a été retiré du Codex.`);

        // Annonce
        if (settings.channel) {
            const chan = await client.channels.fetch(settings.channel).catch(() => null);
            chan?.send(`🗑️ **Retrait !**\n**${interaction.user.username}** a supprimé l'entrée : **${title}**.`);
        }
        return;
    }

    // --- ADD (/wiki add) ---
    if (subcommand === "add") {
        const title = interaction.options.getString('titre');
        const rawContent = interaction.options.getString('champs') || "";
        const attachment = interaction.options.getAttachment('image');
        const entryID = generateID();

        const entryData = { 
            id: entryID, 
            authorId: interaction.user.id, 
            authorName: interaction.user.username, 
            fields: { name: title }, 
            image: null 
        };

        // REGEX UNIVERSELLE : Gère les clés avec ou sans guillemets + guillemets mobiles
        const regex = /(?:["“])?(\w+)(?:["”])?\s*:\s*["“]([^"”]+)["”]/g;
        
        let match;
        let fieldsFound = 0;
        while ((match = regex.exec(rawContent)) !== null) {
            const key = match[1].toLowerCase().trim();
            const value = match[2].trim();
            
            // On n'écrase pas le titre principal défini dans l'option 'titre'
            if (key !== "name" && key !== "nom" && key !== "titre") {
                entryData.fields[key] = value;
                fieldsFound++;
            }
        }

        if (attachment) {
            const ext = path.extname(attachment.name).toLowerCase();
            const imgName = `${Date.now()}_${entryID}${ext}`;
            await downloadImage(attachment.url, imgName);
            entryData.image = imgName;
        }

        serverWiki[entryID] = entryData;
        storage.save(db);

        await interaction.reply(`✅ **${title}** créé (\`${entryID}\`) avec **${fieldsFound}** champ(s).`);

        if (settings.channel) {
            const chan = await client.channels.fetch(settings.channel).catch(() => null);
            chan?.send(`✨ **Nouveau dans le Codex !** **${interaction.user.username}** a ajouté : **${title}**.`);
        }
        return;
    }

    // --- EDIT (/wiki edit) ---
    if (subcommand === "edit") {
        const targetID = interaction.options.getString('id').toLowerCase();
        const rawContent = interaction.options.getString('champs');
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", ephemeral: true });
        if (!(await canModify(interaction, entry, settings))) {
            return interaction.reply({ content: "🚫 Permission refusée.", ephemeral: true });
        }

        const regex = /(?:["“])?(\w+)(?:["”])?\s*:\s*["“]([^"”]+)["”]/g;
        let match;
        let fieldsUpdated = 0;
        while ((match = regex.exec(rawContent)) !== null) {
            const key = match[1].toLowerCase().trim();
            const value = match[2].trim();
            entry.fields[key] = value;
            fieldsUpdated++;
        }

        storage.save(db);
        await interaction.reply(`📝 Fiche mise à jour (**${fieldsUpdated}** champs modifiés).`);
        return;
    }

    // --- SEARCH (/wiki search) ---
    if (subcommand === "search") {
        const targetID = interaction.options.getString('id'); 
        const entry = serverWiki[targetID];

        if (!entry) {
            return interaction.reply({ content: "❌ Fiche introuvable. Utilisez la liste suggérée !", ephemeral: true });
        }

        const title = entry.fields.name || entry.fields.nom || entry.id;
        
        // On définit l'URL de base (Assure-toi qu'elle est définie en haut du fichier ou ici)
        const SERVER_URL = "https://aubalyss.fr"; // Ne pas mettre le port 3000 si ton tunnel Cloudflare pointe déjà dessus

        const embed = new EmbedBuilder()
            .setTitle(`📜 ${title}`)
            .setColor(0x00AE86)
            .setFooter({ text: `ID: ${entry.id}` });

        // Construction de la description
        let desc = "";
        for (const [key, value] of Object.entries(entry.fields)) {
            if (["name", "nom", "title", "titre"].includes(key)) continue;
            desc += `**${key.charAt(0).toUpperCase() + key.slice(1)}** : ${value}\n`;
        }
        
        embed.setDescription(desc || "Aucune information supplémentaire.");

        // AJOUT DE L'IMAGE
        if (entry.image) {
            // L'URL doit être accessible publiquement par les serveurs de Discord
            const imageUrl = `${SERVER_URL}/uploads/${entry.image}`;
            embed.setImage(imageUrl);
        }

        return interaction.reply({ embeds: [embed] });
    }
};
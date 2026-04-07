const { PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const storage = require("../../storage");
const { canModify, generateID, downloadImage } = require("../utils/helpers");
const path = require("path");
const fs = require("fs");

module.exports = async (interaction, serverID, client) => {
    const db = storage.load();
    const subcommand = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);
    
    // URL de ton serveur (Hetzner + Cloudflare Tunnel)
    const SERVER_URL = "https://aubalyss.fr"; 

    // Initialisation structure
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].wiki) db.guilds[serverID].wiki = {};
    if (!db.guilds[serverID].wikiSettings) {
        db.guilds[serverID].wikiSettings = { admins: { users: [], roles: [] }, channel: null };
    }

    const serverWiki = db.guilds[serverID].wiki;
    const settings = db.guilds[serverID].wikiSettings;
    const uploadsPath = path.join(__dirname, "../../uploads");

    // --- LOGIQUE ADMIN (/wiki admin) ---
    if (group === "admin") {
        const isOwner = interaction.guild.ownerId === interaction.user.id;
        if (!isOwner && !interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return interaction.reply({ content: "🚫 Accès refusé.", ephemeral: true });
        }

        const targetUser = interaction.options.getUser('utilisateur');
        if (subcommand === "add") {
            if (!settings.admins.users.includes(targetUser.id)) settings.admins.users.push(targetUser.id);
            await interaction.reply({ content: `✅ Privilèges ajoutés pour **${targetUser.username}**.` });
        } else if (subcommand === "remove") {
            settings.admins.users = settings.admins.users.filter(id => id !== targetUser.id);
            await interaction.reply({ content: `✅ Privilèges retirés pour **${targetUser.username}**.` });
        }
        storage.save(db);
        return;
    }

    // --- SETCHANNEL (/wiki setchannel) ---
    if (subcommand === "setchannel") {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
            return interaction.reply({ content: "🚫 Permission insuffisante.", ephemeral: true });
        }
        settings.channel = interaction.options.getChannel('salon').id;
        storage.save(db);
        return interaction.reply(`📢 Le Codex est configuré sur <#${settings.channel}>.`);
    }

    // --- LIST (/wiki list) ---
    if (subcommand === "list") {
        const entries = Object.values(serverWiki);
        if (entries.length === 0) return interaction.reply({ content: "Le Codex est vide. 🦦", ephemeral: true });
        const list = entries.map(e => `• [\`${e.id}\`] **${e.fields.name || e.id}**`).join("\n");
        const embed = new EmbedBuilder().setTitle("📜 INDEX DU CODEX").setDescription(list).setColor(0x00AE86);
        return interaction.reply({ embeds: [embed] });
    }

    // --- ADD (/wiki add) ---
    if (subcommand === "add") {
        const title = interaction.options.getString('titre');
        const rawContent = interaction.options.getString('champs') || "";
        const entryID = generateID();

        const entryData = { 
            id: entryID, 
            authorId: interaction.user.id, 
            fields: { name: title }, 
            files: [] // On utilise un tableau pour gérer plusieurs fichiers
        };

        // Parsing des champs (Regex)
        const regex = /(?:["“])?(\w+)(?:["”])?\s*:\s*["“]([^"”]+)["”]/g;
        let match;
        while ((match = regex.exec(rawContent)) !== null) {
            const key = match[1].toLowerCase().trim();
            if (!["name", "nom", "titre"].includes(key)) entryData.fields[key] = match[2].trim();
        }

        serverWiki[entryID] = entryData;
        storage.save(db);

        await interaction.reply(`✅ Fiche **${title}** créée (\`${entryID}\`).`);
        if (settings.channel) {
            const chan = await client.channels.fetch(settings.channel).catch(() => null);
            chan?.send(`✨ **Nouveau dans le Codex !** **${interaction.user.username}** a ajouté : **${title}**.`);
        }
        return;
    }

    // --- UPLOAD (/wiki upload) ---
    if (subcommand === "upload") {
        const targetID = interaction.options.getString('id').toLowerCase();
        const attachment = interaction.options.getAttachment('fichier');
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", ephemeral: true });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", ephemeral: true });

        const ext = path.extname(attachment.name).toLowerCase();
        const diskName = `${Date.now()}_${generateID()}${ext}`;
        
        await downloadImage(attachment.url, diskName);

        if (!entry.files) entry.files = [];
        entry.files.push({
            name: attachment.name,
            path: diskName,
            type: attachment.contentType
        });

        storage.save(db);
        return interaction.reply({ content: `✅ Fichier **${attachment.name}** ajouté à la fiche !`, ephemeral: true });
    }

    // --- REMOVE-FILE (/wiki remove-file) ---
    if (subcommand === "remove-file") {
        const targetID = interaction.options.getString('id').toLowerCase();
        const fileDiskName = interaction.options.getString('nom_disque');
        const entry = serverWiki[targetID];

        if (!entry || !entry.files) return interaction.reply({ content: "❌ Fiche ou fichiers introuvables.", ephemeral: true });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", ephemeral: true });

        const fileIndex = entry.files.findIndex(f => f.path === fileDiskName);
        if (fileIndex === -1) return interaction.reply({ content: "❌ Fichier introuvable.", ephemeral: true });

        const fileToDelete = entry.files[fileIndex];
        const fullPath = path.join(uploadsPath, fileToDelete.path);

        // Suppression physique
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

        // Suppression DB
        entry.files.splice(fileIndex, 1);
        storage.save(db);

        return interaction.reply(`🗑️ Fichier **${fileToDelete.name}** supprimé.`);
    }

    // --- REMOVE (/wiki remove) ---
    if (subcommand === "remove") {
        const targetID = interaction.options.getString('id').toLowerCase();
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", ephemeral: true });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", ephemeral: true });

        // Nettoyage physique de TOUS les fichiers associés
        if (entry.files) {
            entry.files.forEach(f => {
                const p = path.join(uploadsPath, f.path);
                if (fs.existsSync(p)) fs.unlinkSync(p);
            });
        }
        // Compatibilité avec l'ancien format (image unique)
        if (entry.image) {
            const p = path.join(uploadsPath, entry.image);
            if (fs.existsSync(p)) fs.unlinkSync(p);
        }

        const title = entry.fields.name || targetID;
        delete serverWiki[targetID];
        storage.save(db);

        return interaction.reply(`🗑️ **${title}** a été supprimé ainsi que tous ses fichiers.`);
    }

    // --- SEARCH (/wiki search) ---
    if (subcommand === "search") {
        const targetID = interaction.options.getString('id'); 
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ Fiche introuvable.", ephemeral: true });

        const title = entry.fields.name || entry.id;
        const embed = new EmbedBuilder().setTitle(`📜 ${title}`).setColor(0x00AE86).setFooter({ text: `ID: ${entry.id}` });

        let desc = "";
        // Champs textes
        for (const [key, value] of Object.entries(entry.fields)) {
            if (["name", "nom", "title", "titre"].includes(key)) continue;
            desc += `**${key.charAt(0).toUpperCase() + key.slice(1)}** : ${value}\n`;
        }

        // Section Fichiers (Images, Audios, Artworks)
        if (entry.files && entry.files.length > 0) {
            desc += "\n### 📁 Archives & Médias\n";
            entry.files.forEach(f => {
                let emoji = "📄";
                if (f.type?.includes("image")) emoji = "🎨";
                if (f.type?.includes("audio")) emoji = "🎵";
                if (f.type?.includes("video")) emoji = "🎬";
                
                desc += `${emoji} [${f.name}](${SERVER_URL}/uploads/${f.path})\n`;
            });

            // On affiche la PREMIÈRE image du tableau en grand
            const firstImage = entry.files.find(f => f.type?.includes("image"));
            if (firstImage) embed.setImage(`${SERVER_URL}/uploads/${firstImage.path}`);
        } else if (entry.image) {
            // Compatibilité ancien format
            embed.setImage(`${SERVER_URL}/uploads/${entry.image}`);
        }
        
        embed.setDescription(desc || "Aucune information supplémentaire.");
        return interaction.reply({ embeds: [embed] });
    }
};
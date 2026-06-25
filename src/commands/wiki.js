const { PermissionFlagsBits, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const { canModify, generateID, downloadImage } = require("../utils/helpers");
const path = require("path");
const fs = require("fs");

/**
 * MODULE WIKI / CODEX
 * Gère le savoir partagé, les fiches de lore et les archives multimédias.
 */
module.exports = async (interaction, serverID, client) => {
    const db = storage.load();
    const subcommand = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);
    
    // URL de ton serveur (Hetzner + Cloudflare Tunnel)
    const SERVER_URL = "https://aubalyss.fr"; 

    // --- INITIALISATION STRUCTURELLE AMONT ---
    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].wiki) db.guilds[serverID].wiki = {};
    if (!db.guilds[serverID].wikiSettings) {
        db.guilds[serverID].wikiSettings = { admins: { users: [], roles: [] }, channel: null };
    }

    const serverWiki = db.guilds[serverID].wiki;
    const settings = db.guilds[serverID].wikiSettings;
    
    // Sécurisation du dossier de stockage multimédia
    const uploadsPath = path.join(__dirname, "../../uploads");
    if (!fs.existsSync(uploadsPath)) {
        fs.mkdirSync(uploadsPath, { recursive: true });
    }

    // --- LOGIQUE ADMIN (/wiki admin) ---
    if (group === "admin") {
        const isOwner = interaction.guild.ownerId === interaction.user.id;
        if (!isOwner && !interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return interaction.reply({ content: "🚫 Accès refusé.", flags: [MessageFlags.Ephemeral] });
        }

        const targetUser = interaction.options.getUser('user');
        if (!targetUser) {
            return interaction.reply({ content: "❌ Utilisateur introuvable.", flags: [MessageFlags.Ephemeral] });
        }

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
            return interaction.reply({ content: "🚫 Permission insuffisante.", flags: [MessageFlags.Ephemeral] });
        }
        
        const targetChan = interaction.options.getChannel('channel');
        settings.channel = targetChan.id;
        storage.save(db);
        return interaction.reply(`📢 Le Codex est configuré sur <#${settings.channel}>.`);
    }

    // --- LIST (/wiki list) ---
    if (subcommand === "list") {
        const entries = Object.values(serverWiki || {});
        if (entries.length === 0) return interaction.reply({ content: "Le Codex est vide. 🦦", flags: [MessageFlags.Ephemeral] });
        
        const list = entries.map(e => `• [\`${e.id}\`] **${e.fields?.name || e.id}**`).join("\n");
        
        const embed = new EmbedBuilder()
            .setTitle("📜 INDEX DU CODEX")
            .setDescription(list.length > 4000 ? list.substring(0, 3950) + "\n*... Index trop long pour être affiché en entier.*" : list)
            .setColor(0x00AE86);
            
        return interaction.reply({ embeds: [embed] });
    }

    // --- ADD (/wiki add) ---
    if (subcommand === "add") {
        const title = interaction.options.getString('title');
        const rawContent = interaction.options.getString('fields') || "";
        const entryID = generateID(); // Génère l'ID unique (Respecter la casse !)

        const entryData = { 
            id: entryID, 
            authorId: interaction.user.id, 
            fields: { name: title }, 
            files: [] 
        };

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
            if (chan && typeof chan.send === "function") {
                await chan.send(`✨ **Nouveau dans le Codex !** **${interaction.user.username}** a ajouté : **${title}** (\`${entryID}\`).`).catch(() => null);
            }
        }
        return;
    }

    // --- UPLOAD (/wiki upload) ---
    if (subcommand === "upload") {
        // Sécurité : Pas de .toLowerCase() sur l'ID de la fiche !
        const targetID = interaction.options.getString('id');
        const attachment = interaction.options.getAttachment('file');
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", flags: [MessageFlags.Ephemeral] });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", flags: [MessageFlags.Ephemeral] });

        const ext = path.extname(attachment.name).toLowerCase();
        const diskName = `${Date.now()}_${generateID()}${ext}`;
        
        try {
            await downloadImage(attachment.url, diskName);
        } catch (fileErr) {
            console.error("Erreur téléchargement wiki upload :", fileErr);
            return interaction.reply({ content: "❌ Impossible de sauvegarder le fichier sur le serveur.", flags: [MessageFlags.Ephemeral] });
        }

        if (!entry.files) entry.files = [];
        entry.files.push({
            name: attachment.name,
            path: diskName,
            type: attachment.contentType
        });

        storage.save(db);
        return interaction.reply({ content: `✅ Fichier **${attachment.name}** ajouté à la fiche !`, flags: [MessageFlags.Ephemeral] });
    }

    // --- REMOVE-FILE (/wiki remove-file) ---
    if (subcommand === "remove-file") {
        const targetID = interaction.options.getString('id');
        const fileDiskName = interaction.options.getString('disk_name');
        const entry = serverWiki[targetID];

        if (!entry || !entry.files) return interaction.reply({ content: "❌ Fiche ou fichiers introuvables.", flags: [MessageFlags.Ephemeral] });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", flags: [MessageFlags.Ephemeral] });

        const fileIndex = entry.files.findIndex(f => f.path === fileDiskName);
        if (fileIndex === -1) return interaction.reply({ content: "❌ Fichier introuvable.", flags: [MessageFlags.Ephemeral] });

        const fileToDelete = entry.files[fileIndex];
        const fullPath = path.join(uploadsPath, fileToDelete.path);

        try {
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        } catch (fsErr) {
            console.error("Erreur suppression fs wiki file :", fsErr);
        }

        entry.files.splice(fileIndex, 1);
        storage.save(db);

        return interaction.reply(`🗑️ Fichier **${fileToDelete.name}** supprimé.`);
    }

    // --- REMOVE (/wiki remove) ---
    if (subcommand === "remove") {
        const targetID = interaction.options.getString('id');
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ ID inconnu.", flags: [MessageFlags.Ephemeral] });
        if (!(await canModify(interaction, entry, settings))) return interaction.reply({ content: "🚫 Non autorisé.", flags: [MessageFlags.Ephemeral] });

        if (entry.files) {
            entry.files.forEach(f => {
                const p = path.join(uploadsPath, f.path);
                try {
                    if (fs.existsSync(p)) fs.unlinkSync(p);
                } catch (fsErr) {
                    console.error("Erreur lors du nettoyage complet d'une entrée wiki :", fsErr);
                }
            });
        }
        
        const title = entry.fields?.name || targetID;
        delete serverWiki[targetID];
        storage.save(db);

        return interaction.reply(`🗑️ **${title}** a été supprimé ainsi que tous ses fichiers.`);
    }

    // --- SEARCH (/wiki search) ---
    if (subcommand === "search") {
        const targetID = interaction.options.getString('id'); 
        const entry = serverWiki[targetID];

        if (!entry) return interaction.reply({ content: "❌ Fiche introuvable.", flags: [MessageFlags.Ephemeral] });

        const title = entry.fields?.name || entry.id;
        const embed = new EmbedBuilder().setTitle(`📜 ${title}`).setColor(0x00AE86).setFooter({ text: `ID: ${entry.id}` });

        let desc = "";
        if (entry.fields) {
            for (const [key, value] of Object.entries(entry.fields)) {
                if (["name", "nom", "title", "titre"].includes(key)) continue;
                desc += `**${key.charAt(0).toUpperCase() + key.slice(1)}** : ${value}\n`;
            }
        }

        if (entry.files && entry.files.length > 0) {
            desc += "\n### 📁 Archives & Médias\n";
            entry.files.forEach(f => {
                let emoji = "📄";
                if (f.type?.includes("image")) emoji = "🎨";
                if (f.type?.includes("audio")) emoji = "🎵";
                if (f.type?.includes("video")) emoji = "🎬";
                
                desc += `${emoji} [${f.name}](${SERVER_URL}/uploads/${f.path})\n`;
            });

            const firstImage = entry.files.find(f => f.type?.includes("image"));
            if (firstImage) embed.setImage(`${SERVER_URL}/uploads/${firstImage.path}`);
        }
        
        embed.setDescription(desc || "Aucune information supplémentaire.");
        return interaction.reply({ embeds: [embed] });
    }
};
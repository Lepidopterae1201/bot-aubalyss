const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");

/**
 * MODULE QUOTE (Livre d'Or)
 * Gère les citations cultes du serveur.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    
    // Récupération de la visibilité (Défaut : éphémère)
    const isPublic = interaction.options.getBoolean('public') || false;
    const responseFlags = isPublic ? [] : [MessageFlags.Ephemeral];

    // Initialisation structurelle
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].quotes) db.guilds[serverID].quotes = {};
    if (!db.guilds[serverID].quoteSettings) db.guilds[serverID].quoteSettings = { emoji: "⭐" };

    const guildData = db.guilds[serverID];

    switch (sub) {
        case "channel": {
            // "salon" -> "channel" | "actif" -> "active"
            const channel = interaction.options.getChannel("channel");
            const active = interaction.options.getBoolean("active");
            
            guildData.quoteSettings.announceChannel = channel.id;
            guildData.quoteSettings.shouldAnnounce = active;
            
            storage.save(db);
            await interaction.reply({ 
                content: `✅ Configuration mise à jour !\nSalon : <#${channel.id}>\nAnnonces actives : **${active ? 'Oui' : 'Non'}**`,
                flags: [MessageFlags.Ephemeral]
            });
            break;
        }

        case "add": {
            // "texte" -> "text"
            const target = interaction.options.getUser("user");
            const text = interaction.options.getString("text");
            const date = interaction.options.getString("date") || new Date().toLocaleDateString("fr-FR");
            const id = Math.random().toString(36).substring(2, 9);

            const newQuote = { 
                id, 
                userId: target.id, 
                userName: target.username, 
                text, 
                date, 
                addedBy: interaction.user.username 
            };

            guildData.quotes[id] = newQuote;
            storage.save(db);

            // Confirmation éphémère pour l'auteur
            await interaction.reply({
                content: `✅ La citation a été gravée dans les archives ! (ID: \`${id}\`)`,
                flags: [MessageFlags.Ephemeral]
            });

            // Annonce publique si configurée
            const settings = guildData.quoteSettings;
            if (settings.shouldAnnounce && settings.announceChannel) {
                const channel = interaction.guild.channels.cache.get(settings.announceChannel);
                if (channel) {
                    try {
                        await channel.send({
                            content: `✨ **Une nouvelle pépite a été ajoutée par ${interaction.user.username} !**`,
                            embeds: [formatQuote(newQuote)]
                        });
                    } catch (err) {
                        console.error("Erreur annonce Quote:", err);
                    }
                }
            }
            break;
        }

        case "random": {
            const keys = Object.keys(guildData.quotes);
            if (keys.length === 0) return interaction.reply({ content: "Le livre d'or est vide. 📖", flags: [MessageFlags.Ephemeral] });
            
            const randomId = keys[Math.floor(Math.random() * keys.length)];
            await interaction.reply({ embeds: [formatQuote(guildData.quotes[randomId])], flags: responseFlags });
            break;
        }

        case "delete": {
            const delId = interaction.options.getString("id");
            if (!guildData.quotes[delId]) return interaction.reply({ content: "ID introuvable. 🔍", flags: [MessageFlags.Ephemeral] });
            
            delete guildData.quotes[delId];
            storage.save(db);
            await interaction.reply({ content: `🗑️ Citation \`${delId}\` supprimée.`, flags: [MessageFlags.Ephemeral] });
            break;
        }

        case "edit": {
            const editId = interaction.options.getString("id");
            const quoteToEdit = guildData.quotes[editId];

            if (!quoteToEdit) {
                return interaction.reply({ content: "❌ ID introuvable.", flags: [MessageFlags.Ephemeral] });
            }

            const modal = new ModalBuilder()
                .setCustomId(`quote_edit_${editId}`)
                .setTitle('Modifier une citation');

            const textInput = new TextInputBuilder()
                .setCustomId('quote_new_text')
                .setLabel("Texte de la pépite")
                .setStyle(TextInputStyle.Paragraph)
                .setValue(quoteToEdit.text)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(textInput));
            await interaction.showModal(modal);
            break;
        }

        case "list": {
            const entries = Object.values(guildData.quotes);
            if (entries.length === 0) return interaction.reply({ content: "📭 Le livre d'or est vide.", flags: [MessageFlags.Ephemeral] });

            const listMsg = entries.map(q => `\`${q.id}\` **${q.userName}**: ${q.text.substring(0, 30)}...`).join("\n");
            await interaction.reply({ content: "**📖 Livre d'Or :**\n" + listMsg, flags: responseFlags });
            break;
        }

        case "getbyid": {
            const gId = interaction.options.getString("id");
            if (!guildData.quotes[gId]) return interaction.reply({ content: "ID introuvable.", flags: [MessageFlags.Ephemeral] });
            await interaction.reply({ embeds: [formatQuote(guildData.quotes[gId])], flags: responseFlags });
            break;
        }

        case "getbyuser": {
            const uId = interaction.options.getUser("user").id;
            const uQuotes = Object.values(guildData.quotes).filter(q => q.userId === uId);
            
            if (uQuotes.length === 0) return interaction.reply({ content: "Aucune citation pour cet utilisateur.", flags: [MessageFlags.Ephemeral] });
            
            const uList = uQuotes.map(q => `\`${q.id}\` : ${q.text}`).join("\n");
            await interaction.reply({ content: `**Citations de ${uQuotes[0].userName} :**\n${uList}`, flags: responseFlags });
            break;
        }

        case "reaction": {
            // "emote" -> "emoji"
            const newEmoji = interaction.options.getString("emoji");
            guildData.quoteSettings.emoji = newEmoji;
            storage.save(db);
            await interaction.reply({ content: `✅ L'emoji de sauvegarde est maintenant : ${newEmoji}`, flags: [MessageFlags.Ephemeral] });
            break;
        }
    }
};

/**
 * Helper : Formate l'embed d'une citation
 */
function formatQuote(q) {
    return new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle(`ID: ${q.id}`)
        .setDescription(`>>> "${q.text}"`)
        .setFields(
            { name: "Auteur", value: `<@${q.userId}>`, inline: true },
            { name: "Date", value: q.date, inline: true }
        )
        .setFooter({ text: `Ajouté par ${q.addedBy}` });
}
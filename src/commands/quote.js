const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require("discord.js");
const storage = require("../../storage");

module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    
    // Initialisation si inexistant
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].quotes) db.guilds[serverID].quotes = {};
    if (!db.guilds[serverID].quoteSettings) db.guilds[serverID].quoteSettings = { emoji: "⭐" };

    const guildData = db.guilds[serverID];

    switch (sub) {
        case "channel":
            const channel = interaction.options.getChannel("salon");
            const active = interaction.options.getBoolean("actif");
            
            guildData.quoteSettings.announceChannel = channel.id;
            guildData.quoteSettings.shouldAnnounce = active;
            
            storage.save(db);
            await interaction.reply(`✅ Configuration mise à jour !\nSalon : <#${channel.id}>\nAnnonces actives : **${active ? 'Oui' : 'Non'}**`);
            break;

        case "add":
            const target = interaction.options.getUser("user");
            const text = interaction.options.getString("texte");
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

            // Enregistrement dans la DB
            guildData.quotes[id] = newQuote;
            storage.save(db);

            // 1. Réponse ÉPHÉMÈRE pour l'utilisateur qui a tapé la commande
            await interaction.reply({
                content: `✅ La citation a été gravée dans les archives ! (ID: \`${id}\`)`,
                ephemeral: true
            });

            // 2. ANNONCE PUBLIQUE (Non éphémère)
            const settings = guildData.quoteSettings;
            if (settings.shouldAnnounce && settings.announceChannel) {
                // On cherche le salon dans le cache du serveur
                const channel = interaction.guild.channels.cache.get(settings.announceChannel);

                if (channel) {
                    try {
                        await channel.send({
                            content: `✨ **Une nouvelle pépite a été ajoutée par ${interaction.user.username} !**`,
                            embeds: [formatQuote(newQuote)]
                        });
                    } catch (err) {
                        console.error("Impossible d'envoyer l'annonce du Livre d'Or :", err);
                    }
                }
            }
            break;

        case "random":
            const keys = Object.keys(guildData.quotes);
            if (keys.length === 0) return interaction.reply("Le livre d'or est vide. 📖");
            const randomId = keys[Math.floor(Math.random() * keys.length)];
            await interaction.reply({ embeds: [formatQuote(guildData.quotes[randomId])] });
            break;

        case "delete":
            const delId = interaction.options.getString("id");
            if (!guildData.quotes[delId]) return interaction.reply("ID introuvable. 🔍");
            delete guildData.quotes[delId];
            storage.save(db);
            await interaction.reply(`🗑️ Citation \`${delId}\` supprimée.`);
            break;

        case "edit":
            const editId = interaction.options.getString("id");
            const quoteToEdit = guildData.quotes[editId];

            if (!quoteToEdit) {
                return interaction.reply({ content: "❌ ID introuvable.", ephemeral: true });
            }

            // Création du Modal
            const modal = new ModalBuilder()
                .setCustomId(`quote_edit_${editId}`) // On stocke l'ID dans l'ID du modal
                .setTitle('Modifier une citation');

            // Champ de texte
            const textInput = new TextInputBuilder()
                .setCustomId('quote_new_text')
                .setLabel("Texte de la pépite")
                .setStyle(TextInputStyle.Paragraph)
                .setValue(quoteToEdit.text) // <--- C'est ici qu'on pré-remplit
                .setRequired(true);

            const firstActionRow = new ActionRowBuilder().addComponents(textInput);
            modal.addComponents(firstActionRow);

            // On affiche le formulaire
            await interaction.showModal(modal);
            break;

        case "list":
            const list = Object.values(guildData.quotes).map(q => `\`${q.id}\` **${q.userName}**: ${q.text.substring(0, 30)}...`).join("\n");
            await interaction.reply({ content: "**Livre d'Or :**\n" + (list || "Vide") });
            break;

        case "getbyid":
            const gId = interaction.options.getString("id");
            if (!guildData.quotes[gId]) return interaction.reply("ID introuvable.");
            await interaction.reply({ embeds: [formatQuote(guildData.quotes[gId])] });
            break;

        case "getbyuser":
            const uId = interaction.options.getUser("user").id;
            const uQuotes = Object.values(guildData.quotes).filter(q => q.userId === uId);
            if (uQuotes.length === 0) return interaction.reply("Aucune citation pour cet utilisateur.");
            const uList = uQuotes.map(q => `\`${q.id}\` : ${q.text}`).join("\n");
            await interaction.reply({ content: `**Citations de ${uQuotes[0].userName} :**\n${uList}` });
            break;

        case "reaction":
            const newEmoji = interaction.options.getString("emote");
            guildData.quoteSettings.emoji = newEmoji;
            storage.save(db);
            await interaction.reply(`✅ L'emoji de sauvegarde est maintenant : ${newEmoji}`);
            break;
    }
};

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
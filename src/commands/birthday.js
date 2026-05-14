const storage = require("../../storage");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder } = require("discord.js");

module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();

    // Initialisation
    if (!db.guilds[serverID].birthdays) db.guilds[serverID].birthdays = { settings: {}, users: {} };
    const bdayData = db.guilds[serverID].birthdays;

    switch (sub) {
        case "set": {
            const jour = interaction.options.getInteger('jour').toString().padStart(2, '0');
            const mois = interaction.options.getInteger('mois').toString().padStart(2, '0');
            const annee = interaction.options.getInteger('annee'); // Peut être null

            // On stocke un objet pour garder le jour-mois et l'année séparément
            bdayData.users[interaction.user.id] = {
                date: `${jour}-${mois}`,
                year: annee
            };
            
            storage.save(db);
            
            const displayDate = annee ? `${jour}/${mois}/${annee}` : `${jour}/${mois}`;
            await interaction.reply({ content: `🎂 C'est noté ! Ton anniversaire est enregistré pour le **${displayDate}**.`, ephemeral: true });
            break;
        }

        case "edit": {
            const jour = interaction.options.getInteger('jour').toString().padStart(2, '0');
            const mois = interaction.options.getInteger('mois').toString().padStart(2, '0');
            const annee = interaction.options.getInteger('annee');

            if (!bdayData.users[interaction.user.id]) {
                return interaction.reply({ content: "❌ Tu n'as pas encore enregistré d'anniversaire. Utilise `/birthday set`.", ephemeral: true });
            }

            bdayData.users[interaction.user.id] = { date: `${jour}-${mois}`, year: annee };
            storage.save(db);
            await interaction.reply({ content: `📝 Anniversaire mis à jour pour le **${jour}/${mois}${annee ? `/${annee}` : ''}**.`, ephemeral: true });
            break;
        }

        case "remove": {
            if (!bdayData.users[interaction.user.id]) {
                return interaction.reply({ content: "❌ Rien à supprimer ici ! 🦦", ephemeral: true });
            }
            delete bdayData.users[interaction.user.id];
            storage.save(db);
            await interaction.reply({ content: "🗑️ Ton anniversaire a été retiré de la mémoire d'Aubalyss.", ephemeral: true });
            break;
        }

        case "list": {
            const entries = Object.entries(bdayData.users);
            if (entries.length === 0) return interaction.reply("📭 Aucun anniversaire enregistré.");

            const now = new Date();
            const currentYear = now.getFullYear();

            // Calculer la proximité pour chaque utilisateur
            const sortedBirthdays = entries.map(([userId, data]) => {
            const [d, m] = data.date.split('-').map(Number);
            let nextBday = new Date(currentYear, m - 1, d);
            
            // Si la date est déjà passée cette année, on regarde l'année prochaine
            if (nextBday < now && nextBday.toLocaleDateString() !== now.toLocaleDateString()) {
                nextBday.setFullYear(currentYear + 1);
            }

            const diffDays = Math.ceil((nextBday - now) / (1000 * 60 * 60 * 24));
                return { userId, date: data.date, year: data.year, diffDays };
            }).sort((a, b) => a.diffDays - b.diffDays);

            // Pagination (10 par page)
            const itemsPerPage = 10;
                const pages = Math.ceil(sortedBirthdays.length / itemsPerPage);
            let currentPage = 0;

            const generateEmbed = (page) => {
                const start = page * itemsPerPage;
                const currentItems = sortedBirthdays.slice(start, start + itemsPerPage);

                const embed = new EmbedBuilder()
                    .setTitle("🎂 Calendrier des Festivités")
                    .setColor(0xFF69B4)
                    .setFooter({ text: `Page ${page + 1} / ${pages}` });

                const description = currentItems.map(item => {
                    const [j, m] = item.date.split('-');
                    const ageInfo = item.year ? ` (${currentYear - item.year} ans)` : "";
                    const daysInfo = item.diffDays === 0 ? "**Aujourd'hui !**" : `dans ${item.diffDays}j`;
                    return `• <@${item.userId}> - **${j}/${m}** ${ageInfo} — *${daysInfo}*`;
                }).join("\n");

                embed.setDescription(description);
                return embed;
            };

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('prev').setLabel('⬅️').setStyle(ButtonStyle.Secondary).setDisabled(true),
                new ButtonBuilder().setCustomId('next').setLabel('➡️').setStyle(ButtonStyle.Secondary).setDisabled(pages === 1)
            );

            const response = await interaction.reply({ 
                embeds: [generateEmbed(0)], 
                components: [row] 
            });

            //  Collecteur de boutons
            const collector = response.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

            collector.on('collect', async i => {
                if (i.user.id !== interaction.user.id) return i.reply({ content: "Seul l'auteur peut paginer.", ephemeral: true });

                if (i.customId === 'prev') currentPage--;
                if (i.customId === 'next') currentPage++;

                const newRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('prev').setLabel('⬅️').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === 0),
                    new ButtonBuilder().setCustomId('next').setLabel('➡️').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === pages - 1)
                );

                await i.update({ embeds: [generateEmbed(currentPage)], components: [newRow] });
            });

            break;
        }

        case "setup-time": {
            if (!interaction.member.permissions.has("Administrator")) return interaction.reply("❌ Permission requise.");
            const h = interaction.options.getInteger('heure').toString().padStart(2, '0');
            const m = interaction.options.getInteger('minute').toString().padStart(2, '0');

            bdayData.settings.time = `${h}:${m}`;
            storage.save(db);
            await interaction.reply(`✅ L'annonce des anniversaires est réglée sur **${h}h${m}**.`);
            break;
        }

        case "setup-channel": {
            if (!interaction.member.permissions.has("Administrator")) return interaction.reply("❌ Permission requise.");
            const channel = interaction.options.getChannel('salon');
            
            bdayData.settings.channelId = channel.id;
            storage.save(db);
            await interaction.reply(`✅ Les anniversaires seront annoncés dans <#${channel.id}>.`);
            break;
        }

        case "setup-role": {
            if (!interaction.member.permissions.has("Administrator")) return interaction.reply("❌ Permission requise.");
            const role = interaction.options.getRole('role');
            
            bdayData.settings.roleId = role.id;
            storage.save(db);
            await interaction.reply(`✅ Le rôle **${role.name}** sera attribué aux fêtés.`);
            break;
        }
    }
};
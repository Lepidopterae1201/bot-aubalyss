const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");

module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();

    // Initialisation
    if (!db.guilds[serverID]) {
        db.guilds[serverID] = {};
    }
    
    if (!db.guilds[serverID].birthdays) {
        db.guilds[serverID].birthdays = { settings: {}, users: {} };
    }
    
    const bdayData = db.guilds[serverID].birthdays;

    switch (sub) {
        case "set": {
            // Récupération : jour -> day | mois -> month | annee -> year
            const jour = interaction.options.getInteger('day').toString().padStart(2, '0');
            const mois = interaction.options.getInteger('month').toString().padStart(2, '0');
            const annee = interaction.options.getInteger('year'); 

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
            const jour = interaction.options.getInteger('day').toString().padStart(2, '0');
            const mois = interaction.options.getInteger('month').toString().padStart(2, '0');
            const annee = interaction.options.getInteger('year');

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
            // Gestion de la visibilité via l'option 'public'
            const isPublic = interaction.options.getBoolean('public') || false;
            const responseFlags = isPublic ? [] : [MessageFlags.Ephemeral];

            const entries = Object.entries(bdayData.users);
            if (entries.length === 0) return interaction.reply({ content: "📭 Aucun anniversaire enregistré.", flags: [MessageFlags.Ephemeral] });

            const now = new Date();
            now.setHours(0, 0, 0, 0); 
            const currentYear = now.getFullYear();

            const sortedBirthdays = entries.map(([userId, data]) => {
                const dateString = typeof data === 'string' ? data : data.date;
                const birthYear = typeof data === 'object' ? data.year : null;

                if (!dateString) return null;

                const [d, m] = dateString.split('-').map(Number);
                let nextYear = currentYear;
                let nextBday = new Date(nextYear, m - 1, d);
                
                if (nextBday < now) {
                    nextYear++;
                    nextBday.setFullYear(nextYear);
                }

                const diffDays = Math.ceil((nextBday - now) / (1000 * 60 * 60 * 24));
                const targetAge = birthYear ? nextYear - birthYear : null;

                return { userId, date: dateString, targetAge, diffDays };
            })
            .filter(item => item !== null)
            .sort((a, b) => a.diffDays - b.diffDays);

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
                    const daysInfo = item.diffDays === 0 ? "**Aujourd'hui !**" : `dans ${item.diffDays}j`;
                    const ageInfo = item.targetAge ? `**${item.targetAge} ans** ` : "";
                    return `• <@${item.userId}> - **${j}/${m}** — ${ageInfo}${daysInfo}`;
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
                components: [row],
                flags: responseFlags
            });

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
            
            // heure -> hour | minute -> minute
            const h = interaction.options.getInteger('hour').toString().padStart(2, '0');
            const m = interaction.options.getInteger('minute').toString().padStart(2, '0');

            bdayData.settings.time = `${h}:${m}`;
            storage.save(db);
            await interaction.reply(`✅ L'annonce des anniversaires est réglée sur **${h}h${m}**.`);
            break;
        }

        case "setup-channel": {
            if (!interaction.member.permissions.has("Administrator")) return interaction.reply("❌ Permission requise.");
            
            // salon -> channel
            const channel = interaction.options.getChannel('channel');
            
            bdayData.settings.channelId = channel.id;
            storage.save(db);
            await interaction.reply(`✅ Les anniversaires seront annoncés dans <#${channel.id}>.`);
            break;
        }

        case "setup-role": {
            if (!interaction.member.permissions.has("Administrator")) return interaction.reply("❌ Permission requise.");
            
            // role -> role (inchangé)
            const role = interaction.options.getRole('role');
            
            bdayData.settings.roleId = role.id;
            storage.save(db);
            await interaction.reply(`✅ Le rôle **${role.name}** sera attribué aux fêtés.`);
            break;
        }
    }
};
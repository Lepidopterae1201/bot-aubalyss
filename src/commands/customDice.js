const { EmbedBuilder } = require("discord.js");
const storage = require("../../storage");
const { downloadImage, generateID } = require("../utils/helpers");
const path = require("path");

module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    const SERVER_URL = "https://aubalyss.fr";

    if (!db.guilds[serverID].customDice) db.guilds[serverID].customDice = {};
    const dicePool = db.guilds[serverID].customDice;

    switch (sub) {
        case "create": {
            const name = interaction.options.getString("nom").toLowerCase();
            const totalFaces = interaction.options.getInteger("total_faces");

            dicePool[name] = {
                maxFaces: totalFaces,
                currentFaces: 0,
                faces: []
            };

            storage.save(db);
            return interaction.reply(`🎲 Dé **${name}** créé avec un total de **${totalFaces}** faces à remplir.`);
        }

        case "add-face": {
            const name = interaction.options.getString("nom").toLowerCase();
            const die = dicePool[name];

            if (!die) return interaction.reply({ content: "❌ Ce dé n'existe pas. Crée-le avec `/customDice create`.", ephemeral: true });

            const count = interaction.options.getInteger("quantite");
            if (die.currentFaces + count > die.maxFaces) {
                return interaction.reply({ 
                    content: `🚫 Trop de faces ! Il ne reste que **${die.maxFaces - die.currentFaces}** places libres sur ce dé.`, 
                    ephemeral: true 
                });
            }

            const attachment = interaction.options.getAttachment("image");
            const faceName = interaction.options.getString("face_nom") || "Symbole";
            const fileName = `dice_${generateID()}${path.extname(attachment.name)}`;
            
            await downloadImage(attachment.url, fileName);

            die.faces.push({ name: faceName, path: fileName, weight: count });
            die.currentFaces += count;
            
            storage.save(db);

            const status = die.currentFaces === die.maxFaces ? "✅ Dé complet !" : `⏳ Encore ${die.maxFaces - die.currentFaces} faces à remplir.`;
            return interaction.reply(`🎨 Ajout de **${count}x ${faceName}** au dé **${name}**.\n${status}`);
        }

        case "roll": {
            const name = interaction.options.getString("nom").toLowerCase();
            const die = dicePool[name];
            const qty = interaction.options.getInteger("quantite") || 1; //

            if (!die || die.currentFaces === 0) return interaction.reply("❌ Dé vide ou inexistant.");
            
            if (die.currentFaces < die.maxFaces) {
                return interaction.reply({ 
                    content: `⚠️ Ce dé est incomplet (**${die.currentFaces}/${die.maxFaces}** faces remplies).`, 
                    ephemeral: true 
                });
            }

            // Préparation du pool de tirage pondéré
            const pool = [];
            die.faces.forEach(f => {
                for(let i=0; i < f.weight; i++) pool.push(f);
            });

            const results = [];
            for (let i = 0; i < qty; i++) {
                const pick = pool[Math.floor(Math.random() * pool.length)];
                results.push(pick);
            } //

            if (qty === 1) {
                // Affichage classique pour un seul dé
                const result = results[0];
                const embed = new EmbedBuilder()
                    .setTitle(`🎲 Lancer : ${name.toUpperCase()}`)
                    .setDescription(`Le destin a choisi : **${result.name}**`)
                    .setImage(`${SERVER_URL}/uploads/${result.path}`)
                    .setColor(0xF1C40F);
                return interaction.reply({ embeds: [embed] });
            } else {
                // Affichage groupé pour plusieurs dés
                const embeds = results.map((res, index) => {
                    return new EmbedBuilder()
                        .setAuthor({ name: `Dé #${index + 1}: ${res.name}` })
                        .setThumbnail(`${SERVER_URL}/uploads/${res.path}`)
                        .setColor(0xF1C40F);
                });

                const summary = results.map((res, i) => `**#${i+1}**: ${res.name}`).join(" | ");
                
                return interaction.reply({ 
                    content: `🎲 **Lancer multiple (${qty}x ${name})**\nRésultats : ${summary}`,
                    embeds: embeds.slice(0, 10) // Discord limite à 10 embeds par message
                });
            }
        }

        case "list": {
            const sets = Object.keys(dicePool);
            if (sets.length === 0) return interaction.reply("📭 Aucun dé dans la besace.");

            const embed = new EmbedBuilder()
                .setTitle("🎲 Inventaire des Dés Custom")
                .setColor(0x9B59B6);

            sets.forEach(setName => {
                const d = dicePool[setName];
                const faceList = d.faces.map(f => `• ${f.name} (x${f.weight})`).join("\n") || "Aucune face";
                embed.addFields({ name: `${setName.toUpperCase()} (${d.currentFaces}/${d.maxFaces})`, value: faceList });
            });

            return interaction.reply({ embeds: [embed] });
        }

        case "delete-dice": {
            const name = interaction.options.getString("nom").toLowerCase();
            if (!dicePool[name]) return interaction.reply("❌ Dé introuvable.");
            
            delete dicePool[name];
            storage.save(db);
            return interaction.reply(`🗑️ Le dé **${name}** a été rayé de la carte.`);
        }

        case "delete-face": {
            const name = interaction.options.getString("nom").toLowerCase();
            const faceId = interaction.options.getString("face_id");
            const die = dicePool[name];

            const faceIndex = die.faces.findIndex(f => f.path === faceId);
            if (faceIndex === -1) return interaction.reply("❌ Face introuvable.");

            // On libère les places sur le dé
            die.currentFaces -= die.faces[faceIndex].weight;
            die.faces.splice(faceIndex, 1);
            
            storage.save(db);
            return interaction.reply(`🗑️ Face supprimée. Le dé **${name}** est maintenant à **${die.currentFaces}/${die.maxFaces}**.`);
        }

        case "edit-dice": {
            const name = interaction.options.getString("nom").toLowerCase();
            const newTotal = interaction.options.getInteger("total");
            const die = dicePool[name];

            if (newTotal < die.currentFaces) {
                return interaction.reply(`🚫 Impossible : tu as déjà ${die.currentFaces} faces occupées. Supprime des faces avant de réduire la taille du dé.`);
            }

            die.maxFaces = newTotal;
            storage.save(db);
            return interaction.reply(`📏 Le dé **${name}** peut maintenant contenir **${newTotal}** faces.`);
        }

        case "edit-face": {
            const name = interaction.options.getString("nom").toLowerCase();
            const faceId = interaction.options.getString("face_id");
            const newName = interaction.options.getString("nouveau_nom");
            const newWeight = interaction.options.getInteger("poids");
            const die = dicePool[name];

            const face = die.faces.find(f => f.path === faceId);
            if (!face) return interaction.reply("❌ Face introuvable.");

            if (newWeight) {
                const diff = newWeight - face.weight;
                if (die.currentFaces + diff > die.maxFaces) {
                    return interaction.reply("🚫 Pas assez de place sur le dé pour cette nouvelle quantité !");
                }
                die.currentFaces += diff;
                face.weight = newWeight;
            }

            if (newName) face.name = newName;

            storage.save(db);
            return interaction.reply(`📝 Face mise à jour avec succès.`);
        }
    }
};
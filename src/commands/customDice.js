const { EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const { downloadImage, generateID } = require("../utils/helpers");
const path = require("path");

/**
 * MODULE CUSTOM DICE
 * Gère les dés narratifs personnalisés avec images et pondération.
 */
module.exports = async (interaction, serverID) => {
    const sub = interaction.options.getSubcommand();
    const db = storage.load();
    const SERVER_URL = "https://aubalyss.fr";

    // --- INITIALISATION SÉCURISÉE ---
    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].customDice) db.guilds[serverID].customDice = {};
    
    const dicePool = db.guilds[serverID].customDice;

    switch (sub) {
        // --- CREATE ---
        case "create": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const totalFaces = interaction.options.getInteger("total_faces");

            dicePool[name] = {
                maxFaces: totalFaces,
                currentFaces: 0,
                faces: []
            };

            storage.save(db);
            return interaction.reply(`🎲 Dé **${name}** créé avec un total de **${totalFaces}** faces à remplir.`);
        }

        // --- ADD-FACE ---
        case "add-face": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const die = dicePool[name];

            if (!die) return interaction.reply({ content: "❌ Ce dé n'existe pas. Crée-le avec `/custom-dice create`.", flags: [MessageFlags.Ephemeral] });
            if (!die.faces) die.faces = [];

            const count = interaction.options.getInteger("weight");
            if (die.currentFaces + count > die.maxFaces) {
                return interaction.reply({ 
                    content: `🚫 Trop de faces ! Il ne reste que **${die.maxFaces - die.currentFaces}** places libres sur ce dé.`, 
                    flags: [MessageFlags.Ephemeral]
                });
            }

            const attachment = interaction.options.getAttachment("image");
            const faceName = interaction.options.getString("face_name") || "Symbole";
            const fileName = `dice_${generateID()}${path.extname(attachment.name)}`;
            
            await downloadImage(attachment.url, fileName);

            die.faces.push({ name: faceName, path: fileName, weight: count });
            die.currentFaces += count;
            
            storage.save(db);

            const status = die.currentFaces === die.maxFaces ? "✅ Dé complet !" : `⏳ Encore ${die.maxFaces - die.currentFaces} faces à remplir.`;
            return interaction.reply(`🎨 Ajout de **${count}x ${faceName}** au dé **${name}**.\n${status}`);
        }

        // --- ROLL ---
        case "roll": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const die = dicePool[name];
            const qty = interaction.options.getInteger("quantity") || 1;

            if (!die || !die.faces || die.currentFaces === 0) return interaction.reply({ content: "❌ Dé vide ou inexistant.", flags: [MessageFlags.Ephemeral] });
            
            if (die.currentFaces < die.maxFaces) {
                return interaction.reply({ 
                    content: `⚠️ Ce dé est incomplet (**${die.currentFaces}/${die.maxFaces}** faces remplies).`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            const pool = [];
            die.faces.forEach(f => {
                for(let i=0; i < f.weight; i++) pool.push(f);
            });

            if (pool.length === 0) return interaction.reply({ content: "❌ Impossible de lancer un dé sans faces valides.", flags: [MessageFlags.Ephemeral] });

            const results = [];
            for (let i = 0; i < qty; i++) {
                const pick = pool[Math.floor(Math.random() * pool.length)];
                results.push(pick);
            }

            if (qty === 1) {
                const result = results[0];
                const embed = new EmbedBuilder()
                    .setTitle(`🎲 Lancer : ${name.toUpperCase()}`)
                    .setDescription(`Le destin a choisi : **${result.name}**`)
                    .setImage(`${SERVER_URL}/uploads/${result.path}`)
                    .setColor(0xF1C40F);
                return interaction.reply({ embeds: [embed] });
            } else {
                const embeds = results.map((res, index) => {
                    return new EmbedBuilder()
                        .setAuthor({ name: `Dé #${index + 1}: ${res.name}` })
                        .setThumbnail(`${SERVER_URL}/uploads/${res.path}`)
                        .setColor(0xF1C40F);
                });

                const summary = results.map((res, i) => `**#${i+1}**: ${res.name}`).join(" | ");
                
                return interaction.reply({ 
                    content: `🎲 **Lancer multiple (${qty}x ${name})**\nRésultats : ${summary}`,
                    embeds: embeds.slice(0, 10)
                });
            }
        }

        // --- LIST ---
        case "list": {
            const sets = Object.keys(dicePool);
            if (sets.length === 0) return interaction.reply({ content: "📭 Aucun dé dans la besace.", flags: [MessageFlags.Ephemeral] });

            const embed = new EmbedBuilder()
                .setTitle("🎲 Inventaire des Dés Custom")
                .setColor(0x9B59B6);

            sets.forEach(setName => {
                const d = dicePool[setName];
                const faceList = (d.faces || []).map(f => `• ${f.name} (x${f.weight})`).join("\n") || "Aucune face";
                embed.addFields({ name: `${setName.toUpperCase()} (${d.currentFaces || 0}/${d.maxFaces || 0})`, value: faceList });
            });

            return interaction.reply({ embeds: [embed] });
        }

        // --- DELETE DICE ---
        case "delete-dice": {
            const name = interaction.options.getString("die_name").toLowerCase();
            if (!dicePool[name]) return interaction.reply({ content: "❌ Dé introuvable.", flags: [MessageFlags.Ephemeral] });
            
            delete dicePool[name];
            storage.save(db);
            return interaction.reply(`🗑️ Le dé **${name}** a été rayé de la carte.`);
        }

        // --- DELETE FACE ---
        case "delete-face": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const faceId = interaction.options.getString("face_id");
            const die = dicePool[name];

            if (!die || !die.faces) return interaction.reply({ content: "❌ Dé introuvable ou mal configuré.", flags: [MessageFlags.Ephemeral] });

            const faceIndex = die.faces.findIndex(f => f.path === faceId);
            if (faceIndex === -1) return interaction.reply({ content: "❌ Face introuvable.", flags: [MessageFlags.Ephemeral] });

            die.currentFaces -= die.faces[faceIndex].weight;
            die.faces.splice(faceIndex, 1);
            
            storage.save(db);
            return interaction.reply(`🗑️ Face supprimée du dé **${name}**.`);
        }

        // --- EDIT DICE ---
        case "edit-dice": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const newTotal = interaction.options.getInteger("total");
            const die = dicePool[name];

            if (!die) return interaction.reply({ content: "❌ Dé introuvable.", flags: [MessageFlags.Ephemeral] });

            if (newTotal < die.currentFaces) {
                return interaction.reply({ 
                    content: `🚫 Impossible : tu as déjà ${die.currentFaces} faces occupées.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            die.maxFaces = newTotal;
            storage.save(db);
            return interaction.reply(`📏 Le dé **${name}** peut maintenant contenir **${newTotal}** faces.`);
        }

        // --- EDIT FACE ---
        case "edit-face": {
            const name = interaction.options.getString("die_name").toLowerCase();
            const faceId = interaction.options.getString("face_id");
            const newName = interaction.options.getString("new_name");
            const newWeight = interaction.options.getInteger("weight");
            const die = dicePool[name];

            if (!die || !die.faces) return interaction.reply({ content: "❌ Dé introuvable.", flags: [MessageFlags.Ephemeral] });

            const face = die.faces.find(f => f.path === faceId);
            if (!face) return interaction.reply({ content: "❌ Face introuvable.", flags: [MessageFlags.Ephemeral] });

            if (newWeight) {
                const diff = newWeight - face.weight;
                if (die.currentFaces + diff > die.maxFaces) {
                    return interaction.reply({ content: "🚫 Pas assez de place sur le dé !", flags: [MessageFlags.Ephemeral] });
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
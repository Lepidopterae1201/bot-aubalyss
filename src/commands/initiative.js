const storage = require("../../storage");
const { sortAndTrack } = require("../utils/helpers");

module.exports = async (interaction, serverID) => {
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();

    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) {
        db.guilds[serverID] = { 
            initiative: { list: [], currentTurn: 0, sortDescending: true } 
        };
    }

    let initData = db.guilds[serverID].initiative;

    switch (subcommand) {
        case "add": {
            const score = interaction.options.getInteger('score');
            const name = interaction.options.getString('nom') || interaction.user.username;

            initData.list.push({ score, name });
            sortAndTrack(initData);
            storage.save(db);
            await interaction.reply(`⚔️ **${name}** ajouté à l'initiative avec **${score}**.`);
            break;
        }

        case "next": {
            if (initData.list.length === 0) {
                return interaction.reply({ content: "La liste est vide ! 🦦", ephemeral: true });
            }
            initData.currentTurn = (initData.currentTurn + 1) % initData.list.length;
            storage.save(db);
            
            const activePlayer = initData.list[initData.currentTurn];
            await interaction.reply(`📣 C'est au tour de : **${activePlayer.name}** !`);
            break;
        }

        case "sort": {
            const ordre = interaction.options.getString('ordre');
            initData.sortDescending = (ordre === "desc");
            sortAndTrack(initData);
            storage.save(db);
            await interaction.reply(`🔄 Tri mis à jour : **${initData.sortDescending ? "Décroissant" : "Croissant"}**.`);
            break;
        }

        case "clear": {
            initData.list = []; 
            initData.currentTurn = 0;
            storage.save(db);
            await interaction.reply("🧹 L'initiative a été réinitialisée.");
            break;
        }

        case "show": {
            if (initData.list.length === 0) {
                return interaction.reply({ content: "L'initiative est vide. 🛡️", ephemeral: true });
            }
            const list = initData.list.map((p, i) => 
                `${i === initData.currentTurn ? "➡️" : "🔹"} **${p.score}** : ${p.name}`
            ).join("\n");

            await interaction.reply(`🛡️ **Ordre de combat (${initData.sortDescending ? "Désc." : "Asc."}) :**\n${list}`);
            break;
        }
    }
};
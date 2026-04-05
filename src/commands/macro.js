const storage = require("../../storage");

module.exports = async (interaction) => {
    // On récupère la sous-commande (add, del, ou list)
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();
    const userId = interaction.user.id;

    // Initialisation de l'espace macro pour l'utilisateur si nécessaire
    if (!db.macros) db.macros = {};
    if (!db.macros[userId]) db.macros[userId] = {};

    try {
        switch (subcommand) {
            case "add": {
                const name = interaction.options.getString('nom').toLowerCase();
                const formula = interaction.options.getString('formule').replace(/\s+/g, '');

                db.macros[userId][name] = formula;
                storage.save(db);
                
                await interaction.reply({ 
                    content: `✅ Macro **${name}** enregistrée : \`${formula}\``,
                    ephemeral: true 
                });
                break;
            }

            case "del": {
                const delName = interaction.options.getString('nom').toLowerCase();
                
                if (db.macros[userId][delName]) {
                    delete db.macros[userId][delName];
                    storage.save(db);
                    await interaction.reply({ content: `🗑️ Macro **${delName}** supprimée.`, ephemeral: true });
                } else {
                    await interaction.reply({ content: `❌ Macro **${delName}** inconnue.`, ephemeral: true });
                }
                break;
            }

            case "list": {
                const userList = db.macros[userId];
                const entries = Object.entries(userList);

                if (entries.length === 0) {
                    return interaction.reply({ content: "Tu n'as aucune macro enregistrée. 🦦", ephemeral: true });
                }

                const listMsg = "📖 **Tes macros :**\n" + 
                    entries.map(([n, f]) => `• **${n}** : \`${f}\``).join("\n");
                
                await interaction.reply({ content: listMsg, ephemeral: true });
                break;
            }
        }
    } catch (error) {
        console.error("Erreur Macro:", error);
        await interaction.reply({ content: "Une erreur est survenue.", ephemeral: true });
    }
};
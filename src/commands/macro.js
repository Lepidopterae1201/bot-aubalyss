const { MessageFlags } = require("discord.js");
const storage = require("../../storage");

/**
 * MODULE MACRO
 * Permet aux utilisateurs d'enregistrer des raccourcis de dés personnels.
 */
module.exports = async (interaction) => {
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();
    const userId = interaction.user.id;

    // Initialisation de l'espace macro pour l'utilisateur si nécessaire
    if (!db.macros) db.macros = {};
    if (!db.macros[userId]) db.macros[userId] = {};

    try {
        switch (subcommand) {
            case "add": {
                // "nom" -> "name" | "formule" -> "formula"
                const name = interaction.options.getString('name').toLowerCase();
                const formula = interaction.options.getString('formula').replace(/\s+/g, '');

                db.macros[userId][name] = formula;
                storage.save(db);
                
                await interaction.reply({ 
                    content: `✅ Macro **${name}** enregistrée : \`${formula}\``,
                    flags: [MessageFlags.Ephemeral] 
                });
                break;
            }

            case "del": {
                // "nom" -> "name"
                const delName = interaction.options.getString('name').toLowerCase();
                
                if (db.macros[userId][delName]) {
                    delete db.macros[userId][delName];
                    storage.save(db);
                    await interaction.reply({ content: `🗑️ Macro **${delName}** supprimée.`, flags: [MessageFlags.Ephemeral] });
                } else {
                    await interaction.reply({ content: `❌ Macro **${delName}** inconnue.`, flags: [MessageFlags.Ephemeral] });
                }
                break;
            }

            case "list": {
                const userList = db.macros[userId];
                const entries = Object.entries(userList);

                if (entries.length === 0) {
                    return interaction.reply({ content: "Tu n'as aucune macro enregistrée. 🦦", flags: [MessageFlags.Ephemeral] });
                }

                const listMsg = "📖 **Tes macros :**\n" + 
                    entries.map(([n, f]) => `• **${n}** : \`${f}\``).join("\n");
                
                await interaction.reply({ content: listMsg, flags: [MessageFlags.Ephemeral] });
                break;
            }
        }
    } catch (error) {
        console.error("Erreur Macro:", error);
        await interaction.reply({ content: "Une erreur est survenue.", flags: [MessageFlags.Ephemeral] });
    }
};
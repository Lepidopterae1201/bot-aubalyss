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

    // Initialisation sécurisée de l'espace macro
    if (!db.macros) db.macros = {};
    if (!db.macros[userId]) db.macros[userId] = {};

    try {
        switch (subcommand) {
            case "add": {
                const name = interaction.options.getString('name').trim().toLowerCase();
                const formula = interaction.options.getString('formula').replace(/\s+/g, '');

                // Sécurité : Éviter l'écrasement des propriétés prototypes de JavaScript (ex: __proto__, toString)
                const forbiddenNames = ["__proto__", "constructor", "prototype", "tostring", "valueof"];
                if (forbiddenNames.includes(name) || name.length > 32) {
                    return interaction.reply({ 
                        content: "❌ Nom de macro invalide ou interdit.", 
                        flags: [MessageFlags.Ephemeral] 
                    });
                }

                // Sécurité : Validation basique de la formule pour éviter des injections de code dans mathjs
                // Autorise uniquement : chiffres, d, !, +, -, *, /, (, ), ^ et les virgules ou points
                const validFormulaRegex = /^[0-9d!+\-*/()^.,]+$/i;
                if (!validFormulaRegex.test(formula)) {
                    return interaction.reply({
                        content: "❌ La formule contient des caractères interdits. Seuls les chiffres, les opérateurs (`+ - * / ^`), les parenthèses et le format de dés (`1d20`, `1d10!`) sont autorisés.",
                        flags: [MessageFlags.Ephemeral]
                    });
                }

                db.macros[userId][name] = formula;
                storage.save(db);
                
                await interaction.reply({ 
                    content: `✅ Macro **${name}** enregistrée : \`${formula}\``,
                    flags: [MessageFlags.Ephemeral] 
                });
                break;
            }

            case "del": {
                const delName = interaction.options.getString('name').trim().toLowerCase();
                
                // Utilisation de hasOwnProperty pour éviter de vérifier les propriétés héritées du prototype de l'objet
                if (Object.prototype.hasOwnProperty.call(db.macros[userId], delName)) {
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
        
        // Gestion sécurisée de la réponse en cas d'erreur
        const errorPayload = { content: "Une erreur interne est survenue lors de la gestion des macros.", flags: [MessageFlags.Ephemeral] };
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorPayload);
        } else {
            await interaction.reply(errorPayload);
        }
    }
};
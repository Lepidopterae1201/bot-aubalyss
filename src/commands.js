const rollCmd = require("./commands/roll");
const macroCmd = require("./commands/macro");
const initCmd = require("./commands/initiative");
const wikiCmd = require("./commands/wiki");
const helpCmd = require("./commands/help");

/**
 * Gestionnaire principal des commandes Slash
 * @param {Interaction} interaction - L'objet d'interaction de Discord.js
 * @param {Client} client - L'instance du bot
 */
module.exports = async function handleCommand(interaction, client) {
    const commandName = interaction.commandName;
    const serverID = interaction.guildId;

    try {
        switch (commandName) {
            case "help":
                await helpCmd(interaction);
                break;

            case "roll":
            case "r":
                await rollCmd(interaction);
                break;

            case "macro":
                await macroCmd(interaction);
                break;

            case "init":
                if (!serverID) {
                    return interaction.reply({ 
                        content: "L'initiative n'est disponible que sur un serveur. 🦦", 
                        ephemeral: true 
                    });
                }
                await initCmd(interaction, serverID);
                break;

            case "wiki":
                if (!serverID) {
                    return interaction.reply({ 
                        content: "Le Codex n'est accessible que sur un serveur. 🛡️", 
                        ephemeral: true 
                    });
                }
                await wikiCmd(interaction, serverID, client);
                break;

            case "quote":
                await require("./commands/quote")(interaction, serverID);
                break;

            default:
                await interaction.reply({ 
                    content: "Commande inconnue ou non gérée. 🧐", 
                    ephemeral: true 
                });
                break;
        }
    } catch (error) {
        console.error(`❌ Erreur lors de l'exécution de /${commandName} :`, error);

        // On vérifie si on a déjà répondu pour éviter une erreur "Interaction already replied"
        const errorMessage = "Une erreur interne est survenue lors de l'exécution de cette commande. 💢";
        
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: errorMessage, ephemeral: true });
        } else {
            await interaction.reply({ content: errorMessage, ephemeral: true });
        }
    }
};
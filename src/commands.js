const rollCmd = require("./commands/roll");
const macroCmd = require("./commands/macro");
const initCmd = require("./commands/initiative");
const wikiCmd = require("./commands/wiki");
const helpCmd = require("./commands/help");
const quoteCmd = require("./commands/quote");
const campaignCmd = require("./commands/campaign");
const charCmd = require("./commands/character");
const customDiceCmd = require("./commands/customDice");
const birthdayCmd = require("./commands/birthday");
const interactCmd = require("./commands/interact");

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

            // --- COMMANDES REQUÉRANT UN SERVEUR ---
            case "init":
                if (!serverID) return interaction.reply({ content: "L'initiative n'est disponible que sur un serveur. 🦦", ephemeral: true });
                await initCmd(interaction, serverID);
                break;

            case "wiki":
                if (!serverID) return interaction.reply({ content: "Le Codex n'est accessible que sur un serveur. 🛡️", ephemeral: true });
                await wikiCmd(interaction, serverID, client);
                break;

            case "quote":
                if (!serverID) return interaction.reply({ content: "Le Livre d'Or n'est disponible que sur un serveur. 📖", ephemeral: true });
                await quoteCmd(interaction, serverID);
                break;

            case "campaign":
                if (!serverID) return interaction.reply({ content: "La gestion de campagne requiert un serveur. 🗺️", ephemeral: true });
                await campaignCmd(interaction, serverID);
                break;

            case "char":
                if (!serverID) return interaction.reply({ content: "Les fiches de personnages sont liées à un serveur. 👤", ephemeral: true });
                await charCmd(interaction, serverID);
                break;

            case "custom-dice":
                if (!serverID) return interaction.reply({ content: "Les dés personnalisés sont liés à un serveur. 🎨", ephemeral: true });
                await customDiceCmd(interaction, serverID);
                break;

            case "birthday":
                if (!serverID) return interaction.reply({ content: "Le module anniversaire requiert un serveur. 🎂", ephemeral: true });
                await birthdayCmd(interaction, serverID);
                break;

            case "interagir":
                await interactCmd(interaction);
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

        const errorMessage = "Une erreur interne est survenue lors de l'exécution de cette commande. 💢";
        
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: errorMessage, ephemeral: true });
        } else {
            await interaction.reply({ content: errorMessage, ephemeral: true });
        }
    }
};
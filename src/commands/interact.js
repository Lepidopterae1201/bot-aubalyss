const { EmbedBuilder, MessageFlags } = require("discord.js");
const fs = require("fs");
const path = require("path");

/**
 * Adapte l'URL du GIF spécifiquement pour Discord.
 * Convertit le lien media.tenor.com vers le CDN alternatif c.tenor.com que Discord 
 * arrive à prévisualiser sans bloquer, tout en gardant ton JSON intact pour ton dashboard !
 * @param {string} url - L'URL du GIF issue du JSON
 * @returns {string} - L'URL adaptée pour l'embed Discord
 */
function cleanGifUrlForDiscord(url) {
    if (url.includes("media.tenor.com")) {
        // On remplace 'media.tenor.com' par 'c.tenor.com', le CDN historique 
        // que l'analyseur d'embed de Discord accepte et anime nativement à 100%
        return url.replace("media.tenor.com", "c.tenor.com");
    }
    return url;
}

module.exports = async (interaction) => {
    const action = interaction.options.getString("action");
    const targetUser = interaction.options.getUser("cible");
    
    const authorName = interaction.user.username;
    const targetName = targetUser.username;

    // Sécurité amicale : Éviter les interactions avec soi-même (c'est plus drôle à plusieurs !)
    if (targetUser.id === interaction.user.id) {
        return interaction.reply({ 
            content: "🥺 C'est un peu triste de faire ça tout seul... Choisis un autre joueur à embêter !", 
            flags: [MessageFlags.Ephemeral] 
        });
    }

    try {
        // 1. Lecture dynamique du fichier interactions.json
        const jsonPath = path.join(__dirname, "../utils/interactions.json");
        
        if (!fs.existsSync(jsonPath)) {
            console.error(`[Interact] Fichier introuvable au chemin : ${jsonPath}`);
            return interaction.reply({ 
                content: "❌ Le fichier de configuration des interactions est introuvable.", 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        const rawData = fs.readFileSync(jsonPath, "utf-8");
        const interactionsData = JSON.parse(rawData);

        // 2. Vérification que la catégorie demandée existe bien dans le JSON
        const currentAction = interactionsData[action];
        if (!currentAction) {
            return interaction.reply({ 
                content: "❌ Cette interaction n'existe pas ou n'est pas encore configurée.", 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        // 3. Sélections aléatoires (Phrases & GIFs)
        const randomPhrase = currentAction.phrases[Math.floor(Math.random() * currentAction.phrases.length)];
        const randomGif = currentAction.gifs[Math.floor(Math.random() * currentAction.gifs.length)];

        // Conversion magique de l'URL brute pour le moteur d'embed de Discord
        const discordReadyGif = cleanGifUrlForDiscord(randomGif);

        // 4. Remplacement dynamique des balises {author} et {target}
        const finalizedText = randomPhrase
            .replace(/{author}/g, authorName)
            .replace(/{target}/g, targetName);

        // 5. Construction de l'embed d'interaction
        const embed = new EmbedBuilder()
            .setDescription(finalizedText)
            .setImage(discordReadyGif)
            .setColor(0xFF69B4);

        // 6. Envoi de la réponse publique avec mention de la cible
        await interaction.reply({ 
            content: `<@${targetUser.id}> !`, 
            embeds: [embed] 
        });

    } catch (error) {
        console.error("Erreur dans le module interaction :", error);
        await interaction.reply({ 
            content: "❌ Une erreur interne est survenue lors du traitement de l'interaction.", 
            flags: [MessageFlags.Ephemeral] 
        });
    }
};
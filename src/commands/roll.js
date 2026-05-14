const { EmbedBuilder, MessageFlags } = require("discord.js");
const rollDice = require("../utils/diceEngine");
const storage = require("../../storage");

/**
 * MODULE ROLL
 * Gère les lancers de dés classiques, multiples et les macros.
 */
module.exports = async (interaction) => {
    // "formule" -> "formula"
    let rawInput = interaction.options.getString('formula').toLowerCase();
    const db = storage.load();
    const userId = interaction.user.id;
    const userMacros = db.macros?.[userId] || {};
    
    // Nettoyage de l'input pour vérifier les macros (sans espaces)
    const cleanedInput = rawInput.replace(/\s+/g, '');
    if (userMacros[cleanedInput]) {
        rawInput = userMacros[cleanedInput];
    }

    const formulas = rawInput.split(';');
    const results = [];
    
    let hasSuccess = false;
    let hasFailure = false;

    try {
        for (let part of formulas) {
            const cleanPart = part.trim();
            if (!cleanPart) continue;

            const roll = rollDice(cleanPart);
            results.push(roll);

            if (roll.check) {
                if (roll.check.isSuccess) hasSuccess = true;
                else hasFailure = true;
            }
        }

        // Logique de couleur dynamique
        let finalColor = 0x5865F2; // Bleu (Neutre)
        if (hasSuccess && hasFailure) finalColor = 0xf1c40f; // Jaune (Mixte)
        else if (hasSuccess) finalColor = 0x2ecc71; // Vert (Réussite)
        else if (hasFailure) finalColor = 0xe74c3c; // Rouge (Échec)

        const embed = new EmbedBuilder()
            .setAuthor({ 
                name: interaction.user.username, 
                iconURL: interaction.user.displayAvatarURL() 
            })
            .setColor(finalColor);

        results.forEach((roll) => {
            const title = `# ${roll.value}${roll.type}`;
            let description = `**Détails:** \`[${roll.formula} (${roll.detail})]\``;
            
            if (roll.check) {
                description += `\n**Résultat:** ${roll.check.label} (Seuil ${roll.check.condition})`;
            }

            embed.addFields({ name: title, value: description, inline: false });
        });

        await interaction.reply({ embeds: [embed] });

    } catch (e) { 
        console.error("Erreur Roll:", e);
        await interaction.reply({ 
            content: "❌ Erreur dans la formule : " + e.message, 
            flags: [MessageFlags.Ephemeral] 
        });
    }
};
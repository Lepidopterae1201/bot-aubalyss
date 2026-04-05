const { EmbedBuilder } = require("discord.js");
const rollDice = require("../utils/diceEngine");
const storage = require("../../storage");

module.exports = async (interaction) => {
    let rawInput = interaction.options.getString('formule').toLowerCase();
    const db = storage.load();
    const userMacros = db.macros?.[interaction.user.id] || {};
    
    if (userMacros[rawInput.replace(/\s+/g, '')]) {
        rawInput = userMacros[rawInput.replace(/\s+/g, '')];
    }

    const formulas = rawInput.split(';');
    const results = [];
    
    // Flags pour déterminer la couleur globale
    let hasSuccess = false;
    let hasFailure = false;

    try {
        for (let part of formulas) {
            const cleanPart = part.trim();
            if (!cleanPart) continue;

            const roll = rollDice(cleanPart);
            results.push(roll);

            // On vérifie si c'est une réussite ou un échec
            if (roll.check) {
                if (roll.check.isSuccess) hasSuccess = true;
                else hasFailure = true;
            }
        }

        // Détermination de la couleur globale
        let finalColor = 0x5865F2; // Bleu par défaut
        if (hasSuccess && hasFailure) {
            finalColor = 0xf1c40f; // JAUNE (Mélange)
        } else if (hasSuccess) {
            finalColor = 0x2ecc71; // VERT
        } else if (hasFailure) {
            finalColor = 0xe74c3c; // ROUGE
        }

        // Construction de l'Embed unique
        const embed = new EmbedBuilder()
            .setAuthor({ name: interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
            .setColor(finalColor);

        // On ajoute chaque jet comme un "Field" dans l'embed
        results.forEach((roll, index) => {
            const title = `# ${roll.value}${roll.type}`;
            let description = `**Détails:** \`[${roll.formula} (${roll.detail})]\``;
            
            if (roll.check) {
                description += `\n**Résultat:** ${roll.check.label} (Seuil ${roll.check.condition})`;
            }

            // "inline: false" pour que chaque jet soit l'un en dessous de l'autre
            embed.addFields({ name: title, value: description, inline: false });
        });

        await interaction.reply({ embeds: [embed] });

    } catch (e) { 
        console.error(e);
        await interaction.reply({ content: "❌ Erreur : " + e.message, ephemeral: true });
    }
};
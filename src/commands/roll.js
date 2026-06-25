const { EmbedBuilder, MessageFlags } = require("discord.js");
const rollDice = require("../utils/diceEngine");
const storage = require("../../storage");

/**
 * MODULE ROLL
 * Gère les lancers de dés classiques, multiples et les macros.
 */
module.exports = async (interaction) => {
    // Sécurité amont : vérification de la présence de la chaîne
    const rawString = interaction.options.getString('formula');
    if (!rawString) {
        return interaction.reply({ content: "❌ Aucune formule fournie.", flags: [MessageFlags.Ephemeral] });
    }

    let rawInput = rawString.toLowerCase();
    const db = storage.load();
    const userId = interaction.user.id;
    const userMacros = db.macros?.[userId] || {};
    
    // Nettoyage de l'input pour vérifier les macros (sans espaces)
    const cleanedInput = rawInput.replace(/\s+/g, '');
    if (Object.prototype.hasOwnProperty.call(userMacros, cleanedInput)) {
        rawInput = userMacros[cleanedInput];
    }

    const formulas = rawInput.split(';');
    const results = [];
    
    let hasSuccess = false;
    let hasFailure = false;

    try {
        // Sécurité : On limite à 20 lancers max par commande pour éviter de dépasser les 25 champs d'un embed Discord
        let processCount = 0;

        for (let part of formulas) {
            const cleanPart = part.trim();
            if (!cleanPart) continue;

            if (processCount >= 20) {
                // On s'arrête discrètement pour ne pas faire crasher l'embed
                break;
            }

            const roll = rollDice(cleanPart);
            if (roll) {
                results.push(roll);
                processCount++;

                if (roll.check) {
                    if (roll.check.isSuccess) hasSuccess = true;
                    else hasFailure = true;
                }
            }
        }

        if (results.length === 0) {
            return interaction.reply({ content: "❌ Aucune formule de jet valide n'a pu être interprétée.", flags: [MessageFlags.Ephemeral] });
        }

        // Logique de couleur dynamique
        let finalColor = 0x5865F2; // Bleu (Neutre)
        if (hasSuccess && hasFailure) finalColor = 0xf1c40f; // Jaune (Mixte)
        else if (hasSuccess) finalColor = 0x2ecc71; // Vert (Réussite)
        else if (hasFailure) finalColor = 0xe74c3c; // Rouge (Échec)

        // Sécurisation de l'avatar utilisateur
        const userAvatar = interaction.user.displayAvatarURL({ forceStatic: true });

        const embed = new EmbedBuilder()
            .setAuthor({ 
                name: interaction.user.username, 
                iconURL: userAvatar 
            })
            .setColor(finalColor);

        results.forEach((roll) => {
            // Sécurisation anti-undefined des propriétés optionnelles du moteur de dés
            const typeStr = roll.type ? String(roll.type) : "";
            const title = `# ${roll.value ?? "?"}${typeStr}`;
            let description = `**Détails:** \`[${roll.formula || "N/A"} (${roll.detail || "N/A"})]\``;
            
            if (roll.check) {
                description += `\n**Résultat:** ${roll.check.label || "Indéterminé"} (Seuil ${roll.check.condition ?? "?"})`;
            }

            embed.addFields({ name: title, value: description, inline: false });
        });

        // Indicateur visuel si la commande a été volontairement tronquée
        if (formulas.filter(p => p.trim()).length > 20) {
            embed.setFooter({ text: "⚠️ Limite d'affichage : Seuls les 20 premiers lancers ont été exécutés." });
        }

        await interaction.reply({ embeds: [embed] });

    } catch (e) { 
        console.error("Erreur Roll:", e);
        
        const errPayload = { content: "❌ Erreur dans la formule : " + e.message, flags: [MessageFlags.Ephemeral] };
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errPayload);
        } else {
            await interaction.reply(errPayload);
        }
    }
};
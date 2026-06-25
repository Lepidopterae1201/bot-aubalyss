const { EmbedBuilder, MessageFlags } = require("discord.js");
const storage = require("../../storage");
const rollDice = require("../utils/diceEngine");

/**
 * MODULE INITIATIVE
 * Gère le tour par tour et l'ordre des combats (multi-sessions).
 */
module.exports = async (interaction, serverID) => {
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();

    // --- INITIALISATION STRUCTURELLE ---
    if (!db.guilds) db.guilds = {};
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].initiative) {
        db.guilds[serverID].initiative = {
            activeSession: "principal",
            sessions: {
                principal: { name: "principal", order: "desc", turn: 0, list: [] }
            }
        };
    }

    const initData = db.guilds[serverID].initiative;
    
    // Récupération de la session active
    let currentSession = initData.sessions[initData.activeSession];
    if (!currentSession) {
        // Fallback de sécurité si la session courante a été supprimée ou corrompue
        initData.activeSession = "principal";
        if (!initData.sessions.principal) {
            initData.sessions.principal = { name: "principal", order: "desc", turn: 0, list: [] };
        }
        currentSession = initData.sessions.principal;
    }

    try {
        switch (subcommand) {
            // --- GESTION DES SESSIONS ---
            case "create": {
                const sessionName = interaction.options.getString("name").trim().toLowerCase().replace(/\s+/g, "-");
                
                if (initData.sessions[sessionName]) {
                    return interaction.reply({ content: `❌ Le combat \`${sessionName}\` existe déjà.`, flags: [MessageFlags.Ephemeral] });
                }

                initData.sessions[sessionName] = {
                    name: sessionName,
                    order: "desc",
                    turn: 0,
                    list: []
                };
                initData.activeSession = sessionName; // Bascule automatique
                storage.save(db);

                await interaction.reply({ content: `⚔️ Nouveau combat créé et activé : **${sessionName}**.` });
                break;
            }

            case "switch": {
                const targetSession = interaction.options.getString("name").trim().toLowerCase();
                
                if (!initData.sessions[targetSession]) {
                    return interaction.reply({ content: `❌ Le combat \`${targetSession}\` n'existe pas.`, flags: [MessageFlags.Ephemeral] });
                }

                initData.activeSession = targetSession;
                storage.save(db);

                await interaction.reply({ content: `🔄 Combat actif changé pour : **${targetSession}**.` });
                break;
            }

            case "delete-session": {
                const delSession = interaction.options.getString("name").trim().toLowerCase();
                
                if (!initData.sessions[delSession]) {
                    return interaction.reply({ content: `❌ Combat introuvable.`, flags: [MessageFlags.Ephemeral] });
                }

                delete initData.sessions[delSession];
                
                // Si on supprime le combat en cours, on rebascule sur le principal
                if (initData.activeSession === delSession) {
                    initData.activeSession = "principal";
                    if (!initData.sessions.principal) {
                        initData.sessions.principal = { name: "principal", order: "desc", turn: 0, list: [] };
                    }
                }
                storage.save(db);

                await interaction.reply({ content: `🗑️ Combat \`${delSession}\` supprimé.` });
                break;
            }

            // --- GESTION DU COMBAT ---
            case "add": {
                const name = interaction.options.getString("name").trim();
                const scoreInput = interaction.options.getString("score").trim().toLowerCase();

                let scoreValue = 0;
                let detailText = "";

                // Si l'input contient un format de dé (ex: 1d20+2), on utilise le diceEngine
                if (scoreInput.includes("d")) {
                    try {
                        const roll = rollDice(scoreInput);
                        scoreValue = roll.value;
                        detailText = ` \`[${roll.formula} -> ${roll.value}]\``;
                    } catch (rollErr) {
                        return interaction.reply({ content: `❌ Formule de dé invalide : ${rollErr.message}`, flags: [MessageFlags.Ephemeral] });
                    }
                } else {
                    scoreValue = parseInt(scoreInput);
                    if (isNaN(scoreValue)) {
                        return interaction.reply({ content: "❌ Le score doit être un nombre ou une formule de dés (ex: `1d20+4`).", flags: [MessageFlags.Ephemeral] });
                    }
                }

                // Ajout au tableau
                currentSession.list.push({
                    id: Math.random().toString(36).substring(2, 7),
                    name: name,
                    score: scoreValue
                });

                // Tri automatique selon la configuration de la session
                sortList(currentSession);
                storage.save(db);

                await interaction.reply({ content: `⚔️ **${name}** ajouté au combat avec une initiative de **${scoreValue}**${detailText}.` });
                break;
            }

            case "edit": {
                const targetName = interaction.options.getString("target").trim();
                const newScoreInput = interaction.options.getString("score").trim().toLowerCase();
                
                const participant = currentSession.list.find(p => p.name.toLowerCase() === targetName.toLowerCase());
                if (!participant) {
                    return interaction.reply({ content: `❌ Aucun combattant nommé \`${targetName}\` dans la session active.`, flags: [MessageFlags.Ephemeral] });
                }

                let newScore = 0;
                if (newScoreInput.includes("d")) {
                    const roll = rollDice(newScoreInput);
                    newScore = roll.value;
                } else {
                    newScore = parseInt(newScoreInput);
                }

                if (isNaN(newScore)) return interaction.reply({ content: "❌ Valeur invalide.", flags: [MessageFlags.Ephemeral] });

                participant.score = newScore;
                sortList(currentSession);
                storage.save(db);

                await interaction.reply({ content: `⚙️ Initiative de **${participant.name}** modifiée à **${newScore}**.` });
                break;
            }

            case "sort": {
                const order = interaction.options.getString("order"); // "asc" ou "desc"
                currentSession.order = order;
                
                sortList(currentSession);
                storage.save(db);

                await interaction.reply({ content: `⚖️ L'ordre de tri pour le combat \`${currentSession.name}\` est maintenant **${order === "desc" ? "Décroissant" : "Croissant"}**.` });
                break;
            }

            case "clear": {
                currentSession.list = [];
                currentSession.turn = 0;
                storage.save(db);
                await interaction.reply({ content: `🧹 La table de combat \`${currentSession.name}\` a été vidée.` });
                break;
            }

            // --- FLUX DE TOUR & TIMELINE ---
            case "next": {
                if (currentSession.list.length === 0) {
                    return interaction.reply({ content: "❌ Aucun combattant dans la timeline.", flags: [MessageFlags.Ephemeral] });
                }

                // Incrémentation du curseur de tour
                currentSession.turn = (currentSession.turn + 1) % currentSession.list.length;
                storage.save(db);

                const currentActor = currentSession.list[currentSession.turn];
                await interaction.reply({ 
                    content: `🔔 C'est au tour de **${currentActor.name}** d'agir ! (Init: \`${currentActor.score}\`)` 
                });
                break;
            }

            case "show": {
                if (currentSession.list.length === 0) {
                    return interaction.reply({ content: "📖 La table d'initiative est vide pour le moment.", flags: [MessageFlags.Ephemeral] });
                }

                const embed = new EmbedBuilder()
                    .setTitle(`⚔️ Timeline du combat : ${currentSession.name.toUpperCase()}`)
                    .setColor(0xE74C3C)
                    .setFooter({ text: `Ordre : ${currentSession.order === "desc" ? "Décroissant" : "Croissant"} • Aubalyss JdR` });

                let description = "";
                currentSession.list.forEach((actor, index) => {
                    const isCurrentTurn = index === currentSession.turn;
                    const marker = isCurrentTurn ? "➔ 🔴" : "•  🔹";
                    const formatName = isCurrentTurn ? `**__${actor.name}__**` : actor.name;
                    
                    description += `${marker} \`[Init: ${actor.score}]\` — ${formatName}\n`;
                });

                embed.setDescription(description);
                await interaction.reply({ embeds: [embed] });
                break;
            }
        }
    } catch (error) {
        console.error("Erreur Initiative:", error);
        const errPayload = { content: "❌ Une erreur s'est produite lors de la gestion du combat.", flags: [MessageFlags.Ephemeral] };
        if (interaction.replied || interaction.deferred) await interaction.followUp(errPayload);
        else await interaction.reply(errPayload);
    }
};

/**
 * Helper : Trie la liste des participants selon l'ordre choisi (asc ou desc)
 */
function sortList(session) {
    if (session.order === "asc") {
        session.list.sort((a, b) => a.score - b.score);
    } else {
        session.list.sort((a, b) => b.score - a.score);
    }
}
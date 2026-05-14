const storage = require("../../storage");
const { sortAndTrack } = require("../utils/helpers");
const { MessageFlags } = require("discord.js");

/**
 * MODULE INITIATIVE
 * Gère les combats multi-sessions.
 */
module.exports = async (interaction, serverID) => {
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();

    // Initialisation structurelle
    if (!db.guilds[serverID]) db.guilds[serverID] = {};
    if (!db.guilds[serverID].initiatives) {
        db.guilds[serverID].initiatives = { 
            active: "Par défaut", 
            sessions: { "Par défaut": { list: [], currentTurn: 0, sortDescending: true } } 
        };
    }

    const initConfig = db.guilds[serverID].initiatives;
    const activeSessionName = initConfig.active;
    let currentSession = initConfig.sessions[activeSessionName];

    // Sécurité de session active
    if (!currentSession) {
        initConfig.active = Object.keys(initConfig.sessions)[0];
        currentSession = initConfig.sessions[initConfig.active];
    }

    switch (subcommand) {
        // --- GESTION DES SESSIONS ---

        case "create": {
            // "nom" -> "name"
            const name = interaction.options.getString('name');
            if (initConfig.sessions[name]) {
                return interaction.reply({ 
                    content: "❌ Ce nom de combat existe déjà.", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            initConfig.sessions[name] = { list: [], currentTurn: 0, sortDescending: true };
            initConfig.active = name; 
            storage.save(db);
            await interaction.reply(`⚔️ Nouvelle session **"${name}"** créée et activée !`);
            break;
        }

        case "switch": {
            // "nom" -> "name"
            const name = interaction.options.getString('name');
            if (!initConfig.sessions[name]) {
                return interaction.reply({ 
                    content: "❌ Session introuvable.", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            initConfig.active = name;
            storage.save(db);
            await interaction.reply(`🔄 Combat actif : **${name}**.`);
            break;
        }

        case "delete-session": {
            // "nom" -> "name"
            const name = interaction.options.getString('name');
            if (!initConfig.sessions[name]) {
                return interaction.reply({ 
                    content: "❌ Introuvable.", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }
            
            if (Object.keys(initConfig.sessions).length <= 1) {
                return interaction.reply({ 
                    content: "🚫 Impossible de supprimer la dernière session restante.", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            delete initConfig.sessions[name];
            if (initConfig.active === name) {
                initConfig.active = Object.keys(initConfig.sessions)[0];
            }

            storage.save(db);
            await interaction.reply(`🗑️ Session **"${name}"** supprimée. Combat actif : **${initConfig.active}**.`);
            break;
        }

        // --- COMMANDES DE COMBAT ---

        case "add": {
            // "nom" -> "name"
            const score = interaction.options.getInteger('score');
            const name = interaction.options.getString('name') || interaction.user.username;

            currentSession.list.push({ score, name });
            sortAndTrack(currentSession);
            storage.save(db);
            await interaction.reply(`[**${activeSessionName}**] ⚔️ **${name}** ajouté avec **${score}**.`);
            break;
        }

        case "next": {
            if (currentSession.list.length === 0) {
                return interaction.reply({ 
                    content: "La liste est vide ! 🦦", 
                    flags: [MessageFlags.Ephemeral] 
                });
            }
            
            currentSession.currentTurn = (currentSession.currentTurn + 1) % currentSession.list.length;
            storage.save(db);
            
            const activePlayer = currentSession.list[currentSession.currentTurn];
            await interaction.reply(`📣 [**${activeSessionName}**] C'est au tour de : **${activePlayer.name}** !`);
            break;
        }

        case "show": {
            if (currentSession.list.length === 0) {
                return interaction.reply({ 
                    content: `🛡️ L'initiative **"${activeSessionName}"** est vide.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }
            const list = currentSession.list.map((p, i) => 
                `${i === currentSession.currentTurn ? "➡️" : "🔹"} **${p.score}** : ${p.name}`
            ).join("\n");

            await interaction.reply(`🛡️ **Ordre : ${activeSessionName} (${currentSession.sortDescending ? "Désc." : "Asc."})**\n${list}`);
            break;
        }

        case "sort": {
            // "ordre" -> "order"
            const order = interaction.options.getString('order');
            currentSession.sortDescending = (order === 'desc');
            
            sortAndTrack(currentSession);
            storage.save(db);
            
            await interaction.reply(`⚖️ Tri passé en mode **${currentSession.sortDescending ? "Décroissant" : "Croissant"}** pour **${activeSessionName}**.`);
            break;
        }

        case "edit": {
            // "cible" -> "target" | "nouveau-nom" -> "new_name"
            const targetName = interaction.options.getString('target');
            const newScore = interaction.options.getInteger('score');
            const newName = interaction.options.getString('new_name');

            const combatant = currentSession.list.find(c => c.name.toLowerCase() === targetName.toLowerCase());

            if (!combatant) {
                return interaction.reply({ 
                    content: `❌ Le combattant **"${targetName}"** n'existe pas dans **"${activeSessionName}"**.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            if (newScore !== null) combatant.score = newScore;
            if (newName) combatant.name = newName;

            sortAndTrack(currentSession);
            storage.save(db);

            await interaction.reply(`✅ **${targetName}** mis à jour dans **"${activeSessionName}"**.`);
            break;
        }

        case "remove": {
            // "cible" -> "target"
            const targetName = interaction.options.getString('target');
            const index = currentSession.list.findIndex(c => c.name.toLowerCase() === targetName.toLowerCase());

            if (index === -1) {
                return interaction.reply({ 
                    content: `❌ **${targetName}** est introuvable.`, 
                    flags: [MessageFlags.Ephemeral] 
                });
            }

            currentSession.list.splice(index, 1);

            if (currentSession.list.length === 0) {
                currentSession.currentTurn = 0;
            } else {
                if (index <= currentSession.currentTurn && currentSession.currentTurn > 0) {
                    currentSession.currentTurn--;
                }
                currentSession.currentTurn = currentSession.currentTurn % currentSession.list.length;
            }

            storage.save(db);
            await interaction.reply(`💀 **${targetName}** retiré de **"${activeSessionName}"**.`);
            break;
        }

        case "clear": {
            currentSession.list = []; 
            currentSession.currentTurn = 0;
            storage.save(db);
            await interaction.reply(`🧹 L'initiative **"${activeSessionName}"** a été vidée.`);
            break;
        }
    }
};
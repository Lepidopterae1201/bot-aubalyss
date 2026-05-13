const storage = require("../../storage");
const { sortAndTrack } = require("../utils/helpers");

module.exports = async (interaction, serverID) => {
    const subcommand = interaction.options.getSubcommand();
    const db = storage.load();

    // Initialisation de la nouvelle structure multi-sessions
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

    // Sécurité : Si la session active a été supprimée manuellement
    if (!currentSession) {
        initConfig.active = Object.keys(initConfig.sessions)[0];
        currentSession = initConfig.sessions[initConfig.active];
    }

    switch (subcommand) {
        // --- GESTION DES SESSIONS ---

        case "create": {
            const name = interaction.options.getString('nom');
            if (initConfig.sessions[name]) return interaction.reply({ content: "❌ Ce nom de combat existe déjà.", ephemeral: true });

            initConfig.sessions[name] = { list: [], currentTurn: 0, sortDescending: true };
            initConfig.active = name; // On bascule automatiquement sur le nouveau
            storage.save(db);
            await interaction.reply(`⚔️ Nouvelle session **"${name}"** créée et activée !`);
            break;
        }

        case "switch": {
            const name = interaction.options.getString('nom');
            if (!initConfig.sessions[name]) return interaction.reply({ content: "❌ Session introuvable.", ephemeral: true });

            initConfig.active = name;
            storage.save(db);
            await interaction.reply(`🔄 Combat actif : **${name}**.`);
            break;
        }

        case "delete-session": {
            const name = interaction.options.getString('nom');
            if (!initConfig.sessions[name]) return interaction.reply({ content: "❌ Introuvable.", ephemeral: true });
            
            // On empêche de supprimer s'il n'en reste qu'une
            if (Object.keys(initConfig.sessions).length <= 1) {
                return interaction.reply({ content: "🚫 Impossible de supprimer la dernière session restante.", ephemeral: true });
            }

            delete initConfig.sessions[name];
            // Si on supprime la session active, on bascule sur une autre
            if (initConfig.active === name) {
                initConfig.active = Object.keys(initConfig.sessions)[0];
            }

            storage.save(db);
            await interaction.reply(`🗑️ Session **"${name}"** supprimée. Combat actif : **${initConfig.active}**.`);
            break;
        }

        // --- COMMANDES DE COMBAT (sur la session active) ---

        case "add": {
            const score = interaction.options.getInteger('score');
            const name = interaction.options.getString('nom') || interaction.user.username;

            currentSession.list.push({ score, name });
            sortAndTrack(currentSession);
            storage.save(db);
            await interaction.reply(`[**${activeSessionName}**] ⚔️ **${name}** ajouté avec **${score}**.`);
            break;
        }

        case "next": {
            if (currentSession.list.length === 0) return interaction.reply({ content: "La liste est vide ! 🦦", ephemeral: true });
            
            currentSession.currentTurn = (currentSession.currentTurn + 1) % currentSession.list.length;
            storage.save(db);
            
            const activePlayer = currentSession.list[currentSession.currentTurn];
            await interaction.reply(`📣 [**${activeSessionName}**] C'est au tour de : **${activePlayer.name}** !`);
            break;
        }

        case "show": {
            if (currentSession.list.length === 0) {
                return interaction.reply({ content: `🛡️ L'initiative **"${activeSessionName}"** est vide.`, ephemeral: true });
            }
            const list = currentSession.list.map((p, i) => 
                `${i === currentSession.currentTurn ? "➡️" : "🔹"} **${p.score}** : ${p.name}`
            ).join("\n");

            await interaction.reply(`🛡️ **Ordre : ${activeSessionName} (${currentSession.sortDescending ? "Désc." : "Asc."})**\n${list}`);
            break;
        }

        case "edit": {
            const targetName = interaction.options.getString('cible');
            const newScore = interaction.options.getInteger('score');
            const newName = interaction.options.getString('nouveau-nom');

            // Recherche du combattant dans la session active
            const combatant = currentSession.list.find(c => c.name.toLowerCase() === targetName.toLowerCase());

            if (!combatant) {
                return interaction.reply({ 
                    content: `❌ Le combattant **"${targetName}"** n'existe pas dans la session **"${activeSessionName}"**.`, 
                    ephemeral: true 
                });
            }

            // Mise à jour des valeurs si fournies
            if (newScore !== null) combatant.score = newScore;
            if (newName) combatant.name = newName;

            // On trie à nouveau car le score a pu changer l'ordre
            sortAndTrack(currentSession);
            storage.save(db);

            await interaction.reply(`✅ **${targetName}** a été mis à jour dans **"${activeSessionName}"**.`);
            break;
        }

        case "remove": {
            const targetName = interaction.options.getString('cible');
            const index = currentSession.list.findIndex(c => c.name.toLowerCase() === targetName.toLowerCase());

            if (index === -1) {
                return interaction.reply({ 
                    content: `❌ **${targetName}** est introuvable dans la session active.`, 
                    ephemeral: true 
                });
            }

            // Suppression du combattant
            currentSession.list.splice(index, 1);

            // Ajustement du tour actuel
            if (currentSession.list.length === 0) {
                currentSession.currentTurn = 0;
            } else {
                // Si on supprime quelqu'un qui jouait avant ou pendant le tour actuel, 
                // on recule le pointeur pour ne pas sauter le joueur suivant.
                if (index <= currentSession.currentTurn && currentSession.currentTurn > 0) {
                    currentSession.currentTurn--;
                }
                // Sécurité pour ne pas dépasser la nouvelle taille de la liste
                currentSession.currentTurn = currentSession.currentTurn % currentSession.list.length;
            }

            storage.save(db);
            await interaction.reply(`💀 **${targetName}** a été retiré du combat **"${activeSessionName}"**.`);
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
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { PermissionFlagsBits } = require("discord.js");

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

module.exports = {
    // Inchangé, génère toujours un ID aléatoire
    generateID: () => Math.random().toString(36).substring(2, 9),

    // Inchangé, mais assure-toi que le dossier 'uploads' existe bien à la racine
    async downloadImage(url, fileName) {
        const uploadDir = path.join(__dirname, "../../uploads");
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        const filePath = path.join(uploadDir, fileName);
        const writer = fs.createWriteStream(filePath);
        
        const response = await axios({ url, method: 'GET', responseType: 'stream' });
        response.data.pipe(writer);
        
        return new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
    },

    /**
     * Vérifie si un utilisateur a le droit de modifier/supprimer une entrée
     * Adapté pour Discord.js v14
     */
    canModify(interaction, entry, settings) {
        const userId = interaction.user.id;
        const member = interaction.member;

        // 1. L'auteur original a toujours le droit
        if (entry.authorId === userId) return true;

        // 2. Les admins du Wiki (configurés via /wiki admin add)
        if (settings.admins?.users?.includes(userId)) return true;

        // 3. Vérification des rôles admins du Wiki
        if (settings.admins?.roles?.some(roleId => member.roles.cache.has(roleId))) return true;

        // 4. Permissions Discord : Administrateur ou Propriétaire du serveur
        // PermissionFlagsBits.ManageGuild correspond à "Gérer le serveur"
        if (member.permissions.has(PermissionFlagsBits.ManageGuild) || userId === interaction.guild.ownerId) {
            return true;
        }

        return false;
    },

    /**
     * Trie la liste d'initiative et garde le curseur sur le joueur actuel
     */
    sortAndTrack(initData) {
        if (!initData.list || initData.list.length === 0) return;

        // On mémorise le nom du joueur dont c'est le tour avant le tri
        const currentPlayer = initData.list[initData.currentTurn];
        const currentPlayerName = currentPlayer ? currentPlayer.name : null;

        // Tri (croissant ou décroissant)
        initData.list.sort((a, b) => {
            return initData.sortDescending ? b.score - a.score : a.score - b.score;
        });

        // On replace l'index currentTurn sur le bon joueur après le tri
        if (currentPlayerName) {
            const newIndex = initData.list.findIndex(p => p.name === currentPlayerName);
            initData.currentTurn = newIndex !== -1 ? newIndex : 0;
        }
    }
};
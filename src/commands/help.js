const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    const category = interaction.options.getString('categorie');

    // --- 1. DÉS CLASSIQUES & MACROS ---
    const diceDetailed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("🎲 Système de Dés & Macros")
        .setDescription("Aubalyss utilise un moteur mathématique complet (`mathjs`).")
        .addFields(
            { name: "🎲 Lancers de base", value: "• **/roll** `[formule]` : (ex: `1d20+5`, `(1d8+2)*2`).\n• **/r** : Raccourci pour un jet rapide.\n• `1d10!` : **Dés explosifs**." },
            { name: "💾 Macros", value: "• **/macro add** `[nom] [formule]` : Crée un raccourci.\n• **/macro list** : Affiche tes macros.\n• **/macro del** `[nom]` : Supprime une macro." }
        );

    // --- 2. DÉS PERSONNALISÉS (IMAGES) ---
    const customDiceDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("🎨 Dés Personnalisés (Narratifs)")
        .setDescription("Créez vos propres dés avec des images pour des systèmes narratifs (ex: Fate, Star Wars, Genesys).")
        .addFields(
            { name: "🚩 Initialisation", value: "• **/custom-dice create** `[nom] [total_faces]` : Crée la structure d'un dé.\n• **/custom-dice list** : Affiche votre inventaire de dés." },
            { name: "🎨 Configuration", value: "• **/custom-dice add-face** `[nom] [image] [quantite]` : Ajoute un symbole à une ou plusieurs faces.\n• **/custom-dice edit-face** : Modifie le nom ou le poids (quantité) d'une face existante." },
            { name: "🎲 Utilisation", value: "• **/custom-dice roll** `[nom]` : Lance le dé (le dé doit être complet : toutes les faces remplies)." },
            { name: "⚙️ Gestion", value: "• **/custom-dice edit-dice** : Change le nombre total de faces.\n• **/custom-dice delete-face** : Retire un symbole du dé.\n• **/custom-dice delete-dice** : Supprime définitivement un dé." }
        );

    // --- 3. CAMPAIGN ---
    const campaignDetailed = new EmbedBuilder()
    .setColor(0x9B59B6)
    .setTitle("🗺️ Gestion des Campagnes")
    .setDescription("Gère plusieurs univers de jeu et assure le suivi de tes sessions.")
    .addFields(
        { 
            name: "🚩 Administration", 
            value: "• **/campaign create** : Crée une campagne.\n• **/campaign settings** : Change le système (D20/Roll Under) ou la visibilité.\n• **/campaign switch** : Change l'univers actif." 
        },
        { 
            name: "🤝 Accès & Visibilité", 
            value: "• **/campaign list** : Liste toutes les campagnes.\n• **/campaign grant** : Partage les droits d'édition ou de lecture." 
        },
        { 
            name: "📖 Journal & Progression", 
            value: "• **/campaign journal-add** : Note un événement marquant dans les chroniques.\n• **/campaign journal-list** : Relis les dernières entrées du journal.\n• **/campaign xp-grant** : Distribue de l'expérience à un joueur ou à tout le groupe." 
        }
    );

    // --- 4. CHARACTER ---
    const charDetailed = new EmbedBuilder()
    .setColor(0x2ECC71)
    .setTitle("👤 Fiches de Personnages")
    .setDescription("Tes personnages sont liés à la campagne active.")
    .addFields(
        { 
            name: "📝 Création & Progression", 
            value: "• **/char create** : Crée ta fiche avec un portrait.\n• **/char show** : Affiche tes statistiques, ta bio et ton **XP**.\n• **/char edit-bio** : Modifie ton histoire (publique) et tes secrets (privés)." 
        },
        { 
            name: "🎲 Jeu & Jet de dés", 
            value: "• **/char roll** `[stat]` : Jet via tes **stats** ou tes **macros** (+ bonus/malus).\n• **/char set-stat** : Modifie manuellement une valeur statistique.\n• **/char token-add / token-remove** : Gère tes jetons de ressource." 
        },
        { 
            name: "⚙️ Gestion & Visibilité", 
            value: "• **/char switch** : Change ton personnage actif.\n• **/char visibility-edit** : Rend ta fiche Publique ou Privée.\n• **/char grant** : Donne accès à ta fiche à un autre utilisateur." 
        }
    );

    // --- 5. INITIATIVE ---
    const initDetailed = new EmbedBuilder()
    .setColor(0xE74C3C)
    .setTitle("⚔️ Gestion de l'Initiative")
    .addFields(
        { 
            name: "🚩 Préparation & Modifs", 
            value: "• **/init add** `[score] [nom]` : Ajoute un combattant.\n" +
                   "• **/init edit** `[cible]` : Modifie le score ou le nom d'un combattant.\n" +
                   "• **/init remove** `[cible]` : Supprime un combattant spécifique.\n" +
                   "• **/init sort** : Change l'ordre (Décroissant/Croissant)." 
        },
        { 
            name: "🔄 Déroulement", 
            value: "• **/init show** : Affiche la timeline du combat actif.\n" +
                   "• **/init next** : Passe au tour suivant.\n" +
                   "• **/init clear** : Vide toute la liste actuelle." 
        }
    );

    // --- 6. CODEX (WIKI) ---
    const wikiDetailed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle("📜 Le Codex (Wiki)")
        .addFields(
            { name: "🔍 Consultation", value: "• **/wiki search** : Affiche une fiche.\n• **/wiki list** : Index du savoir." },
            { name: "✍️ Edition", value: "• **/wiki add / edit / upload** : Gère le contenu du Codex." }
        );

    // --- 7. LIVRE D'OR (QUOTES) ---
    const quoteDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("📖 Livre d'Or")
        .addFields(
            { name: "🎲 Consultation", value: "• **/quote random** : Une pépite au hasard.\n• **/quote list** : Liste des citations." },
            { name: "✍️ Gestion", value: "• **/quote add / edit / delete** : Gère les citations." }
        );

    // --- 8. BIRTHDAYS ---
    const bdayDetailed = new EmbedBuilder()
    .setColor(0xFF69B4)
    .setTitle("🎂 Module Anniversaires")
    .setDescription("Ne ratez plus jamais l'occasion de fêter vos héros !")
    .addFields(
        { 
            name: "🎁 Pour les membres", 
            value: "• **/birthday set/edit** : Enregistre ou modifie ta date (JJ MM AAAA).\n" +
                   "• **/birthday list** : Affiche les prochains anniversaires à fêter.\n" +
                   "• **/birthday remove** : Retire tes données de la mémoire du bot." 
        },
        { 
            name: "🛠️ Pour les admins", 
            value: "• **/birthday setup-channel** : Définit le salon des annonces.\n" +
                   "• **/birthday setup-time** : Règle l'heure de l'annonce (ex: `10:00`).\n" +
                   "• **/birthday setup-role** : Définit le rôle temporaire offert pour la journée." 
        }
    );

    // --- 9. ADMINISTRATION ---
    const adminDetailed = new EmbedBuilder()
        .setColor(0x95A5A6)
        .setTitle("🛠️ Administration")
        .addFields(
            { name: "📜 Réglages", value: "• **/wiki setchannel** | **/quote channel** | **/campaign settings**" }
        );

    const helpEmbeds = {
        dice: diceDetailed,
        'custom-dice': customDiceDetailed,
        campaign: campaignDetailed,
        char: charDetailed,
        init: initDetailed,
        wiki: wikiDetailed,
        quote: quoteDetailed,
        birthday: bdayDetailed,
        admin: adminDetailed
    };

    // --- AFFICHAGE ---
    if (category && helpEmbeds[category]) {
        return await interaction.reply({ 
            embeds: [helpEmbeds[category]], 
            flags: [MessageFlags.Ephemeral] 
        });
    }

    const mainEmbed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setAuthor({ name: "Aubalyss - Aide Globale", iconURL: interaction.client.user.displayAvatarURL() })
        .setDescription("Utilise `/help [categorie]` pour obtenir les détails d'un module.")
        .addFields(
            { name: "🎲 Dés", value: "Rolls & Macros", inline: true },
            { name: "🎨 Dés Custom", value: "Dés narratifs", inline: true },
            { name: "🗺️ Campagnes", value: "Univers & Règles", inline: true },
            { name: "👤 Persos", value: "Fiches & Stats", inline: true },
            { name: "⚔️ Initiative", value: "Combat", inline: true },
            { name: "📜 Codex", value: "Wiki Lore", inline: true },
            { name: "📖 Livre d'Or", value: "Citations", inline: true },
            { name: "🎂 Anniv'", value: "Birthday", inline: true },
            { name: "🛠️ Admin", value: "Configuration", inline: true }
        )
        .setFooter({ text: "Aubalyss Bot • Système de JdR privé" });

    await interaction.reply({ 
        embeds: [mainEmbed], 
        flags: [MessageFlags.Ephemeral] 
    });
};
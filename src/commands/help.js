const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    const category = interaction.options.getString('category');
    const isPublic = interaction.options.getBoolean('public') || false;
    const responseFlags = isPublic ? [] : [MessageFlags.Ephemeral];

    // --- 1. DÉS CLASSIQUES & MACROS ---
    const diceDetailed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("🎲 Système de Dés & Macros")
        .setDescription("Aubalyss utilise un moteur mathématique complet (`mathjs`).")
        .addFields(
            { name: "🎲 Lancers de base", value: "• **/roll** `[formula]` : (ex: `1d20+5`, `(1d8+2)*2`).\n• **/r** : Raccourci pour un jet rapide.\n• `1d10!` : **Dés explosifs**." },
            { name: "💾 Macros", value: "• **/macro add** `[name] [formula]` : Crée un raccourci.\n• **/macro list** : Affiche tes macros.\n• **/macro del** `[name]` : Supprime une macro." }
        );

    // --- 2. DÉS PERSONNALISÉS (IMAGES) ---
    const customDiceDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("🎨 Dés Personnalisés (Narratifs)")
        .setDescription("Créez vos propres dés avec des images pour vos systèmes narratifs.")
        .addFields(
            { 
                name: "🚩 Structure & Inventaire", 
                value: "• **/custom-dice create** `[die_name] [total_faces]` : Initialise un dé.\n" +
                    "• **/custom-dice list** : Affiche ton inventaire de dés.\n" +
                    "• **/custom-dice edit-dice** `[die_name] [total]` : Modifie la capacité max." 
            },
            { 
                name: "🎨 Configuration des Faces", 
                value: "• **/custom-dice add-face** `[die_name] [image] [weight]` : Ajoute un symbole.\n" +
                    "• **/custom-dice edit-face** : Modifie le nom ou le poids (`weight`) d'une face.\n" +
                    "• **/custom-dice delete-face** : Retire une face spécifique via son ID." 
            },
            { 
                name: "🎲 Lancement & Nettoyage", 
                value: "• **/custom-dice roll** `[die_name] [quantity]` : Lance un ou plusieurs dés.\n" +
                    "• **/custom-dice delete-dice** : Supprime définitivement un dé." 
            }
        );

    // --- 3. CAMPAIGN ---
    const campaignDetailed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle("🗺️ Gestion des Campagnes")
        .setDescription("Gère plusieurs univers de jeu et assure le suivi de tes sessions.")
        .addFields(
            { name: "🚩 Administration", value: "• **/campaign create** `[name] [system]` : Crée une campagne.\n• **/campaign settings** : Change le système ou la visibilité.\n• **/campaign switch** `[name]` : Change l'univers actif." },
            { name: "📖 Journal & Progression", value: "• **/campaign journal-add** `[entry]` : Note un récit d'aventure.\n• **/campaign xp-grant** `[amount] [player]` : Distribue de l'expérience." }
        );

    // --- 4. CHARACTER ---
    const charDetailed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("👤 Fiches de Personnages")
        .setDescription("Tes personnages sont liés à la campagne active.")
        .addFields(
            { name: "📝 Gestion de fiche", value: "• **/char create** `[name] [portrait]` : Crée ta fiche.\n• **/char show** `[character]` : Affiche stats et bio.\n• **/char switch** `[id]` : Change ton personnage actif." },
            { name: "🎲 Jeu & Stats", value: "• **/char roll** `[stat]` : Jet de dé basé sur tes statistiques.\n• **/char set-stat** `[name] [value]` : Modifie une valeur de ta fiche.\n• **/char token-add** : Gère tes jetons de ressource." },
            { name: "⚙️ Configuration", value: "• **/char settings-override** : Personnalise les règles pour ce perso.\n• **/char visibility-edit** : Change la confidentialité (Public/Privé)." }
        );

    // --- 5. INITIATIVE ---
    const initDetailed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle("⚔️ Gestion de l'Initiative")
        .setDescription("Aubalyss gère plusieurs combats en parallèle (multi-sessions).")
        .addFields(
            {
                name: "📂 Sessions", 
                value: "• **/init create** `[name]` : Nouveau combat.\n" +
                       "• **/init switch** `[name]` : Change de combat actif.\n" +
                       "• **/init delete-session** `[name]` : Supprime un combat." 
            },
            { 
                name: "🚩 Combat", 
                value: "• **/init add** `[score] [name]` : Ajoute un combattant.\n" +
                       "• **/init edit** `[target]` : Modifie un participant.\n" +
                       "• **/init sort** `[order]` : Change l'ordre de tri (Asc/Desc)." 
            },
            { 
                name: "🔄 Tour par tour", 
                value: "• **/init show** : Affiche la timeline.\n" +
                       "• **/init next** : Passe au tour suivant." 
            }
        );

    // --- 6. CODEX (WIKI) ---
    const wikiDetailed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle("📜 Le Codex (Wiki)")
        .setDescription("Le savoir partagé de ton univers.")
        .addFields(
            { 
                name: "🔍 Consultation", 
                value: "• **/wiki search** `[id]` : Consulte une fiche précise.\n" +
                    "• **/wiki list** : Affiche l'index du savoir." 
            },
            { 
                name: "✍️ Rédaction", 
                value: "• **/wiki add** `[title] [fields]` : Crée une entrée.\n" +
                    "• **/wiki upload** `[id] [file]` : Ajoute un média (image/son).\n" +
                    "• **/wiki remove-file** `[id] [disk_name]` : Supprime un média." 
            },
            { 
                name: "🛠️ Admin", 
                value: "• **/wiki setchannel** `[channel]` : Salon des nouveautés.\n" +
                    "• **/wiki admin-add** `[user]` : Délègue les droits d'édition." 
            }
        );

    // --- 7. LIVRE D'OR (QUOTES) ---
    const quoteDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("📖 Livre d'Or")
        .addFields(
            { 
                name: "🎲 Consultation", 
                value: "• **/quote random** : Une pépite au hasard.\n" +
                       "• **/quote list** : Liste toutes les citations.\n" +
                       "• **/quote getbyid** `[id]` : Recherche par ID unique." 
        },
        { 
            name: "✍️ Gestion", 
            value: "• **/quote add** `[user] [text]` : Ajoute une citation.\n" +
                   "• **/quote edit** `[id]` : Modifie une citation existante.\n" +
                   "• **/quote reaction** `[emoji]` : Change l'emoji de sauvegarde." 
            }
        );

    // --- 8. BIRTHDAYS ---
    const bdayDetailed = new EmbedBuilder()
        .setColor(0xFF69B4)
        .setTitle("🎂 Module Anniversaires")
        .addFields(
            { 
                name: "🎁 Utilisateurs", 
                value: "• **/birthday set** `[day] [month] [year]` : Enregistre ta date.\n" +
                       "• **/birthday remove** : Retire ton anniversaire." 
            },
            { 
                name: "📅 Admin", 
                value: "• **/birthday list** `[public]` : Affiche le calendrier.\n" +
                       "• **/birthday setup-time** `[hour] [minute]` : Heure des vœux.\n" +
                       "• **/birthday setup-channel** `[channel]` : Salon des vœux." 
            }
        );

    // --- 9. ADMINISTRATION ---
    const adminDetailed = new EmbedBuilder()
        .setColor(0x95A5A6)
        .setTitle("🛠️ Administration & Configuration")
        .setDescription("Réglages globaux pour les administrateurs du serveur.")
        .addFields(
            { 
                name: "📢 Notifications", 
                value: "• **/wiki setchannel** | **/quote channel** | **/birthday setup-channel**" 
            },
            { 
                name: "⚙️ Système", 
                value: "• **/birthday setup-time** : Heure de l'annonce.\n" +
                    "• **/wiki admin-add** : Modérateurs du Codex.\n" +
                    "• **/campaign settings** : Règles globales de l'univers." 
            }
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

    // --- AFFICHAGE FINAL ---
    let finalEmbed;
    
    // Si une catégorie est demandée et qu'elle existe
    if (category && helpEmbeds[category]) {
        finalEmbed = helpEmbeds[category];
    } else {
        // Sécurisation de l'URL de l'avatar du bot
        const botAvatar = interaction.client.user.displayAvatarURL({ forceStatic: true });

        finalEmbed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setAuthor({ name: "Aubalyss - Aide Globale", iconURL: botAvatar })
            .setDescription(category 
                ? `❌ La catégorie \`${category}\` n'existe pas. Voici la liste des modules valides :` 
                : "Utilise `/help [category]` pour obtenir les détails d'un module."
            )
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
    }

    await interaction.reply({ 
        embeds: [finalEmbed], 
        flags: responseFlags 
    });
};
const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    // Harmonisation : 'categorie' est devenu 'category'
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
        .setDescription("Gère tes univers de jeu, définis les règles et assure le suivi de tes sessions.")
        .addFields(
            { 
                name: "🚩 Administration & Contextes", 
                value: "• **/campaign create** `[name] [system] [dice]` : Initialise un nouvel univers.\n" +
                    "• **/campaign list** : Affiche toutes les sessions du serveur.\n" +
                    "• **/campaign show** `[name]` : Détails complets (MJ, règles, joueurs, XP).\n" +
                    "• **/campaign switch** `[name]` : Change la campagne active par défaut.\n" +
                    "• **/campaign settings** : Modifie le système de jeu ou la visibilité." 
            },
            { 
                name: "📖 Chroniques (Journal)", 
                value: "• **/campaign journal-add** `[entry]` : Ajoute un résumé de séance ou un fait marquant.\n" +
                    "• **/campaign journal-list** : Affiche les 5 dernières entrées du journal d'aventure." 
            },
            { 
                name: "✨ Progression & Accès", 
                value: "• **/campaign xp-grant** `[amount] [player]` : Distribue de l'expérience au groupe ou à un joueur.\n" +
                    "• **/campaign grant** `[user] [role]` : Donne des droits d'édition ou de visite sur la campagne.\n" +
                    "• **/campaign delete** `[name] [confirm]` : Supprime définitivement une session (action irréversible)." 
            }
        )
        .setFooter({ text: "Rappel : Le système de jeu choisi ici s'applique par défaut à tous les personnages de la session." });

    // --- 4. CHARACTER ---
    const charDetailed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("👤 Fiches de Personnages")
        .setDescription("Gère tes héros, leurs statistiques et leurs ressources à travers toutes les campagnes.")
        .addFields(
            { 
                name: "📝 Création & Navigation", 
                value: "• **/char create** `[name] [campaign] [portrait]` : Crée un personnage dans une session spécifique.\n" +
                    "• **/char list** `[campaign]` : Liste les personnages d'une session (active par défaut).\n" +
                    "• **/char switch** `[character]` : Définit ton personnage actif et bascule le contexte de campagne." 
            },
            { 
                name: "📊 Statistiques & Vitalité", 
                value: "• **/char set-stat** `[name] [value] [character]` : Ajoute ou modifie une statistique.\n" +
                    "• **/char remove-stat** `[character] [name]` : Supprime définitivement une statistique.\n" +
                    "• **/char set-vital** `[character] [name] [value]` : Gère tes barres (ex: HP `20/20`).\n" +
                    "• **/char remove-vital** `[character] [name]` : Supprime une ressource vitale." 
            },
            { 
                name: "🎲 Jeu & Lore", 
                value: "• **/char roll** `[stat] [bonus] [malus]` : Effectue un jet basé sur ton système de règles.\n" +
                    "• **/char show** `[character] [player] [hidden]` : Affiche la fiche complète (Bio, Vitals, Stats).\n" +
                    "• **/char edit-bio** `[character]` : Ouvre un formulaire pour modifier tes récits et notes privées.\n" +
                    "• **/char token-add/remove** : Ajoute ou dépense tes jetons de jeu." 
            },
            { 
                name: "⚙️ Administration & Accès", 
                value: "• **/char visibility-edit** : Bascule ta fiche entre Public et Privé.\n" +
                    "• **/char visibility-grant** : Partage l'accès à ta fiche avec un autre joueur ou éditeur.\n" +
                    "• **/char settings-override** : Force un système de dés spécifique (D20, Roll Under, etc.) pour ce perso.\n" +
                    "• **/char delete** : Supprime définitivement ton personnage." 
            }
        )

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

    // --- 9. INTERACTIONS ---
    const interactDetailed = new EmbedBuilder()
        .setColor(0xFF69B4)
        .setTitle("🎭 Interactions Amusantes & RP")
        .setDescription("Exprimez les émotions ou les actions de vos personnages avec des GIFs animés.")
        .addFields(
            {
                name: "🎬 Commande unique",
                value: "• **/interagir** `[action] [cible]` : Déclenche une animation dans le salon actuel avec une phrase aléatoire personnalisée."
            },
            {
                name: "🌸 Liste des humeurs disponibles",
            }
        )

    // --- 10. ADMINISTRATION ---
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
        interact: interactDetailed,
        admin: adminDetailed
    };

    // --- AFFICHAGE FINAL ---
    const finalEmbed = (category && helpEmbeds[category]) ? helpEmbeds[category] : new EmbedBuilder()
        .setColor(0x5865F2)
        .setAuthor({ name: "Aubalyss - Aide Globale", iconURL: interaction.client.user.displayAvatarURL() })
        .setDescription("Utilise `/help [category]` pour obtenir les détails d'un module.")
        .addFields(
            { name: "🎲 Dés", value: "Rolls & Macros", inline: true },
            { name: "🎨 Dés Custom", value: "Dés narratifs", inline: true },
            { name: "🗺️ Campagnes", value: "Univers & Règles", inline: true },
            { name: "👤 Persos", value: "Fiches & Stats", inline: true },
            { name: "⚔️ Initiative", value: "Combat", inline: true },
            { name: "📜 Codex", value: "Wiki Lore", inline: true },
            { name: "📖 Livre d'Or", value: "Citations", inline: true },
            { name: "🎂 Anniv'", value: "Birthday", inline: true },
            { name: "🎭 Actions RP", value: "Interactions", inline: true },
            { name: "🛠️ Admin", value: "Configuration", inline: true }
        )
        .setFooter({ text: "Aubalyss Bot • Système de JdR privé" });

    await interaction.reply({ 
        embeds: [finalEmbed], 
        flags: responseFlags 
    });
};
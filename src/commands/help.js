const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    const category = interaction.options.getString('categorie');
    // On récupère le choix de l'utilisateur (par défaut : éphémère)
    const isPublic = interaction.options.getBoolean('public') || false;
    const responseFlags = isPublic ? [] : [MessageFlags.Ephemeral];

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
            { 
                name: "🚩 Structure & Inventaire", 
                value: "• **/custom-dice create** `[nom] [faces]` : Définit la capacité totale du dé.\n" +
                    "• **/custom-dice list** : Affiche tous vos dés et le détail de leurs faces.\n" +
                    "• **/custom-dice edit-dice** `[nom] [total]` : Modifie le nombre de faces max." 
            },
            { 
                name: "🎨 Configuration des Faces", 
                value: "• **/custom-dice add-face** `[nom] [image] [quantite]` : Ajoute un symbole sur X faces.\n" +
                    "• **/custom-dice edit-face** : Modifie le nom ou la pondération (xN) d'une face.\n" +
                    "• **/custom-dice delete-face** : Retire un symbole spécifique du dé." 
            },
            { 
                name: "🎲 Lancement & Nettoyage", 
                value: "• **/custom-dice roll** `[nom] [quantite]` : Lance un ou plusieurs dés (max 10).\n" +
                    "• **/custom-dice delete-dice** : Supprime définitivement un dé de la besace." 
            }
        );

    // --- 3. CAMPAIGN ---
    const campaignDetailed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle("🗺️ Gestion des Campagnes")
        .setDescription("Gère plusieurs univers de jeu et assure le suivi de tes sessions.")
        .addFields(
            { name: "🚩 Administration", value: "• **/campaign create** : Crée une campagne.\n• **/campaign settings** : Change le système ou la visibilité.\n• **/campaign switch** : Change l'univers actif." },
            { name: "📖 Journal & Progression", value: "• **/campaign journal-add** : Note un événement marquant.\n• **/campaign xp-grant** : Distribue de l'expérience." }
        );

    // --- 4. CHARACTER ---
    const charDetailed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("👤 Fiches de Personnages")
        .setDescription("Tes personnages sont liés à la campagne active.")
        .addFields(
            { name: "📝 Création", value: "• **/char create** : Crée ta fiche.\n• **/char show** : Affiche stats et bio." },
            { name: "🎲 Jeu", value: "• **/char roll** `[stat]` : Jet via stats ou macros.\n• **/char token-add** : Gère tes jetons." }
        );

    // --- 5. INITIATIVE ---
    const initDetailed = new EmbedBuilder()
    .setColor(0xE74C3C)
    .setTitle("⚔️ Gestion de l'Initiative")
    .setDescription("Aubalyss gère plusieurs sessions de combat en parallèle. Idéal pour préparer vos rencontres à l'avance !")
    .addFields(
        {
            name: "📂 Gestion des Sessions", 
            value: "• **/init create** `[nom]` : Crée et active un nouveau combat.\n" +
                   "• **/init switch** `[nom]` : Change de combat actif.\n" +
                   "• **/init delete-session** `[nom]` : Supprime une session de la mémoire." 
        },
        { 
            name: "🚩 Préparation du Combat", 
            value: "• **/init add** `[score] [nom]` : Ajoute un combattant à la liste.\n" +
                   "• **/init edit** `[cible]` : Modifie le score ou le nom d'un participant.\n" +
                   "• **/init remove** `[cible]` : Retire définitivement un combattant.\n" +
                   "• **/init clear** : Vide la liste du combat actuel." 
        },
        { 
            name: "🔄 Déroulement", 
            value: "• **/init show** : Affiche l'ordre de passage et le tour actuel.\n" +
                   "• **/init next** : Passe la main au combattant suivant (boucle automatique)." 
        }
    );

    // --- 6. CODEX (WIKI) ---
    const wikiDetailed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle("📜 Le Codex (Wiki)")
        .setDescription("Le savoir partagé de votre univers. Gérez des fiches détaillées avec textes et médias.")
        .addFields(
            { 
                name: "🔍 Consultation", 
                value: "• **/wiki search** `[id]` : Affiche une fiche complète avec ses médias.\n" +
                    "• **/wiki list** : Affiche l'index de toutes les entrées du Codex." 
            },
            { 
                name: "✍️ Rédaction & Médias", 
                value: "• **/wiki add** `[titre] [champs]` : Crée une fiche (format `clé: \"valeur\"`).\n" +
                    "• **/wiki upload** `[id] [fichier]` : Ajoute une image, un son ou un document.\n" +
                    "• **/wiki remove-file** `[id] [nom]` : Supprime un fichier spécifique d'une fiche." 
            },
            { 
                name: "🛠️ Administration", 
                value: "• **/wiki setchannel** : Configure le salon des annonces de nouveautés.\n" +
                    "• **/wiki admin add/remove** : Gère les membres autorisés à éditer le Codex.\n" +
                    "• **/wiki remove** `[id]` : Supprime définitivement une fiche et tous ses fichiers." 
            }
        )

    // --- 7. LIVRE D'OR (QUOTES) ---
    const quoteDetailed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle("📖 Livre d'Or")
    .addFields(
        { 
            name: "🎲 Consultation", 
            value: "• **/quote random** : Une pépite au hasard.\n" +
                   "• **/quote list** : Liste toutes les citations.\n" +
                   "• **/quote getbyid** `[id]` : Cherche une pépite précise.\n" +
                   "• **/quote getbyuser** `[user]` : Toutes les pépites d'un membre." 
        },
        { 
            name: "✍️ Gestion & Admin", 
            value: "• **/quote add** : Ajoute manuellement une citation.\n" +
                   "• **/quote edit/delete** : Modifie ou retire une archive.\n" +
                   "• **/quote reaction** : Change l'emoji de sauvegarde automatique.\n" +
                   "• **/quote channel** : Configure le salon des annonces." 
        }
    );

    // --- 8. BIRTHDAYS ---
    const bdayDetailed = new EmbedBuilder()
    .setColor(0xFF69B4)
    .setTitle("🎂 Module Anniversaires")
    .addFields(
        { 
            name: "🎁 Pour les membres", 
            value: "• **/birthday set** : Enregistre ta date (JJ MM AAAA).\n" +
                   "• **/birthday edit** : Modifie tes informations.\n" +
                   "• **/birthday remove** : Supprime ton anniversaire." 
        },
        { 
            name: "📅 Calendrier & Setup", 
            value: "• **/birthday list** : Affiche les prochains anniversaires (Âge futur inclus).\n" +
                   "• **/birthday setup-time** : Règle l'heure de l'annonce.\n" +
                   "• **/birthday setup-channel** : Salon des vœux.\n" +
                   "• **/birthday setup-role** : Rôle honorifique du jour." 
        }
    );

    // --- 9. ADMINISTRATION & CONFIGURATION ---
    const adminDetailed = new EmbedBuilder()
        .setColor(0x95A5A6)
        .setTitle("🛠️ Administration & Configuration")
        .setDescription("Commandes réservées aux administrateurs pour configurer le comportement d'Aubalyss sur ce serveur.")
        .addFields(
            { 
                name: "📢 Salons de Notifications", 
                value: "Définit où le bot doit envoyer ses annonces automatiques :\n" +
                    "• **/wiki setchannel** : Annonce des nouvelles fiches de lore.\n" +
                    "• **/quote channel** : Publication des nouvelles citations du Livre d'Or.\n" +
                    "• **/birthday setup-channel** : Diffusion des vœux d'anniversaire." 
            },
            { 
                name: "⚙️ Paramètres du Serveur", 
                value: "• **/birthday setup-time** : Règle l'heure précise des vœux (ex: `10:00`).\n" +
                    "• **/birthday setup-role** : Définit le rôle temporaire offert aux fêtés.\n" +
                    "• **/wiki admin add/remove** : Gère qui peut modifier le Codex en dehors des admins.\n" +
                    "• **/campaign settings** : Modifie le système de jeu ou la visibilité de la campagne active." 
            }
        )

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
    const finalEmbed = (category && helpEmbeds[category]) ? helpEmbeds[category] : new EmbedBuilder()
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
        embeds: [finalEmbed], 
        flags: responseFlags 
    });
};
const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    const category = interaction.options.getString('categorie');

    // --- DÉS & MACROS ---
    const diceDetailed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("🎲 Système de Dés & Macros")
        .setDescription("Aubalyss utilise un moteur mathématique complet (`mathjs`).")
        .addFields(
            { name: "🎲 Lancers de base", value: "• **/roll** `[formule]` : (ex: `1d20+5`, `(1d8+2)*2`).\n• **/r** : Raccourci pour un jet rapide.\n• `1d10!` : **Dés explosifs** (se relance au score max)." },
            { name: "⚖️ Avantage & Tests", value: "• `adv` / `dis` : Avantage ou désavantage.\n• `>=`, `<=`, `==` : Test de réussite (ex: `1d20 >= 15`).\n• `;` : Sépare plusieurs jets (ex: `1d20+2 ; 1d8+2`)." },
            { name: "💾 Macros (Raccourcis)", value: "• **/macro add** `[nom] [formule]` : Crée une macro.\n• **/macro list** : Affiche tes macros personnelles.\n• **/macro del** `[nom]` : Supprime une macro." },
            { name: "🎨 Couleurs", value: "🟢 Succès | 🔴 Échec | 🟡 Mixte | 🔵 Simple" }
        );

    // --- DÉS CUSTOMISÉS ---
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
    
    // --- CAMPAIGN ---
    const campaignDetailed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle("🗺️ Gestion des Campagnes")
        .setDescription("Permet de gérer plusieurs univers de jeu sur le même serveur.")
        .addFields(
            { name: "🚩 Administration", value: "• **/campaign create** : Crée une nouvelle campagne et ses règles.\n• **/campaign settings** : Change le système (D20/Roll Under) ou la visibilité.\n• **/campaign switch** : Change l'univers actif du serveur." },
            { name: "🤝 Accès & Visibilité", value: "• **/campaign list** : Liste toutes les campagnes du serveur.\n• **/campaign grant** : Donne des droits d'édition ou de lecture à un autre joueur.\n• **/campaign delete** : Supprime une campagne et toutes ses fiches." }
        );

    // --- 3. CHARACTER (Fiches de perso) ---
    const charDetailed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("👤 Fiches de Personnages")
        .setDescription("Ton personnage est lié à la campagne active.")
        .addFields(
            { name: "📝 Création & Bio", value: "• **/char create** : Crée ta fiche avec un portrait.\n• **/char edit-bio** : Ouvre un formulaire pour ton histoire (publique) et tes secrets (privés).\n• **/char show** : Affiche ta fiche ou celle d'un autre joueur." },
            { name: "🎲 Jeu & Stats", value: "• **/char roll** `[stat] [bonus/malus]` : Lance un dé basé sur ta fiche avec modificateurs.\n• **/char set-stat** : Définit une valeur (ex: `Force: 15`).\n• **/char tokenadd/tokenremove** : Gère tes jetons de destin/inspiration." },
            { name: "⚙️ Gestion", value: "• **/char switch** : Change ton personnage actif.\n• **/char settings** : Définit ta fiche comme 'Public' ou 'Private'.\n• **/char grant** : Partage ta fiche avec un éditeur ou un visiteur." }
        );

    // --- INITIATIVE ---
    const initDetailed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle("⚔️ Gestion de l'Initiative")
        .addFields(
            { name: "🚩 Préparation", value: "• **/init add** `[score] [nom]` : Ajoute un combattant.\n• **/init sort** `[desc/asc]` : Change l'ordre (Décroissant/Croissant)." },
            { name: "🔄 Déroulement", value: "• **/init show** : Affiche la timeline du combat.\n• **/init next** : Passe au tour du personnage suivant." },
            { name: "⏹️ Fin de combat", value: "• **/init clear** : Réinitialise et vide la liste d'initiative." }
        );

    // --- CODEX (WIKI) ---
    const wikiDetailed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle("📜 Le Codex (Wiki)")
        .addFields(
            { name: "🔍 Consultation", value: "• **/wiki search** `[ID]` : Affiche une fiche (autocomplétion).\n• **/wiki list** : Affiche l'index de toutes les fiches." },
            { name: "✍️ Rédaction", value: "• **/wiki add** `[titre] [champs]` : Crée une fiche.\n• **/wiki edit** `[ID] [champs]` : Modifie une fiche existante.\n• **/wiki remove** `[ID]` : Supprime une entrée." }
        )
        .setFooter({ text: "Format des champs : clé:\"valeur\" (ex: race:\"Elfe\")" });

    // --- LIVRE D'OR (QUOTES) ---
    const quoteDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("📖 Livre d'Or")
        .addFields(
            { name: "🎲 Consultation Aléatoire", value: "• **/quote random** : Affiche une pépite au hasard." },
            { name: "📚 Archives & Recherche", value: "• **/quote list** : Liste toutes les citations (ID + texte).\n• **/quote getbyid** `[ID]` : Affiche une citation précise.\n• **/quote getbyuser** `[@user]` : Toutes les perles d'un membre." },
            { name: "✍️ Gestion", value: "• **/quote add** `[@user] [texte]` : Ajout manuel.\n• **/quote edit** `[ID]` : Ouvre le formulaire de modification.\n• **/quote delete** `[ID]` : Supprime une citation." },
            { name: "⭐ Sauvegarde Rapide", value: "Réagis avec l'émoji configuré (par défaut ⭐) sur un message pour l'immortaliser !" }
        );

    // --- ADMINISTRATION ---
    const adminDetailed = new EmbedBuilder()
        .setColor(0x95A5A6)
        .setTitle("🛠️ Configuration & Administration")
        .addFields(
            { name: "📜 Admin Wiki", value: "• **/wiki setchannel** : Salon des annonces du Codex.\n• **/wiki admin add/remove** : Gère les modérateurs du Wiki." },
            { name: "📖 Admin Livre d'Or", value: "• **/quote channel** : Salon des annonces + activation.\n• **/quote reaction** : Change l'émoji de sauvegarde automatique." }
        );

   const helpEmbeds = {
        dice: diceDetailed,
        campaign: campaignDetailed,
        char: charDetailed,
        init: initDetailed,
        wiki: wikiDetailed,
        quote: quoteDetailed,
        admin: adminDetailed
    };

    // --- EMBED GÉNÉRAL ---
    const mainEmbed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setAuthor({ name: "Aubalyss - Aide Globale", iconURL: interaction.client.user.displayAvatarURL() })
        .setDescription("Utilise `/help [categorie]` pour obtenir les détails d'un module.")
        .addFields(
            { name: "🎲 Dés", value: "Jets & macros.", inline: true },
            { name: "🗺️ Campagnes", value: "Univers & Règles.", inline: true },
            { name: "👤 Persos", value: "Fiches & Stats.", inline: true },
            { name: "⚔️ Initiative", value: "Combat.", inline: true },
            { name: "📜 Codex", value: "Wiki Lore.", inline: true },
            { name: "📖 Livre d'Or", value: "Mémoire.", inline: true }
        )
        .setFooter({ text: "Aubalyss Bot • Système de JdR privé" });

    if (category && helpEmbeds[category]) {
        return await interaction.reply({ 
            embeds: [helpEmbeds[category]], 
            flags: [MessageFlags.Ephemeral] 
        });
    }

    await interaction.reply({ 
        embeds: [mainEmbed], 
        flags: [MessageFlags.Ephemeral] 
    });
};
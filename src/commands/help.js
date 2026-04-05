const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = async (interaction) => {
    const category = interaction.options.getString('categorie');

    // --- 1. DÉS & MACROS ---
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

    // --- 2. INITIATIVE ---
    const initDetailed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle("⚔️ Gestion de l'Initiative")
        .addFields(
            { name: "🚩 Préparation", value: "• **/init add** `[score] [nom]` : Ajoute un combattant.\n• **/init sort** `[desc/asc]` : Change l'ordre (Décroissant/Croissant)." },
            { name: "🔄 Déroulement", value: "• **/init show** : Affiche la timeline du combat.\n• **/init next** : Passe au tour du personnage suivant." },
            { name: "⏹️ Fin de combat", value: "• **/init clear** : Réinitialise et vide la liste d'initiative." }
        );

    // --- 3. CODEX (WIKI) ---
    const wikiDetailed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle("📜 Le Codex (Wiki)")
        .addFields(
            { name: "🔍 Consultation", value: "• **/wiki search** `[ID]` : Affiche une fiche (autocomplétion).\n• **/wiki list** : Affiche l'index de toutes les fiches." },
            { name: "✍️ Rédaction", value: "• **/wiki add** `[titre] [champs]` : Crée une fiche.\n• **/wiki edit** `[ID] [champs]` : Modifie une fiche existante.\n• **/wiki remove** `[ID]` : Supprime une entrée." }
        )
        .setFooter({ text: "Format des champs : clé:\"valeur\" (ex: race:\"Elfe\")" });

    // --- 4. LIVRE D'OR (QUOTES) ---
    const quoteDetailed = new EmbedBuilder()
        .setColor(0xF1C40F)
        .setTitle("📖 Livre d'Or")
        .addFields(
            { name: "🎲 Consultation Aléatoire", value: "• **/quote random** : Affiche une pépite au hasard." },
            { name: "📚 Archives & Recherche", value: "• **/quote list** : Liste toutes les citations (ID + texte).\n• **/quote getbyid** `[ID]` : Affiche une citation précise.\n• **/quote getbyuser** `[@user]` : Toutes les perles d'un membre." },
            { name: "✍️ Gestion", value: "• **/quote add** `[@user] [texte]` : Ajout manuel.\n• **/quote delete** `[ID]` : Supprime une citation." },
            { name: "⭐ Sauvegarde Rapide", value: "Réagis avec l'émoji configuré (par défaut ⭐) sur un message pour l'immortaliser !" }
        );

    // --- 5. ADMINISTRATION ---
    const adminDetailed = new EmbedBuilder()
        .setColor(0x95A5A6)
        .setTitle("🛠️ Configuration & Administration")
        .addFields(
            { name: "📜 Admin Wiki", value: "• **/wiki setchannel** : Salon des annonces du Codex.\n• **/wiki admin add/remove** : Gère les modérateurs du Wiki." },
            { name: "📖 Admin Livre d'Or", value: "• **/quote channel** : Salon des annonces + activation.\n• **/quote reaction** : Change l'émoji de sauvegarde automatique." }
        );

    const helpEmbeds = {
        dice: diceDetailed,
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
            { name: "🎲 Dés", value: "Jets complexes & macros.", inline: true },
            { name: "⚔️ Initiative", value: "Gestion de combat.", inline: true },
            { name: "📜 Codex", value: "Encyclopédie lore.", inline: true },
            { name: "📖 Livre d'Or", value: "Mémoire du serveur.", inline: true },
            { name: "🛠️ Admin", value: "Réglages serveur.", inline: true }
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
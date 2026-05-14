/**
 * Script de déploiement des commandes Slash (/) pour Discord
 * Ce script doit être lancé à chaque fois que tu modifies la structure des commandes.
 * Commande : node deploy-commands.js
 */

const { REST, Routes, SlashCommandBuilder } = require('discord.js');
require('dotenv').config();

const commands = [
    
    // --- CATEGORIE : AIDE ---
    new SlashCommandBuilder()
    .setName('help')
    .setDescription('Affiche l\'aide du bot')
    .addStringOption(option =>
        option.setName('categorie')
            .setDescription('Choisis une catégorie spécifique')
            .setAutocomplete(true)) // L'autocomplétion est gérée dans index.js
    .addBooleanOption(option => 
        option.setName('public')
            .setDescription('Afficher l\'aide pour tout le monde (utile pour épingler)')),

    // --- CATEGORIE : DÉS CLASSIQUES ---
    new SlashCommandBuilder().setName('roll').setDescription('Lance des dés (ex: 1d20)')
        .addStringOption(option => option.setName('formule').setDescription('Ex: 1d20+5').setRequired(true)),
    
    new SlashCommandBuilder().setName('r').setDescription('Raccourci pour /roll')
        .addStringOption(option => option.setName('formule').setDescription('Ex: 1d20+5').setRequired(true)),

    // --- CATEGORIE : MACROS (Raccourcis personnels) ---
    new SlashCommandBuilder()
        .setName('macro')
        .setDescription('Gère tes raccourcis de dés')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter une macro')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom de la macro').setRequired(true))
            .addStringOption(opt => opt.setName('formule').setDescription('Ex: 2d6+4').setRequired(true)))
        .addSubcommand(sub => sub.setName('del').setDescription('Supprimer une macro')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom de la macro').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher tes macros')),

    // --- CATEGORIE : INITIATIVE (Combat Multi-sessions) ---
    new SlashCommandBuilder()
        .setName('init')
        .setDescription('Gère l\'initiative du combat (Multi-sessions)')
        
        // Sous-commandes de gestion des joueurs dans le combat actuel
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter un combattant au combat actif')
            .addIntegerOption(opt => opt.setName('score').setDescription('Score').setRequired(true))
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du personnage (par défaut: ton pseudo)')))
        .addSubcommand(sub => sub.setName('next').setDescription('Passer au tour suivant'))
        .addSubcommand(sub => sub.setName('show').setDescription('Afficher l\'ordre du combat actif'))
        .addSubcommand(sub => sub.setName('clear').setDescription('Vider la liste du combat actif'))
        .addSubcommand(sub => sub.setName('sort').setDescription('Changer le sens du tri')
            .addStringOption(opt => opt.setName('ordre').setDescription('Sens du tri').setRequired(true)
                .addChoices(
                    { name: 'Décroissant (Haut -> Bas)', value: 'desc' }, 
                    { name: 'Croissant (Bas -> Haut)', value: 'asc' }
                )))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier un combattant existant')
            .addStringOption(opt => opt.setName('cible').setDescription('Nom actuel du combattant').setRequired(true).setAutocomplete(true))
            .addIntegerOption(opt => opt.setName('score').setDescription('Nouveau score d\'initiative'))
            .addStringOption(opt => opt.setName('nouveau-nom').setDescription('Nouveau nom du personnage')))
        .addSubcommand(sub => 
            sub.setName('remove')
                .setDescription('Retirer un combattant spécifique')
                .addStringOption(opt => 
                    opt.setName('cible')
                    .setDescription('Nom du personnage à supprimer')
                    .setRequired(true)
                    .setAutocomplete(true)
                )
        )

        // Sous-commandes de gestion des sessions (pour avoir plusieurs combats en pause)
        .addSubcommand(sub => sub.setName('create').setDescription('Créer et activer un nouveau combat')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat (ex: Boss Final)').setRequired(true)))
        .addSubcommand(sub => sub.setName('switch').setDescription('Changer de combat actif')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat à activer').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('delete-session').setDescription('Supprimer définitivement un combat')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat à supprimer').setRequired(true).setAutocomplete(true))),

    // --- CATEGORIE : CODEX / WIKI (Gestion de lore et fichiers) ---
    new SlashCommandBuilder()
        .setName('wiki')
        .setDescription('Gère le Codex du serveur')
        .addSubcommand(sub => sub.setName('list').setDescription('Index du savoir'))
        .addSubcommand(sub => sub.setName('search').setDescription('Consulter le Codex').addStringOption(o => o.setName('id').setDescription('ID fiche').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('add').setDescription('Créer une fiche').addStringOption(o => o.setName('titre').setDescription('Nom').setRequired(true)).addStringOption(o => o.setName('champs').setDescription('clé:"valeur"').setRequired(true)).addAttachmentOption(o => o.setName('image').setDescription('Image')))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier une fiche').addStringOption(o => o.setName('id').setDescription('ID').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('champs').setDescription('Modifications').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer une entrée').addStringOption(opt => opt.setName('id').setDescription('ID fiche').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('upload').setDescription('Ajouter un fichier').addStringOption(opt => opt.setName('id').setDescription('ID fiche').setRequired(true).setAutocomplete(true)).addAttachmentOption(opt => opt.setName('fichier').setDescription('Fichier').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove-file').setDescription('Supprimer un fichier').addStringOption(opt => opt.setName('id').setDescription('ID fiche').setRequired(true).setAutocomplete(true)).addStringOption(opt => opt.setName('nom_disque').setDescription('Nom fichier').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('admin-add').setDescription('Ajouter un modérateur wiki').addUserOption(o => o.setName('utilisateur').setDescription('Cible').setRequired(true)))
        .addSubcommand(sub => sub.setName('admin-remove').setDescription('Retirer un modérateur wiki').addUserOption(o => o.setName('utilisateur').setDescription('Cible').setRequired(true)))
        .addSubcommand(sub => sub.setName('setchannel').setDescription('Salon des annonces').addChannelOption(o => o.setName('salon').setDescription('Cible').setRequired(true))),

    // --- CATEGORIE : QUOTE (Livre d'or) ---
    new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Gère le livre d\'or du serveur')
        // Ajout, suppression et édition (le edit ouvre un Modal/Formulaire)
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter manuellement une citation')
            .addUserOption(o => o.setName('user').setDescription('L\'auteur de la phrase').setRequired(true))
            .addStringOption(o => o.setName('texte').setDescription('La phrase culte').setRequired(true))
            .addStringOption(o => o.setName('date').setDescription('Date optionnelle (JJ/MM/AAAA)')))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer une citation')
            .addStringOption(o => o.setName('id').setDescription('ID unique de la citation').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => 
            sub.setName('edit')
                .setDescription('Ouvrir le formulaire de modification')
                .addStringOption(opt => opt.setName('id').setDescription('L\'ID de la citation').setRequired(true).setAutocomplete(true))
        )
        
        // Consultation
        .addSubcommand(sub => sub.setName('random').setDescription('Afficher une citation aléatoire'))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher la liste des citations'))
        .addSubcommand(sub => sub.setName('getbyid').setDescription('Afficher une citation via son ID')
            .addStringOption(o => o.setName('id').setDescription('ID de la citation').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('getbyuser').setDescription('Afficher les citations d\'un membre')
            .addUserOption(o => o.setName('user').setDescription('Le membre ciblé').setRequired(true)))
        
        // Configuration de l'automatisme (réactions emoji) et du salon
        .addSubcommand(sub => sub.setName('reaction').setDescription('Changer l\'émoji de sauvegarde automatique')
            .addStringOption(o => o.setName('emote').setDescription('L\'émoji (ex: ⭐ ou :poulpe:)').setRequired(true)))
        .addSubcommand(sub => sub.setName('channel').setDescription('Configure le salon des annonces')
            .addChannelOption(o => o.setName('salon').setDescription('Le salon où poster les citations').setRequired(true))
            .addBooleanOption(o => o.setName('actif').setDescription('Activer l\'annonce automatique ?').setRequired(true))),

    // --- CATEGORIE : CAMPAIGN ---
    new SlashCommandBuilder()
        .setName('campaign')
        .setDescription('Gère les campagnes du serveur')
        .addSubcommand(sub => sub.setName('create').setDescription('Create a new campaign')
            .addStringOption(o => o.setName('name').setDescription('Campaign name').setRequired(true))
            .addStringOption(o => o.setName('system').setDescription('Game system').setRequired(true)
                .addChoices({name: 'D20 System', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('dice').setDescription('Default dice faces')))
        .addSubcommand(sub => sub.setName('switch').setDescription('Switch active campaign')
            .addStringOption(o => o.setName('name').setDescription('Campaign to activate').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('List all campaigns'))
        .addSubcommand(sub => sub.setName('settings').setDescription('Modify campaign rules')
            .addStringOption(o => o.setName('name').setDescription('Target campaign (default: active)').setAutocomplete(true))
            .addStringOption(o => o.setName('system').setDescription('New system').addChoices({name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('dice').setDescription('New default dice'))
            .addIntegerOption(o => o.setName('crit_success').setDescription('Critical success threshold'))
            .addIntegerOption(o => o.setName('crit_fail').setDescription('Critical failure threshold'))
            .addStringOption(o => o.setName('visibility').setDescription('Visibility mode').addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'})))
        .addSubcommand(sub => sub.setName('grant').setDescription('Share campaign access')
            .addStringOption(o => o.setName('name').setDescription('Campaign name').setAutocomplete(true).setRequired(true))
            .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
            .addStringOption(o => o.setName('role').setDescription('Permission level').setRequired(true)
                .addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
        .addSubcommand(sub => sub.setName('delete').setDescription('Delete a campaign')
            .addStringOption(o => o.setName('name').setDescription('Campaign to delete').setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName('confirm').setDescription('Type DELETE to confirm').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-add').setDescription('Ajouter une note au journal d\'aventure')
            .addStringOption(o => o.setName('entree').setDescription('Le récit de vos exploits').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-list').setDescription('Consulter les dernières notes du journal'))
        .addSubcommand(sub => sub.setName('xp-grant').setDescription('Distribuer de l\'expérience')
            .addIntegerOption(o => o.setName('montant').setDescription('Quantité d\'XP').setRequired(true))
            .addUserOption(o => o.setName('joueur').setDescription('Cible (laisser vide pour tout le groupe)'))),

    // --- CATEGORIE : CHARACTER (RPG Sheets) ---
    new SlashCommandBuilder()
        .setName('char')
        .setDescription('Gère les fiches de personnages')
        .addSubcommand(sub => sub.setName('create').setDescription('New character').addStringOption(o => o.setName('nom').setDescription('Name').setRequired(true)).addAttachmentOption(o => o.setName('portrait').setDescription('Portrait')))
        .addSubcommand(sub => sub.setName('show').setDescription('Show sheet').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)).addUserOption(o => o.setName('joueur').setDescription('Player')))
        .addSubcommand(sub => sub.setName('roll').setDescription('Stat roll').addStringOption(o => o.setName('stat').setDescription('Stat').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('bonus').setDescription('Bonus')).addIntegerOption(o => o.setName('malus').setDescription('Malus')).addIntegerOption(o => o.setName('faces').setDescription('Faces')).addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('set-stat').setDescription('Set stat').addStringOption(o => o.setName('nom').setDescription('Stat name').setRequired(true)).addIntegerOption(o => o.setName('valeur').setDescription('Value').setRequired(true)).addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('token-add').setDescription('Gain a token').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('token-remove').setDescription('Spend a token').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('settings-override').setDescription('Override rules').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)).addStringOption(o => o.setName('systeme').setDescription('System').addChoices({name: 'Inherit', value: 'inherit'}, {name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'})).addIntegerOption(o => o.setName('faces').setDescription('Dice override')).addIntegerOption(o => o.setName('crit_succes').setDescription('Crit success')).addIntegerOption(o => o.setName('crit_echec').setDescription('Crit fail')).addBooleanOption(o => o.setName('reset').setDescription('Reset rules')))
        
        // --- CORRECTION ICI : Visibility (Required) doit être avant Personnage (Optional) ---
        .addSubcommand(sub => sub.setName('visibility-edit').setDescription('Character visibility')
            .addStringOption(o => o.setName('visibility').setDescription('Mode').setRequired(true).addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'}))
            .addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        
        .addSubcommand(sub => sub.setName('visibility-grant').setDescription('Share access').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true).setRequired(true)).addUserOption(o => o.setName('user').setDescription('User').setRequired(true)).addStringOption(o => o.setName('role').setDescription('Role').setRequired(true).addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
        .addSubcommand(sub => sub.setName('edit-bio').setDescription('Edit biography').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('switch').setDescription('Change active character').addStringOption(o => o.setName('id').setDescription('ID').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('List your characters'))
        .addSubcommand(sub => sub.setName('delete').setDescription('Delete character').addStringOption(o => o.setName('personnage').setDescription('Character ID').setAutocomplete(true).setRequired(true)).addStringOption(o => o.setName('confirmation').setDescription('Type name').setRequired(true))),

    // --- CATEGORIE : CUSTOM DICE (Dés narratifs / Images) ---
    new SlashCommandBuilder()
        .setName('custom-dice')
        .setDescription('Gérer les dés narratifs')
        // Création du contenant (ex: un d6, d10...)
        .addSubcommand(sub => sub.setName('create')
            .setDescription('Initialiser un nouveau dé')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé (ex: déduction)').setRequired(true))
            .addIntegerOption(o => o.setName('total_faces').setDescription('Nombre de faces totales (ex: 6)').setRequired(true)))
        
        // Ajout de faces dessinées (avec poids/quantité pour les probabilités)
        .addSubcommand(sub => sub.setName('add-face')
            .setDescription('Ajouter un dessin à une ou plusieurs faces')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true))
            .addAttachmentOption(o => o.setName('image').setDescription('Le dessin').setRequired(true))
            .addIntegerOption(o => o.setName('quantite').setDescription('Nombre de faces occupant ce dessin').setRequired(true))
            .addStringOption(o => o.setName('face_nom').setDescription('Nom du symbole')))
        
        // Lancer et consultation
        .addSubcommand(sub => sub.setName('roll')
            .setDescription('Lancer un ou plusieurs dés personnalisés')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true))
            .addIntegerOption(o => o.setName('quantite').setDescription('Nombre de dés à lancer (max 10)').setMinValue(1).setMaxValue(10)))

        // Outils d'édition et suppression
        .addSubcommand(sub => sub.setName('delete-dice').setDescription('Supprimer un dé complet')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('edit-dice').setDescription('Modifier le nombre total de faces d\'un dé')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true))
            .addIntegerOption(o => o.setName('total').setDescription('Nouveau nombre total de faces').setRequired(true)))
        .addSubcommand(sub => sub.setName('delete-face').setDescription('Supprimer une face spécifique')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName('face_id').setDescription('La face à retirer').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('edit-face').setDescription('Modifier le nom ou le poids d\'une face')
            .addStringOption(o => o.setName('nom').setDescription('Nom du dé').setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName('face_id').setDescription('La face à modifier').setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName('nouveau_nom').setDescription('Nouveau nom du symbole'))
            .addIntegerOption(o => o.setName('poids').setDescription('Nouvelle quantité de faces pour ce dessin'))),
        
        // --- CATEGORIE : BIRTHDAY ---
        new SlashCommandBuilder()
            .setName('birthday')
            .setDescription('Gère les anniversaires du serveur')
            .addSubcommand(sub => sub.setName('set').setDescription('Enregistre ton anniversaire')
                .addIntegerOption(o => o.setName('jour').setDescription('Jour (1-31)').setRequired(true).setMinValue(1).setMaxValue(31))
                .addIntegerOption(o => o.setName('mois').setDescription('Mois (1-12)').setRequired(true).setMinValue(1).setMaxValue(12))
                .addIntegerOption(o => o.setName('annee').setDescription('Optionnel : Ton année de naissance (ex: 1995)').setRequired(false).setMinValue(1900).setMaxValue(new Date().getFullYear())))
            .addSubcommand(sub => sub.setName('setup-channel').setDescription('Admin : Salon des annonces')
                .addChannelOption(o => o.setName('salon').setDescription('Le salon où Aubalyss chantera').setRequired(true)))
            .addSubcommand(sub => sub.setName('setup-role').setDescription('Admin : Rôle temporaire à donner')
                .addRoleOption(o => o.setName('role').setDescription('Le rôle à offrir pour la journée').setRequired(true)))
            .addSubcommand(sub => sub.setName('edit').setDescription('Modifier ton anniversaire')
                .addIntegerOption(o => o.setName('jour').setDescription('Jour (1-31)').setRequired(true))
                .addIntegerOption(o => o.setName('mois').setDescription('Mois (1-12)').setRequired(true))
                .addIntegerOption(o => o.setName('annee').setDescription('Année (optionnel)')))
            .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer ton anniversaire de la base'))
            .addSubcommand(sub => sub.setName('setup-time').setDescription('Admin : Choisir l\'heure de l\'annonce')
                .addIntegerOption(o => o.setName('heure').setDescription('Heure (0-23)').setRequired(true).setMinValue(0).setMaxValue(23))
                .addIntegerOption(o => o.setName('minute').setDescription('Minute (0-59)').setRequired(true).setMinValue(0).setMaxValue(59)))
            .addSubcommand(sub => sub.setName('list').setDescription('Afficher la liste des prochains anniversaires'))

].map(command => command.toJSON()); // Convertit les commandes au format JSON requis par l'API Discord

// --- LOGIQUE DE DÉPLOIEMENT ---

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('🚀 Envoi des commandes à Discord...');
        
        // Routes.applicationCommands enregistre les commandes de manière globale
        // Si tu veux tester instantanément sur un seul serveur, utilise applicationGuildCommands
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );
        
        console.log('✅ Commandes globales enregistrées !');
        console.log('💡 Note : Cela peut prendre jusqu\'à 1h pour apparaître partout sur Discord.');
    } catch (error) {
        console.error('❌ Erreur lors du déploiement :', error);
    }
})();
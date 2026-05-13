const { REST, Routes, SlashCommandBuilder } = require('discord.js');
require('dotenv').config();

const commands = [
    // HELP
    new SlashCommandBuilder()
    .setName('help')
    .setDescription('Affiche l\'aide du bot')
    .addStringOption(option =>
        option.setName('categorie')
            .setDescription('Choisis une catégorie spécifique')
            .setAutocomplete(true)),

    // ROLL (Harmonisé avec 'formule')
    new SlashCommandBuilder().setName('roll').setDescription('Lance des dés (ex: 1d20)')
        .addStringOption(option => option.setName('formule').setDescription('Ex: 1d20+5').setRequired(true)),
    new SlashCommandBuilder().setName('r').setDescription('Raccourci pour /roll')
        .addStringOption(option => option.setName('formule').setDescription('Ex: 1d20+5').setRequired(true)),

    // MACROS
    new SlashCommandBuilder()
        .setName('macro')
        .setDescription('Gère tes raccourcis de dés')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter une macro')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom de la macro').setRequired(true))
            .addStringOption(opt => opt.setName('formule').setDescription('Ex: 2d6+4').setRequired(true)))
        .addSubcommand(sub => sub.setName('del').setDescription('Supprimer une macro')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom de la macro').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher tes macros')),

    // INITIATIVE
    new SlashCommandBuilder()
        .setName('init')
        .setDescription('Gère l\'initiative du combat (Multi-sessions)')
        
        // --- GESTION DES COMBATTANTS ---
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

        // --- GESTION DES SESSIONS (MULTI-COMBAT) ---
        .addSubcommand(sub => sub.setName('create').setDescription('Créer et activer un nouveau combat')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat (ex: Boss Final)').setRequired(true)))

        .addSubcommand(sub => sub.setName('switch').setDescription('Changer de combat actif')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat à activer').setRequired(true).setAutocomplete(true)))

        .addSubcommand(sub => sub.setName('delete-session').setDescription('Supprimer définitivement un combat')
            .addStringOption(opt => opt.setName('nom').setDescription('Nom du combat à supprimer').setRequired(true).setAutocomplete(true))),

    // WIKI
    new SlashCommandBuilder()
        .setName('wiki')
        .setDescription('Gère le Codex du serveur')
        .addSubcommandGroup(group => group.setName('admin').setDescription('Modérateurs')
            .addSubcommand(sub => sub.setName('add').setDescription('Ajouter').addUserOption(o => o.setName('utilisateur').setDescription('Cible').setRequired(true)))
            .addSubcommand(sub => sub.setName('remove').setDescription('Retirer').addUserOption(o => o.setName('utilisateur').setDescription('Cible').setRequired(true))))
        .addSubcommand(sub => sub.setName('setchannel').setDescription('Salon des annonces').addChannelOption(o => o.setName('salon').setDescription('Cible').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Index du savoir'))
        .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer une entrée').addStringOption(opt => opt.setName('id').setDescription('Nom ou ID de la fiche').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('add').setDescription('Créer une fiche')
            .addStringOption(o => o.setName('titre').setDescription('Nom').setRequired(true))
            .addStringOption(o => o.setName('champs').setDescription('Format: clé:"valeur"').setRequired(true))
            .addAttachmentOption(o => o.setName('image').setDescription('Image (optionnel)')))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier une fiche')
            .addStringOption(o => o.setName('id').setDescription('ID').setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName('champs').setDescription('Modifications').setRequired(true)))
        .addSubcommand(sub => sub.setName('search').setDescription('Consulter le Codex')
            .addStringOption(o => o.setName('id').setDescription('Nom ou ID').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub =>
            sub.setName('upload')
                .setDescription('Ajouter un fichier à une fiche')
                .addStringOption(opt => opt.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true))
                .addAttachmentOption(opt => opt.setName('fichier').setDescription('Le fichier (Image, Audio, PDF...)').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('remove-file')
                .setDescription('Supprimer un fichier d\'une fiche')
                .addStringOption(opt => opt.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true))
                .addStringOption(opt => opt.setName('nom_disque').setDescription('Le fichier à supprimer').setRequired(true).setAutocomplete(true))
        ),

    // QUOTE
    new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Gère le livre d\'or du serveur')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter manuellement une citation')
            .addUserOption(o => o.setName('user').setDescription('L\'auteur de la phrase').setRequired(true))
            .addStringOption(o => o.setName('texte').setDescription('La phrase culte').setRequired(true))
            .addStringOption(o => o.setName('date').setDescription('Date optionnelle (JJ/MM/AAAA)')))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer une citation')
            .addStringOption(o => o.setName('id').setDescription('ID unique de la citation').setRequired(true)))
        .addSubcommand(sub => 
            sub.setName('edit')
                .setDescription('Ouvrir le formulaire de modification')
                .addStringOption(opt => opt.setName('id').setDescription('L\'ID de la citation').setRequired(true).setAutocomplete(true))
        )
        .addSubcommand(sub => sub.setName('random').setDescription('Afficher une citation aléatoire'))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher la liste des citations'))
        .addSubcommand(sub => sub.setName('getbyid').setDescription('Afficher une citation via son ID')
            .addStringOption(o => o.setName('id').setDescription('ID de la citation').setRequired(true)))
        .addSubcommand(sub => sub.setName('getbyuser').setDescription('Afficher les citations d\'un membre')
            .addUserOption(o => o.setName('user').setDescription('Le membre ciblé').setRequired(true)))
        .addSubcommand(sub => sub.setName('reaction').setDescription('Changer l\'émoji de sauvegarde automatique')
            .addStringOption(o => o.setName('emote').setDescription('L\'émoji (ex: ⭐ ou :poulpe:)').setRequired(true)))
        .addSubcommand(sub => sub.setName('channel').setDescription('Configure le salon des annonces')
            .addChannelOption(o => o.setName('salon').setDescription('Le salon où poster les citations').setRequired(true))
            .addBooleanOption(o => o.setName('actif').setDescription('Activer l\'annonce automatique ?').setRequired(true)))

].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('🚀 Envoi des commandes à Discord...');
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );
        console.log('✅ Commandes globales enregistrées !');
        console.log('💡 Note : Cela peut prendre jusqu\'à 1h pour apparaître partout.');
    } catch (error) {
        console.error('❌ Erreur lors du déploiement :', error);
    }
})();
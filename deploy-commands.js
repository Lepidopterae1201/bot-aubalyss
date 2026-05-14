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
        option.setName('category')
            .setDescription('Choisis une catégorie spécifique')
            .setAutocomplete(true))
    .addBooleanOption(option => 
        option.setName('public')
            .setDescription('Afficher l\'aide pour tout le monde')),

    // --- CATEGORIE : DÉS CLASSIQUES ---
    new SlashCommandBuilder().setName('roll').setDescription('Lance des dés (ex: 1d20)')
        .addStringOption(option => option.setName('formula').setDescription('Ex: 1d20+5').setRequired(true)),
    new SlashCommandBuilder().setName('r').setDescription('Raccourci pour /roll')
        .addStringOption(option => option.setName('formula').setDescription('Ex: 1d20+5').setRequired(true)),

    // --- CATEGORIE : MACROS ---
    new SlashCommandBuilder()
        .setName('macro')
        .setDescription('Gère tes raccourcis de dés')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter une macro')
            .addStringOption(opt => opt.setName('name').setDescription('Nom').setRequired(true))
            .addStringOption(opt => opt.setName('formula').setDescription('Formule').setRequired(true)))
        .addSubcommand(sub => sub.setName('del').setDescription('Supprimer une macro')
            .addStringOption(opt => opt.setName('name').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher tes macros')),

    // --- CATEGORIE : INITIATIVE ---
    new SlashCommandBuilder()
        .setName('init')
        .setDescription('Gère l\'initiative du combat')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter un combattant')
            .addIntegerOption(opt => opt.setName('score').setRequired(true))
            .addStringOption(opt => opt.setName('name')))
        .addSubcommand(sub => sub.setName('next').setDescription('Tour suivant'))
        .addSubcommand(sub => sub.setName('show').setDescription('Afficher l\'ordre'))
        .addSubcommand(sub => sub.setName('clear').setDescription('Vider la liste'))
        .addSubcommand(sub => sub.setName('sort').setDescription('Changer le tri')
            .addStringOption(opt => opt.setName('order').setRequired(true)
                .addChoices({ name: 'Desc', value: 'desc' }, { name: 'Asc', value: 'asc' })))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier un combattant')
            .addStringOption(opt => opt.setName('target').setRequired(true).setAutocomplete(true))
            .addIntegerOption(opt => opt.setName('score'))
            .addStringOption(opt => opt.setName('new_name')))
        .addSubcommand(sub => sub.setName('remove').setDescription('Retirer un combattant')
            .addStringOption(opt => opt.setName('target').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('create').setDescription('Nouveau combat').addStringOption(opt => opt.setName('name').setRequired(true)))
        .addSubcommand(sub => sub.setName('switch').setDescription('Changer de combat').addStringOption(opt => opt.setName('name').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('delete-session').setDescription('Supprimer un combat').addStringOption(opt => opt.setName('name').setRequired(true).setAutocomplete(true))),

    // --- CATEGORIE : CODEX / WIKI ---
   new SlashCommandBuilder()
        .setName('wiki')
        .setDescription('Gère le Codex du serveur')
        .addSubcommand(sub => sub.setName('list').setDescription('Index du savoir'))
        .addSubcommand(sub => sub.setName('search').setDescription('Consulter le Codex').addStringOption(o => o.setName('id').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('add').setDescription('Créer une fiche').addStringOption(o => o.setName('title').setRequired(true)).addStringOption(o => o.setName('fields').setRequired(true)).addAttachmentOption(o => o.setName('image')))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier une fiche').addStringOption(o => o.setName('id').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('fields').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer une entrée').addStringOption(opt => opt.setName('id').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('upload').setDescription('Ajouter un fichier').addStringOption(opt => opt.setName('id').setRequired(true).setAutocomplete(true)).addAttachmentOption(opt => opt.setName('file').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove-file').setDescription('Supprimer un fichier').addStringOption(opt => opt.setName('id').setRequired(true).setAutocomplete(true)).addStringOption(opt => opt.setName('disk_name').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('admin-add').setDescription('Ajouter modérateur').addUserOption(o => o.setName('user').setRequired(true)))
        .addSubcommand(sub => sub.setName('admin-remove').setDescription('Retirer modérateur').addUserOption(o => o.setName('user').setRequired(true)))
        .addSubcommand(sub => sub.setName('setchannel').setDescription('Salon annonces').addChannelOption(o => o.setName('channel').setRequired(true))),

    // --- CATEGORIE : QUOTE ---
    new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Gère le livre d\'or')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter citation')
            .addUserOption(o => o.setName('user').setRequired(true))
            .addStringOption(o => o.setName('text').setDescription('Phrase').setRequired(true))
            .addStringOption(o => o.setName('date')))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer citation').addStringOption(o => o.setName('id').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier citation').addStringOption(opt => opt.setName('id').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('random').setDescription('Citation aléatoire'))
        .addSubcommand(sub => sub.setName('list').setDescription('Liste des citations'))
        .addSubcommand(sub => sub.setName('getbyid').setDescription('Chercher par ID').addStringOption(o => o.setName('id').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('getbyuser').setDescription('Chercher par membre').addUserOption(o => o.setName('user').setRequired(true)))
        .addSubcommand(sub => sub.setName('reaction').setDescription('Emoji de sauvegarde').addStringOption(o => o.setName('emoji').setRequired(true)))
        .addSubcommand(sub => sub.setName('channel').setDescription('Salon annonces').addChannelOption(o => o.setName('channel').setRequired(true)).addBooleanOption(o => o.setName('active').setRequired(true))),

    // --- CATEGORIE : CAMPAIGN ---
    new SlashCommandBuilder()
        .setName('campaign')
        .setDescription('Gère les campagnes')
        .addSubcommand(sub => sub.setName('create').setDescription('Nouvelle campagne')
            .addStringOption(o => o.setName('name').setRequired(true))
            .addStringOption(o => o.setName('system').setRequired(true).addChoices({name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('dice')))
        .addSubcommand(sub => sub.setName('switch').setDescription('Activer campagne').addStringOption(o => o.setName('name').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Lister campagnes'))
        .addSubcommand(sub => sub.setName('settings').setDescription('Modifier règles')
            .addStringOption(o => o.setName('name').setAutocomplete(true))
            .addStringOption(o => o.setName('system').addChoices({name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('dice'))
            .addIntegerOption(o => o.setName('crit_success'))
            .addIntegerOption(o => o.setName('crit_fail'))
            .addStringOption(o => o.setName('visibility').addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'})))
        .addSubcommand(sub => sub.setName('grant').setDescription('Partager accès').addStringOption(o => o.setName('name').setAutocomplete(true).setRequired(true)).addUserOption(o => o.setName('user').setRequired(true)).addStringOption(o => o.setName('role').setRequired(true).addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer campagne').addStringOption(o => o.setName('name').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('confirm').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-add').setDescription('Note journal').addStringOption(o => o.setName('entry').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-list').setDescription('Lire journal'))
        .addSubcommand(sub => sub.setName('xp-grant').setDescription('Donner XP').addIntegerOption(o => o.setName('amount').setRequired(true)).addUserOption(o => o.setName('player'))),

    // --- CATEGORIE : CHARACTER ---
    new SlashCommandBuilder()
    .setName('char')
    .setDescription('Gère les fiches de personnages')
    .addSubcommand(sub => sub.setName('create').setDescription('Nouveau perso').addStringOption(o => o.setName('name').setRequired(true)).addAttachmentOption(o => o.setName('portrait')))
    .addSubcommand(sub => sub.setName('show').setDescription('Afficher fiche').addStringOption(o => o.setName('character').setAutocomplete(true)).addUserOption(o => o.setName('player')))
    .addSubcommand(sub => sub.setName('roll').setDescription('Jet de stat').addStringOption(o => o.setName('stat').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('bonus')).addIntegerOption(o => o.setName('malus')).addIntegerOption(o => o.setName('faces')).addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('set-stat').setDescription('Régler stat').addStringOption(o => o.setName('name').setRequired(true)).addIntegerOption(o => o.setName('value').setRequired(true)).addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('token-add').setDescription('Gagner jeton').addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('token-remove').setDescription('Dépenser jeton').addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('settings-override').setDescription('Outrepasser règles')
        .addStringOption(o => o.setName('character').setAutocomplete(true))
        .addStringOption(o => o.setName('system').addChoices({name: 'Inherit', value: 'inherit'}, {name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
        .addIntegerOption(o => o.setName('faces'))
        .addIntegerOption(o => o.setName('crit_success'))
        .addIntegerOption(o => o.setName('crit_fail'))
        .addBooleanOption(o => o.setName('reset')))
    .addSubcommand(sub => sub.setName('visibility-edit').setDescription('Visibilité').addStringOption(o => o.setName('visibility').setRequired(true).addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'})).addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('visibility-grant').setDescription('Partager accès').addStringOption(o => o.setName('character').setRequired(true).setAutocomplete(true)).addUserOption(o => o.setName('user').setRequired(true)).addStringOption(o => o.setName('role').setRequired(true).addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
    .addSubcommand(sub => sub.setName('edit-bio').setDescription('Modifier bio').addStringOption(o => o.setName('character').setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('switch').setDescription('Changer actif').addStringOption(o => o.setName('id').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('list').setDescription('Lister persos'))
    .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer perso').addStringOption(o => o.setName('character').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('confirm').setRequired(true))),

    // --- CATEGORIE : CUSTOM DICE ---
    new SlashCommandBuilder()
    .setName('custom-dice')
    .setDescription('Gérer les dés narratifs')
    .addSubcommand(sub => sub.setName('create').setDescription('Initialiser dé').addStringOption(o => o.setName('die_name').setRequired(true)).addIntegerOption(o => o.setName('total_faces').setRequired(true)))
    .addSubcommand(sub => sub.setName('add-face').setDescription('Ajouter symbole').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)).addAttachmentOption(o => o.setName('image').setRequired(true)).addIntegerOption(o => o.setName('quantity').setRequired(true)).addStringOption(o => o.setName('face_name')))
    .addSubcommand(sub => sub.setName('roll').setDescription('Lancer dé custom').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('quantity').setMinValue(1).setMaxValue(10)))
    .addSubcommand(sub => sub.setName('delete-dice').setDescription('Supprimer dé').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('edit-dice').setDescription('Modifier faces max').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('total').setRequired(true)))
    .addSubcommand(sub => sub.setName('delete-face').setDescription('Retirer symbole').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('face_id').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('edit-face').setDescription('Modifier symbole').addStringOption(o => o.setName('die_name').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('face_id').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('new_name')).addIntegerOption(o => o.setName('weight'))),

    // --- CATEGORIE : BIRTHDAY ---
    new SlashCommandBuilder()
    .setName('birthday')
    .setDescription('Gère les anniversaires')
    .addSubcommand(sub => sub.setName('set').setDescription('Enregistrer').addIntegerOption(o => o.setName('day').setRequired(true)).addIntegerOption(o => o.setName('month').setRequired(true)).addIntegerOption(o => o.setName('year')))
    .addSubcommand(sub => sub.setName('setup-channel').setDescription('Salon vœux').addChannelOption(o => o.setName('channel').setRequired(true)))
    .addSubcommand(sub => sub.setName('setup-role').setDescription('Rôle honneur').addRoleOption(o => o.setName('role').setRequired(true)))
    .addSubcommand(sub => sub.setName('edit').setDescription('Modifier').addIntegerOption(o => o.setName('day').setRequired(true)).addIntegerOption(o => o.setName('month').setRequired(true)).addIntegerOption(o => o.setName('year')))
    .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer'))
    .addSubcommand(sub => sub.setName('setup-time').setDescription('Heure annonce').addIntegerOption(o => o.setName('hour').setRequired(true)).addIntegerOption(o => o.setName('minute').setRequired(true)))
    .addSubcommand(sub => sub.setName('list').setDescription('Calendrier').addBooleanOption(o => o.setName('public'))),

].map(command => command.toJSON());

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
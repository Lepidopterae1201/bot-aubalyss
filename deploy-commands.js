/**
 * Script de déploiement des commandes Slash (/) pour Discord
 * node deploy-commands.js
 */

const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// --- CHARGEMENT DYNAMIQUE DES INTERACTIONS ---
let interactChoices = [];
try {
    const jsonPath = path.join(__dirname, 'src/utils/interactions.json');
    if (fs.existsSync(jsonPath)) {
        const rawData = fs.readFileSync(jsonPath, 'utf-8');
        const interactionsData = JSON.parse(rawData);

        // Map les clés du JSON pour le format de choix de l'API Discord
        interactChoices = Object.keys(interactionsData).map(key => ({
            name: interactionsData[key].label,
            value: key
        }));
        console.log(`✨ Commande /interagir : ${interactChoices.length} actions détectées dans le JSON.`);
    } else {
        console.warn("⚠️ Fichier interactions.json introuvable au chemin spécifié.");
    }
} catch (error) {
    console.error("❌ Impossible de charger dynamiquement les choix d'interactions :", error);
}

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
            .addStringOption(opt => opt.setName('name').setDescription('Nom de la macro').setRequired(true))
            .addStringOption(opt => opt.setName('formula').setDescription('Formule (ex: 2d6+4)').setRequired(true)))
        .addSubcommand(sub => sub.setName('del').setDescription('Supprimer une macro')
            .addStringOption(opt => opt.setName('name').setDescription('Nom de la macro à supprimer').setRequired(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Afficher tes macros')),

    // --- CATEGORIE : INITIATIVE ---
    new SlashCommandBuilder()
        .setName('init')
        .setDescription('Gère l\'initiative du combat et le tour par tour')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter un combattant')
            .addStringOption(opt => opt.setName('score').setDescription('Score ou jet d\'initiative (ex: 1d20+3, 14, etc.)').setRequired(true))
            .addStringOption(opt => opt.setName('name').setDescription('Nom du combattant').setRequired(true)))
        .addSubcommand(sub => sub.setName('next').setDescription('Passer au tour suivant'))
        .addSubcommand(sub => sub.setName('show').setDescription('Afficher la timeline du combat actif'))
        .addSubcommand(sub => sub.setName('clear').setDescription('Vider la liste de la session active'))
        .addSubcommand(sub => sub.setName('sort').setDescription('Changer le sens du tri de l\'initiative')
            .addStringOption(opt => opt.setName('order').setDescription('Ordre de tri').setRequired(true)
                .addChoices({ name: 'Décroissant (Desc)', value: 'desc' }, { name: 'Croissant (Asc)', value: 'asc' })))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier un combattant de la session active')
            .addStringOption(opt => opt.setName('target').setDescription('Combattant à modifier').setRequired(true).setAutocomplete(true))
            .addStringOption(opt => opt.setName('score').setDescription('Nouveau score ou formule de dé').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove').setDescription('Retirer un combattant du combat actif')
            .addStringOption(opt => opt.setName('target').setDescription('Combattant à retirer').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('create').setDescription('Créer une nouvelle session de combat en l\'activant')
            .addStringOption(opt => opt.setName('name').setDescription('Nom de la session').setRequired(true)))
        .addSubcommand(sub => sub.setName('switch').setDescription('Basculer vers une autre session de combat active')
            .addStringOption(opt => opt.setName('name').setDescription('Nom de la session cible').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('delete-session').setDescription('Supprimer définitivement une session de combat')
            .addStringOption(opt => opt.setName('name').setDescription('Nom de la session à supprimer').setRequired(true).setAutocomplete(true))),

    // --- CATEGORIE : CODEX / WIKI ---
   new SlashCommandBuilder()
        .setName('wiki')
        .setDescription('Gère le Codex du serveur')
        .addSubcommand(sub => sub.setName('list').setDescription('Index du savoir'))
        .addSubcommand(sub => sub.setName('search').setDescription('Consulter le Codex').addStringOption(o => o.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('add').setDescription('Créer une fiche').addStringOption(o => o.setName('title').setDescription('Titre').setRequired(true)).addStringOption(o => o.setName('fields').setDescription('Contenu').setRequired(true)))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier une fiche').addStringOption(o => o.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('fields').setDescription('Nouveau contenu').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer une entrée').addStringOption(opt => opt.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('upload').setDescription('Ajouter un fichier').addStringOption(opt => opt.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true)).addAttachmentOption(opt => opt.setName('file').setDescription('Fichier à joindre').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove-file').setDescription('Supprimer un fichier').addStringOption(opt => opt.setName('id').setDescription('ID de la fiche').setRequired(true).setAutocomplete(true)).addStringOption(opt => opt.setName('disk_name').setDescription('Nom du fichier sur disque').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('admin-add').setDescription('Ajouter modérateur').addUserOption(o => o.setName('user').setDescription('Utilisateur').setRequired(true)))
        .addSubcommand(sub => sub.setName('admin-remove').setDescription('Retirer modérateur').addUserOption(o => o.setName('user').setDescription('Utilisateur').setRequired(true)))
        .addSubcommand(sub => sub.setName('setchannel').setDescription('Salon annonces').addChannelOption(o => o.setName('channel').setDescription('Salon cible').setRequired(true))),

    // --- CATEGORIE : QUOTE ---
    new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Gère le livre d\'or')
        .addSubcommand(sub => sub.setName('add').setDescription('Ajouter citation')
            .addUserOption(o => o.setName('user').setDescription('Auteur').setRequired(true))
            .addStringOption(o => o.setName('text').setDescription('Phrase culte').setRequired(true))
            .addStringOption(o => o.setName('date').setDescription('Date')))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer citation').addStringOption(o => o.setName('id').setDescription('ID de la citation').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('edit').setDescription('Modifier citation').addStringOption(opt => opt.setName('id').setDescription('ID de la citation').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('random').setDescription('Citation aléatoire'))
        .addSubcommand(sub => sub.setName('list').setDescription('Liste des citations'))
        .addSubcommand(sub => sub.setName('getbyid').setDescription('Chercher par ID').addStringOption(o => o.setName('id').setDescription('ID unique').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('getbyuser').setDescription('Chercher par membre').addUserOption(o => o.setName('user').setDescription('Membre').setRequired(true)))
        .addSubcommand(sub => sub.setName('reaction').setDescription('Emoji de sauvegarde').addStringOption(o => o.setName('emoji').setDescription('Emoji choisi').setRequired(true)))
        .addSubcommand(sub => sub.setName('channel').setDescription('Salon annonces').addChannelOption(o => o.setName('channel').setDescription('Salon').setRequired(true)).addBooleanOption(o => o.setName('active').setDescription('Activer ?').setRequired(true))),

    // --- CATEGORIE : CAMPAIGN ---
    new SlashCommandBuilder()
        .setName('campaign')
        .setDescription('Gère les campagnes')
        .addSubcommand(sub => sub.setName('create').setDescription('Nouvelle campagne')
            .addStringOption(o => o.setName('name').setDescription('Nom').setRequired(true))
            .addStringOption(o => o.setName('system').setDescription('Système').setRequired(true)
                .addChoices(
                    { name: 'Roll Above (D20 + Stat vs Seuil)', value: 'roll_above' },
                    { name: 'Roll Under (D20 <= Stat)', value: 'roll_under' },
                    { name: 'Stat Only (Lancer les dés de la stat)', value: 'stat_only' },
                    { name: 'Success Count (D6s >= 4)', value: 'success_count' }
                ))
            .addIntegerOption(o => o.setName('dice').setDescription('Faces du dé')))
        .addSubcommand(sub => sub.setName('switch').setDescription('Activer campagne').addStringOption(o => o.setName('name').setDescription('Nom').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('list').setDescription('Lister campagnes'))
        .addSubcommand(sub => 
            sub.setName('show')
                .setDescription('Afficher les détails d\'une campagne')
                .addStringOption(o => o.setName('name').setDescription('Nom de la campagne (laisse vide pour l\'active)').setAutocomplete(true))
        )
        .addSubcommand(sub => sub.setName('settings').setDescription('Modifier règles')
            .addStringOption(o => o.setName('name').setDescription('Nom').setAutocomplete(true))
            .addStringOption(o => o.setName('system').setDescription('Système').addChoices({name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('dice').setDescription('Faces'))
            .addIntegerOption(o => o.setName('crit_success').setDescription('Seuil critique'))
            .addIntegerOption(o => o.setName('crit_fail').setDescription('Seuil échec'))
            .addStringOption(o => o.setName('visibility').setDescription('Visibilité').addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'})))
        .addSubcommand(sub => sub.setName('grant').setDescription('Partager accès').addStringOption(o => o.setName('name').setDescription('Nom').setAutocomplete(true).setRequired(true)).addUserOption(o => o.setName('user').setDescription('Utilisateur').setRequired(true)).addStringOption(o => o.setName('role').setDescription('Rôle').setRequired(true).addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer campagne').addStringOption(o => o.setName('name').setDescription('Nom').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('confirm').setDescription('Taper DELETE').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-add').setDescription('Note journal').addStringOption(o => o.setName('entry').setDescription('Texte').setRequired(true)))
        .addSubcommand(sub => sub.setName('journal-list').setDescription('Lire journal'))
        .addSubcommand(sub => sub.setName('xp-grant').setDescription('Donner XP').addIntegerOption(o => o.setName('amount').setDescription('Montant').setRequired(true)).addUserOption(o => o.setName('player').setDescription('Joueur cible'))),

    // --- CATEGORIE : CHARACTER ---
    new SlashCommandBuilder()
        .setName('char')
        .setDescription('Gère les fiches de personnages')
        .addSubcommand(sub => sub.setName('create')
            .setDescription('Nouveau perso')
            .addStringOption(o => o.setName('name').setDescription('Nom du personnage').setRequired(true))
            .addStringOption(o => o.setName('campaign').setDescription('Campagne cible').setAutocomplete(true))
            .addAttachmentOption(o => o.setName('portrait').setDescription('Portrait (image)'))
        )
        .addSubcommand(sub => sub.setName('show')
            .setDescription('Afficher une fiche de personnage')
            .addStringOption(o => o.setName('character').setDescription('Le personnage à afficher').setAutocomplete(true))
            .addUserOption(o => o.setName('player').setDescription('Afficher le personnage actif d\'un joueur'))
            .addBooleanOption(o => o.setName('hidden').setDescription('Afficher la fiche uniquement pour vous ? (Défaut: True)'))
        )
        .addSubcommand(sub => sub.setName('roll').setDescription('Jet de stat').addStringOption(o => o.setName('stat').setDescription('Statistique').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('bonus').setDescription('Bonus')).addIntegerOption(o => o.setName('malus').setDescription('Malus')).addIntegerOption(o => o.setName('faces').setDescription('Faces').setMinValue(1)))
        .addSubcommand(sub => sub.setName('set-stat').setDescription('Régler stat').addStringOption(o => o.setName('name').setDescription('Statistique').setRequired(true)).addIntegerOption(o => o.setName('value').setDescription('Valeur').setRequired(true)).addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true)))
        .addSubcommand(sub => 
            sub.setName('remove-stat')
                .setDescription('Supprimer une statistique')
                .addStringOption(o => o.setName('character').setDescription('Perso concerné').setAutocomplete(true).setRequired(true))
                .addStringOption(o => o.setName('name').setDescription('Nom de la stat à retirer').setRequired(true).setAutocomplete(true))
        )
        .addSubcommand(sub => sub.setName('set-vital')
            .setDescription('Ajouter ou modifier une barre (HP, Énergie, etc.)')
            .addStringOption(o => o.setName('character').setDescription('Perso concerné').setAutocomplete(true).setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('Nom de la ressource (ex: HP)').setRequired(true))
            .addStringOption(o => o.setName('value').setDescription('Valeur (ex: 20/20)').setRequired(true)))

        .addSubcommand(sub => sub.setName('remove-vital')
            .setDescription('Supprimer une ressource vitale')
            .addStringOption(o => o.setName('character').setDescription('Perso concerné').setAutocomplete(true).setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('Nom de la ressource à retirer').setRequired(true).setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('token-add').setDescription('Gagner jeton').addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('token-remove').setDescription('Dépenser jeton').addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('settings-override').setDescription('Outrepasser règles')
            .addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true))
            .addStringOption(o => o.setName('system').setDescription('Système').addChoices({name: 'Inherit', value: 'inherit'}, {name: 'D20', value: 'd20'}, {name: 'Roll Under', value: 'roll_under'}))
            .addIntegerOption(o => o.setName('faces').setDescription('Faces'))
            .addIntegerOption(o => o.setName('crit_success').setDescription('Critique'))
            .addIntegerOption(o => o.setName('crit_fail').setDescription('Échec'))
            .addBooleanOption(o => o.setName('reset').setDescription('Reset ?')))
        .addSubcommand(sub => sub.setName('visibility-edit').setDescription('Visibilité').addStringOption(o => o.setName('visibility').setDescription('Mode').setRequired(true).addChoices({name: 'Public', value: 'public'}, {name: 'Private', value: 'private'})).addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true)))
        .addSubcommand(sub => sub.setName('visibility-grant').setDescription('Partager accès').addStringOption(o => o.setName('character').setDescription('Perso').setRequired(true).setAutocomplete(true)).addUserOption(o => o.setName('user').setDescription('User').setRequired(true)).addStringOption(o => o.setName('role').setDescription('Rôle').setRequired(true).addChoices({name: 'Editor', value: 'editor'}, {name: 'Visitor', value: 'visitor'})))
        .addSubcommand(sub => sub.setName('edit-bio').setDescription('Modifier bio').addStringOption(o => o.setName('character').setDescription('Perso').setAutocomplete(true)))
        .addSubcommand(sub => 
            sub.setName('switch')
                .setDescription('Changer de personnage actif')
                .addStringOption(o => 
                    o.setName('character') // Renommé 'id' en 'character'
                    .setDescription('Sélectionnez le nouveau personnage actif')
                    .setRequired(true)
                    .setAutocomplete(true)
                )
        )
        .addSubcommand(sub => sub.setName('list')
            .setDescription('Lister les personnages')
            .addStringOption(o => o.setName('campaign').setDescription('Campagne spécifique').setAutocomplete(true))
        )
        .addSubcommand(sub => sub.setName('delete').setDescription('Supprimer perso').addStringOption(o => o.setName('character').setDescription('Perso').setRequired(true).setAutocomplete(true))),

    // --- CATEGORIE : CUSTOM DICE ---
    new SlashCommandBuilder()
    .setName('custom-dice')
    .setDescription('Gérer les dés narratifs')
    .addSubcommand(sub => sub.setName('create').setDescription('Initialiser dé').addStringOption(o => o.setName('die_name').setDescription('Nom').setRequired(true)).addIntegerOption(o => o.setName('total_faces').setDescription('Faces').setRequired(true)))
    .addSubcommand(sub => sub.setName('add-face').setDescription('Ajouter symbole').addStringOption(o => o.setName('die_name').setDescription('Nom du dé').setRequired(true).setAutocomplete(true)).addAttachmentOption(o => o.setName('image').setDescription('Image').setRequired(true)).addIntegerOption(o => o.setName('quantity').setDescription('Quantité').setRequired(true)).addStringOption(o => o.setName('face_name').setDescription('Nom du symbole')))
    .addSubcommand(sub => sub.setName('roll').setDescription('Lancer dé custom').addStringOption(o => o.setName('die_name').setDescription('Nom du dé').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('quantity').setDescription('Nombre').setMinValue(1).setMaxValue(10)))
    .addSubcommand(sub => sub.setName('delete-dice').setDescription('Supprimer dé').addStringOption(o => o.setName('die_name').setDescription('Nom').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('edit-dice').setDescription('Modifier faces max').addStringOption(o => o.setName('die_name').setDescription('Nom').setRequired(true).setAutocomplete(true)).addIntegerOption(o => o.setName('total').setDescription('Total').setRequired(true)))
    .addSubcommand(sub => sub.setName('delete-face').setDescription('Retirer symbole').addStringOption(o => o.setName('die_name').setDescription('Nom du dé').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('face_id').setDescription('ID de la face').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub => sub.setName('edit-face').setDescription('Modifier symbole').addStringOption(o => o.setName('die_name').setDescription('Nom du dé').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('face_id').setDescription('ID de la face').setRequired(true).setAutocomplete(true)).addStringOption(o => o.setName('new_name').setDescription('Nom')).addIntegerOption(o => o.setName('weight').setDescription('Poids'))),

    // --- CATEGORIE : BIRTHDAY ---
    new SlashCommandBuilder()
    .setName('birthday')
    .setDescription('Gère les anniversaires')
    .addSubcommand(sub => sub.setName('set').setDescription('Enregistrer').addIntegerOption(o => o.setName('day').setDescription('Jour').setRequired(true)).addIntegerOption(o => o.setName('month').setDescription('Mois').setRequired(true)).addIntegerOption(o => o.setName('year').setDescription('Année')))
    .addSubcommand(sub => sub.setName('setup-channel').setDescription('Salon vœux').addChannelOption(o => o.setName('channel').setDescription('Salon').setRequired(true)))
    .addSubcommand(sub => sub.setName('setup-role').setDescription('Rôle honneur').addRoleOption(o => o.setName('role').setDescription('Rôle').setRequired(true)))
    .addSubcommand(sub => sub.setName('edit').setDescription('Modifier').addIntegerOption(o => o.setName('day').setDescription('Jour').setRequired(true)).addIntegerOption(o => o.setName('month').setDescription('Mois').setRequired(true)).addIntegerOption(o => o.setName('year').setDescription('Année')))
    .addSubcommand(sub => sub.setName('remove').setDescription('Supprimer mon anniversaire'))
    .addSubcommand(sub => sub.setName('setup-time').setDescription('Heure annonce').addIntegerOption(o => o.setName('hour').setDescription('Heure').setRequired(true)).addIntegerOption(o => o.setName('minute').setDescription('Minute').setRequired(true)))
    .addSubcommand(sub => sub.setName('list').setDescription('Calendrier').addBooleanOption(o => o.setName('public').setDescription('Public ?'))),

    // --- CATEGORIE : INTERACTIONS ---
    new SlashCommandBuilder()
    .setName('interagir')
    .setDescription('Lancer une interaction rigolote ou RP avec un autre joueur')
    .addStringOption(option => 
        option.setName('action')
            .setDescription('L\'action à effectuer')
            .setRequired(true)
            .addChoices(...interactChoices)
    )
    .addUserOption(option => 
        option.setName('cible')
            .setDescription('Le joueur visé')
            .setRequired(true)
    )

].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('🚀 Mise à jour des commandes (Global)...');
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
        console.log('✅ Déploiement terminé !');
    } catch (error) {
        console.error('❌ Erreur :', error);
    }
})();
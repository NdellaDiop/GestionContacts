/**
 * Gestion des Contacts - Application Cordova + jQuery Mobile
 * Auteur: Japhet Mokoumbou
 */

var App = (function () {
    'use strict';

    // Contact actuel sélectionné pour le détail/modification
    var contactCourant = null;
    // Tous les contacts chargés
    var tousContacts = [];

    // Couleurs d'avatar
    var COULEURS = 10;

    // ===== UTILITAIRES =====

    function getInitiales(nom) {
        if (!nom || nom.trim() === '') return '?';
        var mots = nom.trim().split(/\s+/);
        if (mots.length === 1) return mots[0][0].toUpperCase();
        return (mots[0][0] + mots[mots.length - 1][0]).toUpperCase();
    }

    function getCouleurIndex(nom) {
        if (!nom) return 0;
        var code = 0;
        for (var i = 0; i < nom.length; i++) {
            code += nom.charCodeAt(i);
        }
        return code % COULEURS;
    }

    function afficherToast(message, duree) {
        var $toast = $('.toast-message');
        if ($toast.length === 0) {
            $toast = $('<div class="toast-message"></div>').appendTo('body');
        }
        $toast.text(message).fadeIn(300);
        setTimeout(function () {
            $toast.fadeOut(300);
        }, duree || 2500);
    }

    function afficherLoader() {
        var html = '<li class="loader-container"><i class="fa fa-spinner fa-2x"></i><p>Chargement en cours...</p></li>';
        $('#liste-contacts').html(html).listview('refresh');
    }

    // ===== GESTION DES CONTACTS CORDOVA =====

    function chargerContacts() {
        $('#zone-charger').hide();
        afficherLoader();
        $('#msg-vide').hide();

        if (typeof navigator.contacts === 'undefined') {
            // Simulation en mode navigateur (développement)
            simulerContacts();
            return;
        }

        var options = new ContactFindOptions();
        options.filter = '';
        options.multiple = true;
        options.desiredFields = [
            navigator.contacts.fieldType.displayName,
            navigator.contacts.fieldType.name,
            navigator.contacts.fieldType.phoneNumbers,
            navigator.contacts.fieldType.emails,
            navigator.contacts.fieldType.addresses,
            navigator.contacts.fieldType.organizations
        ];
        options.hasPhoneNumber = false;

        navigator.contacts.find(
            ['displayName', 'name', 'phoneNumbers', 'emails', 'addresses', 'organizations'],
            function (contacts) {
                tousContacts = contacts.sort(function (a, b) {
                    var na = getNomComplet(a).toLowerCase();
                    var nb = getNomComplet(b).toLowerCase();
                    return na.localeCompare(nb);
                });
                afficherListeContacts(tousContacts);
            },
            function (err) {
                console.error('Erreur contacts: ', err);
                afficherToast('Erreur lors du chargement des contacts.');
                $('#liste-contacts').empty().listview('refresh');
                $('#msg-vide').show();
            },
            options
        );
    }

    function getNomComplet(contact) {
        if (contact.displayName && contact.displayName.trim() !== '') {
            return contact.displayName;
        }
        if (contact.name) {
            var parties = [];
            if (contact.name.givenName) parties.push(contact.name.givenName);
            if (contact.name.familyName) parties.push(contact.name.familyName);
            if (parties.length > 0) return parties.join(' ');
        }
        return '(Sans nom)';
    }

    function getPremierTelephone(contact) {
        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
            return contact.phoneNumbers[0].value;
        }
        return '';
    }

    function getPremierEmail(contact) {
        if (contact.emails && contact.emails.length > 0) {
            return contact.emails[0].value;
        }
        return '';
    }

    // ===== AFFICHAGE DE LA LISTE =====

    function afficherListeContacts(contacts) {
        var $liste = $('#liste-contacts');
        $liste.empty();
        $('#nb-contacts').text(contacts.length + ' contact(s)');

        if (contacts.length === 0) {
            $('#msg-vide').show();
            $liste.listview('refresh');
            return;
        }

        $('#msg-vide').hide();
        var derniereLettre = '';

        $.each(contacts, function (i, contact) {
            var nom = getNomComplet(contact);
            var tel = getPremierTelephone(contact);
            var initiales = getInitiales(nom);
            var couleur = getCouleurIndex(nom);
            var premiereLettreNom = nom[0].toUpperCase();

            // Séparateur alphabétique
            if (premiereLettreNom !== derniereLettre) {
                derniereLettre = premiereLettreNom;
                var $sep = $('<li class="separateur-alpha">' + premiereLettreNom + '</li>');
                $liste.append($sep);
            }

            var $item = $('<li>').addClass('ui-li-has-thumb');
            var $lien = $('<a href="#" class="contact-item"></a>');

            $lien.html(
                '<div class="contact-avatar couleur-' + couleur + '">' + initiales + '</div>' +
                '<div class="contact-info">' +
                '  <div class="contact-nom">' + $('<span>').text(nom).html() + '</div>' +
                '  <div class="contact-tel">' + (tel ? $('<span>').text(tel).html() : '<em>Pas de téléphone</em>') + '</div>' +
                '</div>' +
                '<i class="fa fa-chevron-right contact-fleche"></i>'
            );

            $lien.on('click', function (e) {
                e.preventDefault();
                ouvrirActionsContact(contact);
            });

            $item.append($lien);
            $liste.append($item);
        });

        $liste.listview('refresh');
    }

    // ===== POPUP ACTIONS CONTACT =====

    function ouvrirActionsContact(contact) {
        contactCourant = contact;
        $('#popup-action-nom').text(getNomComplet(contact));
        $('#popup-actions-contact').popup('open', { positionTo: 'window' });
    }

    // ===== RECHERCHE =====

    function filtrerContacts(terme) {
        if (!terme || terme.trim() === '') {
            afficherListeContacts(tousContacts);
            return;
        }

        var termeLower = terme.trim().toLowerCase();
        var filtres = tousContacts.filter(function (c) {
            var nom = getNomComplet(c).toLowerCase();
            var tel = getPremierTelephone(c);
            var email = getPremierEmail(c).toLowerCase();
            return nom.indexOf(termeLower) !== -1 ||
                tel.indexOf(termeLower) !== -1 ||
                email.indexOf(termeLower) !== -1;
        });

        afficherListeContacts(filtres);
    }

    // ===== DÉTAIL D'UN CONTACT =====

    function ouvrirDetail(contact) {
        contactCourant = contact;
        var nom = getNomComplet(contact);
        var initiales = getInitiales(nom);
        var couleur = getCouleurIndex(nom);

        // Avatar
        var $avatar = $('#avatar-detail');
        $avatar.attr('class', 'avatar-cercle avatar-grand couleur-' + couleur);
        $('#detail-initiales').text(initiales);

        // Nom et organisation
        $('#detail-titre').text(nom);
        $('#detail-nom-complet').text(nom);

        var org = '';
        if (contact.organizations && contact.organizations.length > 0) {
            var o = contact.organizations[0];
            var parties = [];
            if (o.title) parties.push(o.title);
            if (o.name) parties.push(o.name);
            org = parties.join(' - ');
        }
        $('#detail-organisation').text(org);

        // Actions rapides
        var tel = getPremierTelephone(contact);
        var email = getPremierEmail(contact);

        $('#action-appel').attr('href', tel ? 'tel:' + tel : '#');
        $('#action-sms').attr('href', tel ? 'sms:' + tel : '#');
        $('#action-email').attr('href', email ? 'mailto:' + email : '#');

        if (!tel) {
            $('#action-appel, #action-sms').addClass('disabled').css('opacity', '0.4');
        } else {
            $('#action-appel, #action-sms').removeClass('disabled').css('opacity', '1');
        }
        if (!email) {
            $('#action-email').addClass('disabled').css('opacity', '0.4');
        } else {
            $('#action-email').removeClass('disabled').css('opacity', '1');
        }

        // Infos détaillées
        var $infos = $('#detail-infos');
        $infos.empty();

        // Téléphones
        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
            $.each(contact.phoneNumbers, function (i, tel) {
                var type = tel.type || 'Téléphone';
                $infos.append(creerInfoItem('fa-phone', type, tel.value));
            });
        }

        // Emails
        if (contact.emails && contact.emails.length > 0) {
            $.each(contact.emails, function (i, mail) {
                var type = mail.type || 'Email';
                $infos.append(creerInfoItem('fa-envelope', type, mail.value));
            });
        }

        // Adresses
        if (contact.addresses && contact.addresses.length > 0) {
            $.each(contact.addresses, function (i, adr) {
                var adresseStr = [adr.streetAddress, adr.locality, adr.country]
                    .filter(Boolean).join(', ');
                if (adresseStr) {
                    $infos.append(creerInfoItem('fa-map-marker', adr.type || 'Adresse', adresseStr));
                }
            });
        }

        // Organisation
        if (contact.organizations && contact.organizations.length > 0) {
            $.each(contact.organizations, function (i, org) {
                if (org.name) {
                    $infos.append(creerInfoItem('fa-building', 'Organisation', org.name));
                }
                if (org.title) {
                    $infos.append(creerInfoItem('fa-briefcase', 'Poste', org.title));
                }
            });
        }

        $infos.listview('refresh');
        $.mobile.changePage('#page-detail', { transition: 'slide' });
    }

    function creerInfoItem(icone, label, valeur) {
        return $('<li>').html(
            '<i class="fa ' + icone + '" style="float:left;margin-right:12px;margin-top:4px;color:#0078d4;font-size:1.2em;"></i>' +
            '<div class="info-label">' + $('<span>').text(label).html() + '</div>' +
            '<div class="info-valeur">' + $('<span>').text(valeur).html() + '</div>'
        );
    }

    // ===== AJOUTER UN CONTACT =====

    function sauvegarderNouveauContact(e) {
        e.preventDefault();

        var prenom = $('#add-prenom').val().trim();
        var nom = $('#add-nom').val().trim();

        if (!prenom && !nom) {
            afficherToast('Veuillez saisir au moins un prénom ou un nom.');
            return;
        }

        var telMobile = $('#add-tel-mobile').val().trim();
        var telFixe = $('#add-tel-fixe').val().trim();
        var email = $('#add-email').val().trim();
        var adresse = $('#add-adresse').val().trim();
        var organisation = $('#add-organisation').val().trim();
        var poste = $('#add-poste').val().trim();

        if (typeof navigator.contacts === 'undefined') {
            // Mode simulation
            var fakeContact = {
                id: Date.now().toString(),
                displayName: (prenom + ' ' + nom).trim(),
                name: { givenName: prenom, familyName: nom, formatted: (prenom + ' ' + nom).trim() },
                phoneNumbers: [],
                emails: [],
                addresses: [],
                organizations: []
            };
            if (telMobile) fakeContact.phoneNumbers.push({ type: 'mobile', value: telMobile });
            if (telFixe) fakeContact.phoneNumbers.push({ type: 'work', value: telFixe });
            if (email) fakeContact.emails.push({ type: 'home', value: email });
            if (adresse) fakeContact.addresses.push({ streetAddress: adresse });
            if (organisation || poste) fakeContact.organizations.push({ name: organisation, title: poste });

            tousContacts.push(fakeContact);
            tousContacts.sort(function (a, b) {
                return getNomComplet(a).localeCompare(getNomComplet(b));
            });
            afficherListeContacts(tousContacts);
            $('#form-ajouter')[0].reset();
            afficherToast('Contact ajouté avec succès !');
            $.mobile.changePage('#page-liste', { transition: 'slide', reverse: true });
            return;
        }

        var contact = navigator.contacts.create();
        contact.name = new ContactName();
        contact.name.givenName = prenom;
        contact.name.familyName = nom;
        contact.name.formatted = (prenom + ' ' + nom).trim();
        contact.displayName = contact.name.formatted;

        if (telMobile || telFixe) {
            contact.phoneNumbers = [];
            if (telMobile) contact.phoneNumbers.push(new ContactField('mobile', telMobile, true));
            if (telFixe) contact.phoneNumbers.push(new ContactField('work', telFixe, false));
        }

        if (email) {
            contact.emails = [new ContactField('home', email, true)];
        }

        if (adresse) {
            var adr = new ContactAddress();
            adr.streetAddress = adresse;
            contact.addresses = [adr];
        }

        if (organisation || poste) {
            var org = new ContactOrganization();
            org.name = organisation;
            org.title = poste;
            contact.organizations = [org];
        }

        contact.save(
            function () {
                chargerContacts();
                $('#form-ajouter')[0].reset();
                afficherToast('Contact ajouté avec succès !');
                $.mobile.changePage('#page-liste', { transition: 'slide', reverse: true });
            },
            function (err) {
                console.error('Erreur sauvegarde: ', err);
                afficherToast("Erreur lors de l'ajout du contact.");
            }
        );
    }

    // ===== MODIFIER UN CONTACT =====

    function ouvrirFormModification() {
        if (!contactCourant) return;

        var prenom = '', nom = '';
        if (contactCourant.name) {
            prenom = contactCourant.name.givenName || '';
            nom = contactCourant.name.familyName || '';
        }

        $('#edit-contact-id').val(contactCourant.id);
        $('#edit-prenom').val(prenom);
        $('#edit-nom').val(nom);

        // Téléphones
        var telMobile = '', telFixe = '';
        if (contactCourant.phoneNumbers) {
            $.each(contactCourant.phoneNumbers, function (i, t) {
                var type = (t.type || '').toLowerCase();
                if (type === 'mobile' || type === 'cell' || i === 0) {
                    if (!telMobile) telMobile = t.value;
                } else {
                    if (!telFixe) telFixe = t.value;
                }
            });
        }
        $('#edit-tel-mobile').val(telMobile);
        $('#edit-tel-fixe').val(telFixe);

        // Email
        $('#edit-email').val(getPremierEmail(contactCourant));

        // Adresse
        var adresse = '';
        if (contactCourant.addresses && contactCourant.addresses.length > 0) {
            var a = contactCourant.addresses[0];
            adresse = [a.streetAddress, a.locality, a.country].filter(Boolean).join(', ');
        }
        $('#edit-adresse').val(adresse);

        // Organisation
        var organisation = '', poste = '';
        if (contactCourant.organizations && contactCourant.organizations.length > 0) {
            organisation = contactCourant.organizations[0].name || '';
            poste = contactCourant.organizations[0].title || '';
        }
        $('#edit-organisation').val(organisation);
        $('#edit-poste').val(poste);

        // Avatar
        var nom_complet = getNomComplet(contactCourant);
        var couleur = getCouleurIndex(nom_complet);
        $('#avatar-modifier')
            .attr('class', 'avatar-cercle couleur-' + couleur)
            .html('<span>' + getInitiales(nom_complet) + '</span>');

        $.mobile.changePage('#page-modifier', { transition: 'slide' });
    }

    function sauvegarderModification(e) {
        e.preventDefault();

        var prenom = $('#edit-prenom').val().trim();
        var nom = $('#edit-nom').val().trim();

        if (!prenom && !nom) {
            afficherToast('Veuillez saisir au moins un prénom ou un nom.');
            return;
        }

        var telMobile = $('#edit-tel-mobile').val().trim();
        var telFixe = $('#edit-tel-fixe').val().trim();
        var email = $('#edit-email').val().trim();
        var adresse = $('#edit-adresse').val().trim();
        var organisation = $('#edit-organisation').val().trim();
        var poste = $('#edit-poste').val().trim();

        if (typeof navigator.contacts === 'undefined') {
            // Mode simulation
            var idx = tousContacts.indexOf(contactCourant);
            if (idx !== -1) {
                var updated = tousContacts[idx];
                updated.displayName = (prenom + ' ' + nom).trim();
                if (!updated.name) updated.name = {};
                updated.name.givenName = prenom;
                updated.name.familyName = nom;
                updated.name.formatted = updated.displayName;
                updated.phoneNumbers = [];
                if (telMobile) updated.phoneNumbers.push({ type: 'mobile', value: telMobile });
                if (telFixe) updated.phoneNumbers.push({ type: 'work', value: telFixe });
                updated.emails = email ? [{ type: 'home', value: email }] : [];
                updated.addresses = adresse ? [{ streetAddress: adresse }] : [];
                updated.organizations = (organisation || poste) ? [{ name: organisation, title: poste }] : [];
                contactCourant = updated;
            }
            tousContacts.sort(function (a, b) {
                return getNomComplet(a).localeCompare(getNomComplet(b));
            });
            afficherListeContacts(tousContacts);
            afficherToast('Contact modifié avec succès !');
            ouvrirDetail(contactCourant);
            return;
        }

        // Mise à jour sur l'appareil réel
        if (!contactCourant) return;

        contactCourant.name = new ContactName();
        contactCourant.name.givenName = prenom;
        contactCourant.name.familyName = nom;
        contactCourant.name.formatted = (prenom + ' ' + nom).trim();
        contactCourant.displayName = contactCourant.name.formatted;

        contactCourant.phoneNumbers = [];
        if (telMobile) contactCourant.phoneNumbers.push(new ContactField('mobile', telMobile, true));
        if (telFixe) contactCourant.phoneNumbers.push(new ContactField('work', telFixe, false));

        contactCourant.emails = email ? [new ContactField('home', email, true)] : [];

        if (adresse) {
            var adr = new ContactAddress();
            adr.streetAddress = adresse;
            contactCourant.addresses = [adr];
        } else {
            contactCourant.addresses = [];
        }

        if (organisation || poste) {
            var org = new ContactOrganization();
            org.name = organisation;
            org.title = poste;
            contactCourant.organizations = [org];
        } else {
            contactCourant.organizations = [];
        }

        contactCourant.save(
            function (savedContact) {
                contactCourant = savedContact;
                chargerContacts();
                afficherToast('Contact modifié avec succès !');
                ouvrirDetail(savedContact);
            },
            function (err) {
                console.error('Erreur modification: ', err);
                afficherToast('Erreur lors de la modification du contact.');
            }
        );
    }

    // ===== SUPPRIMER UN CONTACT =====

    function demanderSuppression() {
        if (!contactCourant) return;
        var nom = getNomComplet(contactCourant);
        $('#popup-message').text('Supprimer "' + nom + '" ?');
        $('#popup-confirmer').popup('open', { positionTo: 'window' });
    }

    function executerSuppression() {
        if (typeof navigator.contacts === 'undefined') {
            var idx = tousContacts.indexOf(contactCourant);
            if (idx !== -1) tousContacts.splice(idx, 1);
            contactCourant = null;
            afficherListeContacts(tousContacts);
            afficherToast('Contact supprimé.');
            $.mobile.changePage('#page-liste', { transition: 'slide', reverse: true });
            return;
        }

        contactCourant.remove(
            function () {
                chargerContacts();
                contactCourant = null;
                afficherToast('Contact supprimé avec succès.');
                $.mobile.changePage('#page-liste', { transition: 'slide', reverse: true });
            },
            function (err) {
                console.error('Erreur suppression: ', err);
                afficherToast('Erreur lors de la suppression.');
            }
        );
    }

    function supprimerContactConfirme() {
        $('#popup-confirmer').popup('close');
        executerSuppression();
    }

    // ===== SIMULATION (mode navigateur sans Cordova) =====

    function simulerContacts() {
        tousContacts = [
            {
                id: '1', displayName: 'Jean Dupont',
                name: { givenName: 'Jean', familyName: 'Dupont', formatted: 'Jean Dupont' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 90 12 34 56' }],
                emails: [{ type: 'home', value: 'jean.dupont@email.com' }],
                addresses: [{ streetAddress: '12 Rue du Lac, Yaoundé' }],
                organizations: [{ name: 'TechCorp', title: 'Développeur' }]
            },
            {
                id: '2', displayName: 'Marie Ekane',
                name: { givenName: 'Marie', familyName: 'Ekane', formatted: 'Marie Ekane' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 75 43 21 09' }, { type: 'work', value: '+237 2 22 11 33 44' }],
                emails: [{ type: 'work', value: 'marie.ekane@societe.cm' }],
                addresses: [],
                organizations: [{ name: 'Ministère de la Santé', title: 'Médecin' }]
            },
            {
                id: '3', displayName: 'Alain Mballa',
                name: { givenName: 'Alain', familyName: 'Mballa', formatted: 'Alain Mballa' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 51 78 90 12' }],
                emails: [],
                addresses: [{ streetAddress: 'Douala, Akwa' }],
                organizations: []
            },
            {
                id: '4', displayName: 'Fatima Ngom',
                name: { givenName: 'Fatima', familyName: 'Ngom', formatted: 'Fatima Ngom' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 62 34 56 78' }],
                emails: [{ type: 'home', value: 'fatima.ngom@gmail.com' }],
                addresses: [],
                organizations: [{ name: 'Banque Atlantique', title: 'Comptable' }]
            },
            {
                id: '5', displayName: 'Paul Beti',
                name: { givenName: 'Paul', familyName: 'Beti', formatted: 'Paul Beti' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 99 00 11 22' }],
                emails: [{ type: 'home', value: 'paul.beti@yahoo.fr' }],
                addresses: [{ streetAddress: 'Bafoussam, Kamdem' }],
                organizations: []
            },
            {
                id: '6', displayName: 'Sophie Tankou',
                name: { givenName: 'Sophie', familyName: 'Tankou', formatted: 'Sophie Tankou' },
                phoneNumbers: [{ type: 'mobile', value: '+237 6 88 77 66 55' }],
                emails: [{ type: 'work', value: 'sophietankou@etu.univ-yde1.cm' }],
                addresses: [],
                organizations: [{ name: 'Université de Yaoundé I', title: 'Étudiante' }]
            }
        ];

        tousContacts.sort(function (a, b) {
            return getNomComplet(a).localeCompare(getNomComplet(b));
        });

        afficherListeContacts(tousContacts);
        afficherToast('Mode démo : contacts simulés chargés.');
    }

    // ===== INITIALISATION =====

    function init() {
        // Chargement initial automatique
        chargerContacts();

        // Bouton "Charger les contacts"
        $('#btn-charger').on('click', function (e) {
            e.preventDefault();
            chargerContacts();
        });

        // Recherche en temps réel
        $('#recherche-contact').on('keyup input', function () {
            filtrerContacts($(this).val());
        });

        // Formulaire Ajouter
        $('#form-ajouter').on('submit', sauvegarderNouveauContact);

        // Formulaire Modifier
        $('#form-modifier').on('submit', sauvegarderModification);

        // Boutons ouvrir modification
        $('#btn-modifier, #btn-modifier-header').on('click', function (e) {
            e.preventDefault();
            ouvrirFormModification();
        });

        // Bouton annuler modification
        $('#btn-annuler-modif').on('click', function () {
            $.mobile.changePage('#page-detail', { transition: 'slide', reverse: true });
        });

        // Bouton supprimer
        $('#btn-supprimer').on('click', function (e) {
            e.preventDefault();
            demanderSuppression();
        });

        // Confirmation suppression (depuis page-detail)
        $('#popup-confirmer-oui').on('click', function (e) {
            e.preventDefault();
            supprimerContactConfirme();
        });

        // Actions depuis la liste (popup-actions-contact)
        $('#action-voir-detail').on('click', function (e) {
            e.preventDefault();
            $('#popup-actions-contact').popup('close');
            setTimeout(function () { ouvrirDetail(contactCourant); }, 300);
        });

        $('#action-modifier-liste').on('click', function (e) {
            e.preventDefault();
            $('#popup-actions-contact').popup('close');
            setTimeout(function () { ouvrirFormModification(); }, 300);
        });

        $('#action-supprimer-liste').on('click', function (e) {
            e.preventDefault();
            $('#popup-actions-contact').popup('close');
            setTimeout(function () {
                $('#popup-msg-liste').text('Supprimer "' + getNomComplet(contactCourant) + '" ?');
                $('#popup-confirmer-liste').popup('open', { positionTo: 'window' });
            }, 300);
        });

        // Confirmation suppression depuis liste
        $('#popup-liste-oui').on('click', function (e) {
            e.preventDefault();
            $('#popup-confirmer-liste').popup('close');
            setTimeout(function () { executerSuppression(); }, 300);
        });

        // Reset avatar sur form ajouter
        $('#form-ajouter').on('reset', function () {
            $('#avatar-ajouter').attr('class', 'avatar-cercle').html('<i class="fa fa-user fa-3x"></i>');
        });

        // Mise à jour avatar en temps réel sur le formulaire ajout
        $('#add-prenom, #add-nom').on('input', function () {
            var prenom = $('#add-prenom').val().trim();
            var nom = $('#add-nom').val().trim();
            var nomComplet = (prenom + ' ' + nom).trim();
            if (nomComplet) {
                var initiales = getInitiales(nomComplet);
                var couleur = getCouleurIndex(nomComplet);
                $('#avatar-ajouter')
                    .attr('class', 'avatar-cercle couleur-' + couleur)
                    .html('<span style="font-size:1.8em;font-weight:bold;">' + initiales + '</span>');
            } else {
                $('#avatar-ajouter').attr('class', 'avatar-cercle').html('<i class="fa fa-user fa-3x"></i>');
            }
        });
    }

    // ===== DÉMARRAGE =====

    $(document).on('deviceready', function () {
        init();
    });

    // Fallback si pas de Cordova (navigateur)
    $(document).ready(function () {
        if (typeof cordova === 'undefined') {
            init();
        }
    });

})();

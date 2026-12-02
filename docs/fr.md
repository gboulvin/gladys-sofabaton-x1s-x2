# Sofabaton X1S / X2

Pilotez vos télécommandes universelles Sofabaton X1S / X2 depuis Gladys, en local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Sofabaton X1S / X2** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Saisissez l'**adresse IP du hub** et l'**adresse de la machine qui exécute Gladys**. Le hub n'accepte pas de connexion : l'intégration lui demande en UDP (port 8102) de se reconnecter, puis le hub se connecte au **port d'écoute** (TCP 8100). Le conteneur doit donc être joignable par le hub sur ce port (réseau hôte, ou port publié). Utilisez **Tester la connexion** pour vérifier.

## Utilisation

Une fois connecté, le hub apparaît dans l'onglet Découverte sous le nom **Sofabaton hub** : un interrupteur par activité (allumé = démarrée, éteint = arrêtée, l'état suit le hub) et un bouton **Power off**. Un seul hub est géré.

## Scènes et tableaux de bord

- **Déclencheurs** : _Activité changée_ (filtre sur le nom ; variables : activity, activity_id, previous_activity, running) et _Connexion du hub modifiée_.
- **Actions** : _Démarrer une activité_ (nom ou id), _Tout éteindre_, _Envoyer une commande_ (id de l'appareil et code de touche, 0 à 255).
- **Widget** _Hub Sofabaton_ : connexion, activité en cours et bouton d'extinction.

## Limite connue

Le protocole a été écrit d'après la documentation de la communauté, sans hub à disposition : les codes d'opération et les charges utiles (`src/hub/protocol.js`) devront peut-être être ajustés après une capture sur un vrai X1S / X2. Merci de signaler vos observations.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-sofabaton-x1s-x2/issues).

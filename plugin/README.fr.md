# discord-mcp

> Ceci est la traduction française de [README.md](README.md), faite à partir du texte anglais de `main` au commit `785a304` (2026-12-17, après la v2.7.1). Le texte anglais est la source : en cas de différence entre les deux, c'est lui qui fait foi. Le code, les commandes, les variables d'environnement, les noms d'outils, le JSON, le TOML et les URL ne sont pas traduits.

Administrez et modérez un serveur Discord depuis Claude Code, avec un bot qui vous appartient. Le plugin lance depuis npm le serveur discord-mcp, dans la même version que le plugin, et ajoute deux skills.

Ni affilié à Discord ni approuvé par Discord. Ce plugin n'est pas le plugin Discord de type channel : il ne transmet pas les messages Discord à votre session. Il donne à Claude des outils pour lire et gérer un serveur.

## Prérequis

- Claude Code. Les outils se chargent dans le terminal, les extensions d'IDE et l'onglet Code de Claude Desktop. Dans le chat Claude et dans Cowork, seules les skills se chargent.
- Node.js 22 ou plus récent, pour `npx`.
- Un bot Discord sur votre serveur. Créez-le dans le Discord Developer Portal et copiez son token. Activez-y les intents Server Members et Message Content si vous avez besoin de la liste des membres et du texte des messages.

## Installation

Dans une session Claude Code :

```text
/plugin install discord-mcp --marketplace PaSympa/discord-mcp
```

Claude Code ajoute la marketplace `pasympa` après votre confirmation, puis ouvre le plugin pour que vous l'installiez. Il faut Claude Code 2.1.275 ou plus récent. Sur une version plus ancienne, lancez `/plugin marketplace add PaSympa/discord-mcp`, puis `/plugin install discord-mcp@pasympa`.

Saisissez ensuite le token du bot quand Claude Code le demande. Claude Code le stocke dans le gestionnaire d'identifiants sécurisé de votre système, pas dans `settings.json`. Si vous ignorez cette demande, le serveur reste désactivé jusqu'à ce que vous définissiez le token.

Depuis votre shell, `claude plugin install discord-mcp --marketplace PaSympa/discord-mcp` installe le plugin sans démarrer de session (Claude Code 2.1.292 ou plus récent). La commande ne demande pas le token : définissez-le comme indiqué ci-dessous.

Pour définir ou changer le token et les autres réglages, lancez `/plugin configure discord-mcp@pasympa`. Si vous avez installé le plugin depuis une autre marketplace, utilisez le nom de cette marketplace à la place de `pasympa`. Redémarrez Claude Code après avoir défini ou changé le token.

Réglages :

- Toolsets : limiter les outils aux domaines dont vous avez besoin, par exemple `discovery,messages`.
- Read-only mode (mode lecture seule) : n'exposer que les outils qui ne modifient rien.
- Confirm destructive calls (confirmer les appels destructifs) : vous demander votre accord avant un appel réel de l'un des six outils qui prévisualisent par défaut, quand Claude Code prend en charge le formulaire. Désactivez ce réglage pour les exécutions où personne ne peut répondre, comme `claude -p` sans hook `Elicitation`.
- Allowed guilds (serveurs autorisés) : rejeter chaque appel qui cible un identifiant de serveur que vous n'avez pas listé, et chaque message privé à un utilisateur qui n'est membre d'aucun serveur listé.
- Intents Message Content et Server Members : les désactiver s'ils sont désactivés dans le Developer Portal.
- Upload folders (dossiers d'envoi) : permettre aux outils d'envoi de joindre des fichiers de ces dossiers par leur chemin, par exemple `/home/me/discord-uploads`. Vide, ce réglage fait refuser tout chemin, tandis que les fichiers en base64 fonctionnent toujours.

Si vous avez déjà ajouté discord-mcp avec `claude mcp add`, supprimez cette entrée. Sinon, chaque outil est chargé deux fois.

## Skills

- `/discord-mcp:channel-digest` résume un salon, un fil ou un forum : sujets, décisions, questions ouvertes et messages qui demandent l'intervention d'un modérateur. Le récapitulatif n'est publié qu'après votre approbation de son texte.
- `/discord-mcp:moderation-sweep` passe un salon en revue à la recherche de spam, d'arnaques, de raids et d'abus, et propose des actions numérotées. Rien n'est appliqué avant votre approbation, et les actions de masse sont d'abord prévisualisées par une simulation (dry run).

## Exemples de prompts

- « Résume ce qui s'est passé dans #support cette semaine et liste les questions restées sans réponse. »
- « Un raid de spam vient de toucher #general. Prévisualise le nettoyage, puis supprime le spam. »
- « Montre-moi tous les rôles qui ont la permission Administrateur et tous les salons où @everyone se voit refuser Voir les salons. »
- « Programme un appel communautaire vendredi prochain à 20 h et annonce-le dans #announcements. »

## Données et vie privée

Le serveur tourne sur votre machine. Il se connecte à l'API Discord avec le token de votre bot et n'envoie rien au mainteneur : ni télémétrie, ni mesure d'audience. Il n'écrit rien sur le disque. Il ne lit un fichier que dans les dossiers du réglage Upload folders, quand un outil d'envoi le nomme.

Il contacte aussi deux autres destinations. Au lancement, `npx` télécharge depuis npm le paquet dans sa version fixée. Une icône de rôle, un avatar de webhook ou une image de couverture d'événement donnés par URL sont téléchargés depuis cette URL, puis envoyés à Discord. Le plugin déclare `discord.com`, `*.discord.gg` et `registry.npmjs.org` dans `network.hosts`, mais pas les hôtes de ces URL, puisque c'est vous qui les choisissez.

Ce que Claude lit sur Discord entre dans votre conversation et part chez votre fournisseur de modèle, selon ses propres conditions. Tous les détails : [politique de confidentialité](https://pasympa.github.io/discord-mcp/privacy/).

## Sécurité

Le bot ne peut faire que ce que ses permissions Discord autorisent. La suppression en masse, le bannissement en masse, l'ajout et le retrait de rôle en masse, la purge des membres et la suppression de salon s'exécutent en simulation, sauf si vous confirmez. Quand Claude Code peut afficher un formulaire, un appel réel de l'un de ces outils vous demande aussi d'abord de confirmer dans ce formulaire, sauf si vous désactivez Confirm destructive calls. Chaque outil déclare s'il est en lecture seule ou destructif.

## Liens

- Documentation : https://pasympa.github.io/discord-mcp/
- Code source et liste complète des outils : https://github.com/PaSympa/discord-mcp
- Issues : https://github.com/PaSympa/discord-mcp/issues
- Licence : MIT

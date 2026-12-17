# Politique de sécurité

> Ceci est la traduction française de [SECURITY.md](../../SECURITY.md), faite à partir du texte anglais de `main` au commit `785a304` (2026-12-17, après la v2.7.1). Le texte anglais est la source : en cas de différence entre les deux, c'est lui qui fait foi. Le code, les commandes, les variables d'environnement, les noms d'outils, le JSON, le TOML et les URL ne sont pas traduits.

## Signaler une vulnérabilité

Si vous découvrez une vulnérabilité de sécurité dans ce projet, signalez-la de manière responsable :

1. **N'ouvrez pas** d'issue GitHub publique
2. Utilisez les [GitHub Security Advisories](https://github.com/PaSympa/discord-mcp/security/advisories/new) (signalement privé au mainteneur)
3. Joignez une description de la vulnérabilité et les étapes pour la reproduire

## Sécurité du token du bot

- Ne commitez jamais le token de votre bot Discord dans un gestionnaire de versions
- Utilisez des variables d'environnement ou un fichier `.env` (déjà présent dans `.gitignore`)
- Renouvelez votre token immédiatement s'il est un jour exposé
- Ne donnez au bot que les permissions dont il a besoin pour votre usage

## Mode HTTP

Par défaut, le serveur parle MCP sur stdio et n'ouvre aucun port. `DISCORD_MCP_TRANSPORT=http` active à la place un endpoint Streamable HTTP sur `/mcp`.

- Chaque requête doit porter `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. Le serveur ne démarre pas sans ce token, avec un token de moins de 32 caractères, ou avec un token égal à `DISCORD_TOKEN`. `openssl rand -hex 32` en donne un qui convient. Quiconque le détient agit en tant que votre bot.
- Par défaut, le serveur écoute sur `127.0.0.1:3000`, qui n'accepte que les connexions venant de cette machine.
- Le `Host` d'une requête doit être `localhost`, `127.0.0.1`, `[::1]` ou un nom listé dans `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Toute requête qui porte un en-tête `Origin` est refusée : une page web ne peut donc pas joindre le serveur, même par DNS rebinding.
- Le token est statique : il n'y a pas d'OAuth. Le serveur parle HTTP en clair. Ne publiez jamais le port sur Internet. Pour le joindre depuis une autre machine, placez-le derrière un reverse proxy ou un tunnel qui termine le TLS.
- Un `path` de fichier local est refusé, même si `DISCORD_UPLOAD_DIRS` est défini, sauf avec `DISCORD_UPLOAD_OVER_HTTP=true`. Sinon, chaque détenteur du token pourrait publier sur Discord les fichiers de ces dossiers.

Détails : section [Sécurité en HTTP](https://github.com/PaSympa/discord-mcp/blob/main/docs/fr/README.md#sécurité-en-http) du README.

## Fichiers locaux

Par défaut, le serveur ne joint aucun fichier du disque. `DISCORD_UPLOAD_DIRS` liste les dossiers depuis lesquels les outils d'envoi peuvent joindre des fichiers, par `path`.

- Une entrée relative ou une racine du système de fichiers arrête le serveur au démarrage. Une entrée relative serait résolue par rapport au dossier dans lequel le client démarre le serveur.
- Un chemin est d'abord vérifié tel qu'il est écrit par rapport aux dossiers, avant tout accès au disque, puis de nouveau une fois les liens résolus. Un lien qui sort des dossiers est refusé.
- Fichier absent, chemin extérieur, dossier ou lien qui sort : tous les refus ont le même texte, si bien qu'un appelant ne peut pas sonder le disque.
- Le fichier est ouvert sans suivre de lien. Le serveur vérifie ensuite que son chemin réel mène toujours à ce même fichier, et le lit par ce seul descripteur. Un fichier remplacé après la vérification n'est pas celui qui est envoyé.
- L'ouverture sans suivi des liens n'existe que sous POSIX. Windows n'a pas d'option équivalente : la vérification faite après l'ouverture y est donc la seule protection.
- Ensemble, les fichiers d'un même appel sont limités à un peu moins de 1 MiB. Un fichier plus gros est refusé avant d'être lu. Un fichier vide est refusé.
- Ne listez que des dossiers destinés au partage. Quiconque pilote les outils, une injection de prompt comprise, peut publier n'importe quel fichier qui s'y trouve.
- **Limite.** Quiconque peut écrire dans un dossier listé peut faire envoyer par le serveur un fichier situé hors de ce dossier. Un lien physique (hard link) le permet, tout comme un dossier remplacé pendant l'appel. Ne listez que des dossiers où des processus non fiables ne peuvent pas écrire.

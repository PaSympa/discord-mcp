<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../.github/assets/banner-dark.png">
  <img alt="discord-mcp : laissez votre assistant IA gérer votre serveur Discord" src="../../.github/assets/banner-light.png" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![npm downloads](https://img.shields.io/npm/dm/@pasympa/discord-mcp)](https://www.npmjs.com/package/@pasympa/discord-mcp)
[![Docs](https://img.shields.io/badge/docs-pasympa.github.io-5865F2)](https://pasympa.github.io/discord-mcp/)
[![License](https://img.shields.io/github/license/PaSympa/discord-mcp)](../../LICENSE)
[![discord-mcp MCP server](https://glama.ai/mcp/servers/PaSympa/discord-mcp/badges/score.svg)](https://glama.ai/mcp/servers/PaSympa/discord-mcp)
[![Canopii Trust Score](https://index.canopii.dev/api/badge/io.github.PaSympa/discord-mcp)](https://index.canopii.dev/server/io.github.PaSympa/discord-mcp)

[![Install in VS Code](../../.github/assets/install-vscode.svg)](https://vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D)
[![Install in VS Code Insiders](../../.github/assets/install-vscode-insiders.svg)](https://insiders.vscode.dev/redirect/mcp/install?name=discord&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22discord_token%22%2C%22description%22%3A%22Discord%20bot%20token%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pasympa%2Fdiscord-mcp%22%5D%2C%22env%22%3A%7B%22DISCORD_TOKEN%22%3A%22%24%7Binput%3Adiscord_token%7D%22%7D%7D&quality=insiders)
[![Install in Cursor](../../.github/assets/install-cursor.svg)](https://cursor.com/install-mcp?name=discord&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBwYXN5bXBhL2Rpc2NvcmQtbWNwIl0sImVudiI6eyJESVNDT1JEX1RPS0VOIjoiWU9VUl9CT1RfVE9LRU4ifX0%3D)
[![Install in Claude Desktop](../../.github/assets/install-claude-desktop.svg)](https://github.com/PaSympa/discord-mcp/releases/latest/download/discord-mcp.mcpb)

[English](../../README.md) · [Tiếng Việt](../vi/README.md) · **Français**

</div>

> Ceci est la traduction française de [README.md](../../README.md), faite à partir du texte anglais de `main` au commit `785a304` (2026-12-17, après la v2.7.1). Le texte anglais est la source : en cas de différence entre les deux, c'est lui qui fait foi. Le code, les commandes, les variables d'environnement, les noms d'outils, le JSON, le TOML et les URL ne sont pas traduits.

**discord-mcp** connecte Claude, Codex, Cursor, VS Code et tout autre client MCP à votre serveur Discord, par l'intermédiaire de votre propre bot. Demandez en langage naturel : votre assistant lit les salons, répond, modère, et gère les rôles, les salons, les forums et les événements, avec 109 outils derrière lui.

## Démonstration

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src="../../.github/assets/demo.webp" alt="Claude Code prévisualise le nettoyage de quatre messages de spam dans #general par une simulation qui liste leurs identifiants, vous demande de confirmer, puis supprime uniquement ces identifiants, tandis qu'un message publié après l'aperçu reste en place" width="100%"></a>
</p>

<p align="center">
  <a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4"><img src="../../.github/assets/demo-makeover.webp" alt="Un prompt transforme un serveur Discord tout neuf en catégories, en salons aux noms ornés d'emojis et en rôles colorés, puis un second prompt publie un embed de bienvenue qui explique chaque rôle" width="100%"></a>
</p>

<p align="center"><a href="https://pasympa.github.io/discord-mcp/assets/demo-full.mp4">Voir la démo complète d'une minute</a> : un serveur vide transformé en trois prompts, puis un nettoyage de spam que vous confirmez.</p>

<sub>Appels faits en direct avec Claude Code et discord-mcp 2.6.1 sur un serveur de démo. Le terminal montre les sessions enregistrées ; les vues Discord sont de vraies captures prises après chaque prompt. Les messages des membres et le spam ont été publiés par un script. Les temps d'attente, les surlignages et les transitions sont montés. Après le nettoyage, la zone du salon au-dessus des messages conservés est masquée : elle contient la carte de bienvenue de Discord, une ligne de date et la ligne d'arrivée du bot.</sub>

## Ce que vous pouvez demander

| Vous voulez                                  | Demandez à votre assistant                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Rattraper son retard sur un salon très actif | « Résume ce qui se passe dans #support et publie un récapitulatif dans #mod-log. »                                 |
| Transformer des retours en suivi             | « Ouvre un forum de suivi des bugs et déclares-y les deux bugs ouverts du récapitulatif. »                         |
| Arrêter un raid de spam sans risque          | « Un raid de spam vient de toucher #general. Prévisualise le nettoyage, puis supprime le spam. »                   |
| Organiser des événements communautaires      | « Programme un appel communautaire vendredi prochain à 20 h, heure de Paris, dans le salon vocal, et annonce-le. » |
| Auditer les permissions                      | « Montre-moi toutes les surcharges de permissions du serveur. »                                                    |
| Accueillir les nouveaux venus                | « Crée une invitation vers #welcome qui expire dans 24 heures. »                                                   |
| Automatiser les notifications                | « Crée un webhook sur #deploys et publie les notes de version sous forme d'embed. »                                |

## Démarrage rapide

1. **Créez un bot.** Dans le [Discord Developer Portal](https://discord.com/developers/applications), créez une application, ouvrez **Bot**, puis **Reset Token**, et copiez le token. Sur la même page, activez **Server Members Intent** et **Message Content Intent**.
2. **Invitez-le sur votre serveur.** Remplacez `YOUR_CLIENT_ID` par l'Application ID affiché dans **General Information**, puis ouvrez le lien :

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=2833846131354871
   ```

   Il demande les permissions utilisées par la plupart des outils. Retirez celles dont vous n'avez pas besoin dans l'écran d'autorisation.

3. **Ajoutez-le à votre client.** Utilisez un des boutons ci-dessus, ou collez ceci dans la configuration MCP de votre client :

   ```json
   {
     "mcpServers": {
       "discord": {
         "command": "npx",
         "args": ["-y", "@pasympa/discord-mcp"],
         "env": {
           "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
         }
       }
     }
   }
   ```

`npx` télécharge et lance le serveur (Node.js 22 ou plus récent) ; il n'y a rien d'autre à installer. Les instructions propres à chaque client sont dans [Clients](#clients).

Vous pouvez aussi l'installer une fois pour toutes avec `npm i -g @pasympa/discord-mcp`, qui ajoute une commande `discord-mcp`. Dans la configuration, mettez `"command": "discord-mcp"` et supprimez `args`. Si le client ne trouve pas la commande, utilisez le chemin complet qu'affiche `which discord-mcp` (`where discord-mcp` sous Windows). Les mises à jour sont alors manuelles : relancez `npm i -g @pasympa/discord-mcp` après chaque nouvelle version.

## N'exposer que le nécessaire

L'ensemble des 109 outils coûte environ 47k tokens de contexte quand un client les charge tous. La plupart des assistants n'en utilisent qu'une partie : indiquez dans `DISCORD_MCP_TOOLSETS` les toolsets (groupes d'outils) dont vous avez besoin.

| Profil                  | `DISCORD_MCP_TOOLSETS`                           | Outils | Contexte    |
| ----------------------- | ------------------------------------------------ | ------ | ----------- |
| Tout (par défaut)       | non définie                                      | 109    | ~47k tokens |
| Assistant de discussion | `discovery,messages`                             | 28     | ~15k tokens |
| Community manager       | `discovery,messages,forums,scheduled_events`     | 45     | ~23k tokens |
| Modérateur              | `discovery,members,moderation,roles,permissions` | 35     | ~13k tokens |
| Audit et statistiques   | `discovery,stats,moderation`                     | 7      | ~3k tokens  |

```json
"env": {
  "DISCORD_TOKEN": "YOUR_BOT_TOKEN",
  "DISCORD_MCP_TOOLSETS": "discovery,messages"
}
```

Les tailles de contexte sont mesurées sur la réponse de `tools/list` (octets divisés par 4). Toolsets : `discovery`, `messages`, `channels`, `permissions`, `members` (avec l'expulsion, le bannissement et l'exclusion temporaire), `roles`, `moderation` (le journal d'audit), `screening`, `stats`, `forums`, `webhooks`, `scheduled_events`, `invites`, `dm`, `polls`. Un toolset apporte tout son module, outils destructifs compris ; un nom inconnu arrête le serveur au démarrage au lieu de tout exposer.

Mettez `DISCORD_MCP_READ_ONLY=true` pour ne garder que les 38 outils annotés `readOnlyHint: true`, soit environ 16k tokens. Ce réglage restreint `DISCORD_MCP_TOOLSETS` au lieu de le remplacer : `discovery,messages` expose alors 12 outils, environ 6k tokens. Une sélection où il ne reste aucun outil en lecture seule, comme `channels` seul, arrête le serveur au démarrage.

## Sécurité

- **Votre bot, vos permissions.** Le serveur ne peut faire que ce que les permissions Discord du bot autorisent.
- **Un aperçu avant les actions de masse.** `discord_bulk_delete_messages`, `discord_bulk_ban`, `discord_bulk_add_role`, `discord_bulk_remove_role`, `discord_prune_members` et `discord_delete_channel` s'exécutent par défaut en simulation (dry run) et indiquent ce qui se passerait. Passez `dry_run: false` pour appliquer. Une suppression en masse reprend alors les identifiants de messages de son aperçu et ne supprime que ceux-là : un message publié après l'aperçu reste en place.
- **Une confirmation avant d'agir.** En stdio, quand le client prend en charge l'élicitation par formulaire (form elicitation), un appel avec `dry_run: false` à l'un de ces six outils vous demande d'abord de confirmer. La question nomme la cible et le nombre : par exemple le salon, les messages et combien ont plus de 14 jours, ou les membres touchés par un changement de rôle. Rien ne change sans votre confirmation. Un refus, une annulation ou l'absence de réponse sous 45 secondes met fin à l'appel, et l'outil indique que rien n'a été modifié. Les clients sans élicitation par formulaire, et le mode HTTP, appliquent l'appel comme avant. Mettez `DISCORD_MCP_CONFIRM=false` pour les exécutions où personne ne peut répondre, comme `claude -p` sans hook `Elicitation`.
- **Restez dans vos serveurs.** `DISCORD_ALLOWED_GUILDS` limite chaque appel aux serveurs (guilds) que vous listez, que la cible soit désignée par serveur, salon, fil, webhook ou invitation. Les outils de messages privés refusent un utilisateur qui n'est membre d'aucun serveur listé, même pour modifier, supprimer ou lire un message privé envoyé avant son départ.
- **Des annotations claires.** Chaque outil déclare `readOnlyHint`, et chaque outil d'écriture déclare `destructiveHint` : les clients peuvent ainsi approuver les lectures automatiquement et demander avant les appels destructifs.
- **Mode lecture seule.** Avec `DISCORD_MCP_READ_ONLY=true`, le serveur ne liste que les outils qui déclarent `readOnlyHint: true`. Un appel à tout autre outil échoue comme pour un outil inconnu. Deux lectures restent sensibles. `discord_list_webhooks` renvoie les tokens des webhooks, et un token permet à n'importe qui de publier par son webhook sans passer par ce serveur. `discord_read_dms` lit les messages privés échangés entre le bot et un utilisateur. Pour masquer les deux, n'incluez pas `webhooks` et `dm` dans `DISCORD_MCP_TOOLSETS`.
- **Des fichiers locaux uniquement depuis les dossiers listés.** Les outils d'envoi ne joignent un fichier par `path` que s'il se trouve dans les dossiers de `DISCORD_UPLOAD_DIRS`, et refusent tout chemin tant que cette variable n'est pas définie. Un chemin hors de ces dossiers, un fichier absent, un dossier ou un lien qui en sort reçoivent le même refus : un appelant ne peut donc pas sonder le disque. Ne listez que des dossiers destinés au partage : quiconque pilote les outils, une injection de prompt comprise, peut publier n'importe quel fichier qui s'y trouve. Quiconque peut écrire dans un dossier listé peut faire envoyer par le serveur un fichier situé hors de ce dossier, avec un lien physique (hard link) ou un dossier remplacé pendant l'appel. Ne listez que des dossiers où des processus non fiables ne peuvent pas écrire. L'ouverture sans suivi des liens n'existe que sous POSIX.
- **Gardez le token hors des fichiers.** Préférez la saisie secrète de votre client (le bouton VS Code demande le token) à un fichier de configuration que vous risquez de commiter.

## Clients

<details>
<summary><strong>Claude Desktop</strong></summary>

**Bundle.** Téléchargez `discord-mcp.mcpb` depuis la [dernière version publiée](https://github.com/PaSympa/discord-mcp/releases/latest) et ouvrez-le. Claude Desktop affiche un écran d'installation : saisissez-y le token du bot. Les autres réglages sont facultatifs et correspondent à la section [Configuration](#configuration). Le bundle s'exécute sur le Node.js intégré à Claude Desktop : il n'y a rien d'autre à installer.

- Sous Windows, il arrive que le fichier ne s'ouvre pas dans Claude Desktop. Installez-le alors depuis **Settings > Extensions > Advanced settings > Install Extension**.
- Après avoir modifié un réglage, quittez puis rouvrez Claude Desktop.
- Le bundle ne se met pas à jour tout seul. Après chaque nouvelle version, téléchargez et ouvrez le nouveau `discord-mcp.mcpb`.

**Fichier de configuration.** Vous pouvez aussi ajouter la configuration de [Démarrage rapide](#démarrage-rapide) à `claude_desktop_config.json`, puis redémarrer Claude Desktop.

- **macOS** : `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows** : `%APPDATA%\Claude\claude_desktop_config.json`

</details>

<details>
<summary><strong>Claude Code</strong></summary>

Le plugin officiel `discord` d'Anthropic pour Claude Code est un [channel](https://code.claude.com/docs/en/channels), en research preview (aperçu de recherche). Il vous permet de discuter depuis Discord avec votre session Claude Code en cours. discord-mcp fait autre chose : il donne à tout client MCP des outils pour administrer et modérer un serveur Discord.

**Plugin.** Dans une session Claude Code, lancez `/plugin install discord-mcp --marketplace PaSympa/discord-mcp`. Claude Code ajoute la marketplace `pasympa` après votre confirmation, puis ouvre le plugin pour que vous l'installiez. Il demande le token du bot et le stocke comme secret, pas dans `settings.json`. Si vous ignorez cette demande, le serveur reste désactivé jusqu'à ce que vous définissiez le token avec `/plugin configure discord-mcp@pasympa`, qui modifie aussi les autres réglages. Redémarrez Claude Code après avoir défini ou changé le token. Le plugin apporte aussi deux skills, `/discord-mcp:channel-digest` et `/discord-mcp:moderation-sweep`. Ces skills lisent sans demande de permission, et rien qui modifie Discord ne se produit avant votre approbation.

**Depuis votre shell.** `claude plugin install discord-mcp --marketplace PaSympa/discord-mcp` installe le plugin sans démarrer de session. La commande ne demande pas le token : définissez-le avec `/plugin configure discord-mcp@pasympa` dans une session, puis redémarrez Claude Code.

L'installation en une commande demande Claude Code 2.1.275 ou plus récent dans une session, et 2.1.292 ou plus récent depuis le shell. Sur une version plus ancienne, lancez `/plugin marketplace add PaSympa/discord-mcp`, puis `/plugin install discord-mcp@pasympa`.

**Sans le plugin.** Vous pouvez aussi ajouter le serveur avec `claude mcp add`, comme avant. Ne gardez que l'un des deux, sinon chaque outil est chargé deux fois.

```bash
claude mcp add discord -e DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cursor</strong></summary>

Utilisez le bouton **Install in Cursor**, puis remplacez `YOUR_BOT_TOKEN`. Ou ajoutez la configuration de [Démarrage rapide](#démarrage-rapide) à `~/.cursor/mcp.json`. Voir la [documentation MCP de Cursor](https://cursor.com/docs/mcp).

</details>

<details>
<summary><strong>VS Code / GitHub Copilot</strong></summary>

Utilisez le bouton **Install in VS Code** : VS Code demande le token et le stocke comme secret. Ou ajoutez ceci à `.vscode/mcp.json` :

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "discord_token",
      "description": "Discord bot token",
      "password": true
    }
  ],
  "servers": {
    "discord": {
      "command": "npx",
      "args": ["-y", "@pasympa/discord-mcp"],
      "env": {
        "DISCORD_TOKEN": "${input:discord_token}"
      }
    }
  }
}
```

Voir la [documentation MCP de VS Code](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

</details>

<details>
<summary><strong>Windsurf</strong></summary>

Ajoutez la configuration de [Démarrage rapide](#démarrage-rapide) à `~/.codeium/windsurf/mcp_config.json`, puis actualisez la liste des serveurs MCP.

</details>

<details>
<summary><strong>Codex CLI</strong></summary>

```bash
codex mcp add discord --env DISCORD_TOKEN=YOUR_BOT_TOKEN -- npx -y @pasympa/discord-mcp
```

</details>

<details>
<summary><strong>Cline</strong></summary>

Ouvrez **MCP Servers**, puis **Configure**, et ajoutez la configuration de [Démarrage rapide](#démarrage-rapide) à `cline_mcp_settings.json`.

</details>

<details>
<summary><strong>Docker</strong></summary>

```json
{
  "mcpServers": {
    "discord": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "-e", "DISCORD_TOKEN", "pasympa/discord-mcp:latest"],
      "env": {
        "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
      }
    }
  }
}
```

Pour joindre des fichiers locaux par `path`, n'oubliez pas que les chemins sont ceux du conteneur. Montez le dossier, par exemple avec `-v /home/me/discord-uploads:/uploads:ro` avant le nom de l'image, puis passez `-e DISCORD_UPLOAD_DIRS` avec la valeur `/uploads`. L'image s'exécute sous l'utilisateur 1001, qui doit pouvoir lire les fichiers.

</details>

<details>
<summary><strong>Depuis les sources</strong></summary>

```bash
git clone https://github.com/PaSympa/discord-mcp
cd discord-mcp
npm install && npm run build
```

```json
{
  "mcpServers": {
    "discord": {
      "command": "node",
      "args": ["/absolute/path/to/discord-mcp/dist/index.js"],
      "env": {
        "DISCORD_TOKEN": "YOUR_BOT_TOKEN"
      }
    }
  }
}
```

Vous pouvez aussi mettre `DISCORD_TOKEN=YOUR_BOT_TOKEN` dans un fichier `.env` placé dans le dossier depuis lequel votre client démarre le serveur ; le serveur le charge au démarrage.

</details>

## Clients distants en HTTP

L'API Responses d'OpenAI, Codex et n8n peuvent joindre un serveur MCP par son URL au lieu de le démarrer. Pour eux, le serveur peut tourner comme endpoint Streamable HTTP, protégé par un token bearer statique :

```bash
export DISCORD_TOKEN=YOUR_BOT_TOKEN
export DISCORD_MCP_HTTP_TOKEN="$(openssl rand -hex 32)"
DISCORD_MCP_TRANSPORT=http npx -y @pasympa/discord-mcp
```

L'endpoint est `http://127.0.0.1:3000/mcp`. Chaque requête doit porter `Authorization: Bearer <DISCORD_MCP_HTTP_TOKEN>`. Les toolsets, le mode lecture seule et `DISCORD_ALLOWED_GUILDS` s'appliquent comme en stdio.

Le token est statique : il n'y a pas d'OAuth, donc ce mode sort du cadre de la spécification d'autorisation MCP. Les connecteurs ChatGPT exigent OAuth 2.1 ou le Secure MCP Tunnel d'OpenAI : ce mode n'est donc pas fait pour ChatGPT.

Dans Docker, le serveur doit écouter sur `0.0.0.0` à l'intérieur du conteneur. Publiez le port uniquement sur l'interface de boucle locale (loopback) de l'hôte :

```bash
docker run --rm -p 127.0.0.1:3000:3000 \
  -e DISCORD_TOKEN -e DISCORD_MCP_HTTP_TOKEN \
  -e DISCORD_MCP_TRANSPORT=http -e DISCORD_MCP_HTTP_HOST=0.0.0.0 \
  pasympa/discord-mcp:latest
```

<details>
<summary><strong>OpenAI Responses API</strong></summary>

Les appels viennent des serveurs d'OpenAI : l'endpoint doit donc être joignable en HTTPS public, derrière un reverse proxy ou un tunnel. OpenAI ne conserve pas les en-têtes : envoyez-les avec chaque requête.

```bash
curl https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{
    "model": "YOUR_MODEL",
    "input": "List my Discord servers.",
    "tools": [{
      "type": "mcp",
      "server_label": "discord",
      "server_url": "https://discord-mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_DISCORD_MCP_HTTP_TOKEN" },
      "require_approval": { "never": { "read_only": true } },
      "allowed_tools": ["discord_list_guilds", "discord_read_messages"]
    }]
  }'
```

Avec ce `require_approval`, seuls les outils annotés `readOnlyHint: true` s'exécutent sans approbation. Voir le [guide MCP d'OpenAI](https://developers.openai.com/api/docs/guides/tools-connectors-mcp).

</details>

<details>
<summary><strong>Codex</strong></summary>

Codex tourne sur votre machine : l'URL locale fonctionne donc. Dans `~/.codex/config.toml` :

```toml
[mcp_servers.discord]
url = "http://127.0.0.1:3000/mcp"
bearer_token_env_var = "DISCORD_MCP_HTTP_TOKEN"
```

Ou lancez `codex mcp add discord --url http://127.0.0.1:3000/mcp --bearer-token-env-var DISCORD_MCP_HTTP_TOKEN`. Codex lit le token dans cette variable, au sein de son propre environnement. Voir la [documentation MCP de Codex](https://learn.chatgpt.com/docs/extend/mcp).

</details>

<details>
<summary><strong>n8n</strong></summary>

Ajoutez un nœud **MCP Client Tool** à un AI Agent :

- **Endpoint** : `http://127.0.0.1:3000/mcp`
- **Server Transport** : HTTP Streamable
- **Authentication** : Header Auth, avec un identifiant (credential) dont le **Name** est `Authorization` et la **Value** est `Bearer YOUR_DISCORD_MCP_HTTP_TOKEN`

Quand n8n tourne dans Docker, `127.0.0.1` désigne le conteneur n8n lui-même. Lancez le serveur dans un conteneur sur le même réseau Docker, utilisez `http://CONTAINER_NAME:3000/mcp` comme endpoint, et ajoutez le nom du conteneur à `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. n8n Cloud exige une URL HTTPS publique. Voir la [documentation du MCP Client Tool de n8n](https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/).

</details>

### Sécurité en HTTP

- **Adresse d'écoute.** La valeur par défaut, `127.0.0.1`, n'accepte que les connexions venant de cette machine. N'utilisez `0.0.0.0` qu'à l'intérieur d'un conteneur, avec le port publié sur `127.0.0.1`.
- **Token.** Utilisez au moins 32 caractères : `openssl rand -hex 32` en donne 64. Quiconque le détient agit en tant que votre bot, avec les mêmes toolsets, le même mode lecture seule et la même liste d'autorisation. Pour le renouveler, redémarrez le serveur avec une nouvelle valeur.
- **HTTPS.** Le serveur parle HTTP en clair. Pour le joindre depuis une autre machine, placez-le derrière un reverse proxy ou un tunnel qui termine le TLS. Ne publiez jamais le port sur Internet : le token circulerait en clair.
- **Hôtes autorisés.** Le `Host` d'une requête doit être `localhost`, `127.0.0.1`, `[::1]` ou un nom listé dans `DISCORD_MCP_HTTP_ALLOWED_HOSTS`. Toute requête qui porte un en-tête `Origin` est refusée : une page web ne peut donc pas joindre le serveur, même par DNS rebinding. nginx transmet par défaut son adresse upstream, qui passe. Caddy transmet le nom d'hôte public : ajoutez-le à la liste.
- **Sans état.** Chaque POST vers `/mcp` est indépendant des autres, et GET et DELETE répondent `405`. Si un client coupe la connexion pendant un appel, l'action Discord va quand même à son terme : une nouvelle tentative peut donc répéter une écriture.
- **Fichiers locaux.** En HTTP, un `path` de fichier est refusé même si `DISCORD_UPLOAD_DIRS` est défini. Sinon, chaque détenteur du token pourrait publier sur Discord n'importe quel fichier de ces dossiers. Mettez `DISCORD_UPLOAD_OVER_HTTP=true` pour l'autoriser. Les `data` en base64 fonctionnent dans les deux cas.

## Configuration

| Variable                         | Défaut      | Description                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`                  | aucune      | **Obligatoire.** Token du bot.                                                                                                                                                                                                                                                                                                                                                    |
| `DISCORD_MCP_TOOLSETS`           | `all`       | Toolsets à exposer, séparés par des virgules (voir [N'exposer que le nécessaire](#nexposer-que-le-nécessaire)). Non définie, vide ou `all` : tous les outils sont exposés.                                                                                                                                                                                                        |
| `DISCORD_MCP_READ_ONLY`          | `false`     | Mettez `true` pour n'exposer que les outils annotés `readOnlyHint: true`. Accepte true/false, 1/0, yes/no ou on/off ; toute autre valeur arrête le serveur au démarrage.                                                                                                                                                                                                          |
| `DISCORD_MCP_CONFIRM`            | `true`      | Mettez `false` pour ne plus avoir à confirmer un appel `dry_run: false` aux six outils qui prévisualisent par défaut (voir [Sécurité](#sécurité)). Accepte true/false, 1/0, yes/no ou on/off ; toute autre valeur arrête le serveur au démarrage.                                                                                                                                 |
| `DISCORD_ALLOWED_GUILDS`         | tous        | Identifiants des serveurs (guilds) sur lesquels le serveur MCP peut agir, séparés par des virgules. Les appels qui ciblent tout autre serveur sont rejetés, qu'ils le désignent par identifiant de serveur, identifiant de salon, identifiant de fil, webhook ou code d'invitation. Les outils de messages privés refusent un utilisateur qui n'est membre d'aucun serveur listé. |
| `DISCORD_MESSAGE_CONTENT`        | `true`      | Mettez `false` pour ne plus demander l'intent privilégié Message Content à la connexion.                                                                                                                                                                                                                                                                                          |
| `DISCORD_GUILD_MEMBERS`          | `true`      | Mettez `false` pour ne plus demander l'intent privilégié Server Members à la connexion.                                                                                                                                                                                                                                                                                           |
| `DISCORD_UPLOAD_DIRS`            | aucune      | Dossiers absolus depuis lesquels les outils d'envoi peuvent joindre des fichiers locaux, par `path`, séparés par `:` (`;` sous Windows). Si la variable n'est pas définie, un `path` est refusé, tandis que les `data` en base64 fonctionnent toujours. Une entrée relative ou une racine arrête le serveur au démarrage.                                                         |
| `DISCORD_MCP_TRANSPORT`          | `stdio`     | `stdio`, ou `http` pour servir en Streamable HTTP (voir [Clients distants en HTTP](#clients-distants-en-http)). Toute autre valeur arrête le serveur au démarrage.                                                                                                                                                                                                                |
| `DISCORD_MCP_HTTP_TOKEN`         | aucune      | **Obligatoire en mode http.** Token bearer que chaque requête doit porter : au moins 32 caractères de l'alphabet b64token de la RFC 6750 (lettres, chiffres, `-._~+/`, `=` final), différent de `DISCORD_TOKEN`.                                                                                                                                                                  |
| `DISCORD_MCP_HTTP_HOST`          | `127.0.0.1` | Adresse d'écoute en mode http.                                                                                                                                                                                                                                                                                                                                                    |
| `DISCORD_MCP_HTTP_PORT`          | `3000`      | Port d'écoute en mode http.                                                                                                                                                                                                                                                                                                                                                       |
| `DISCORD_MCP_HTTP_ALLOWED_HOSTS` | aucune      | Noms d'hôte, sans port, séparés par des virgules, acceptés dans l'en-tête `Host` en plus de `localhost`, `127.0.0.1` et `[::1]`, comme le nom public que transmet un reverse proxy.                                                                                                                                                                                               |
| `DISCORD_UPLOAD_OVER_HTTP`       | `false`     | Mettez `true` pour permettre aux clients HTTP de joindre des fichiers de `DISCORD_UPLOAD_DIRS` (voir [Sécurité en HTTP](#sécurité-en-http)). Accepte true/false, 1/0, yes/no ou on/off ; toute autre valeur arrête le serveur au démarrage.                                                                                                                                       |

Les options d'intent ne changent que ce que le bot demande à la connexion. Demander un intent privilégié qui n'est pas activé dans le Developer Portal ferme la connexion avec le code `4014` ; mettez l'option à `false` pour vous connecter quand même. Ce que les outils peuvent lire dépend des interrupteurs du portail : chaque message est récupéré par l'API REST, que Discord conditionne au seul réglage du portail. Avec Message Content désactivé dans le portail, le corps des messages revient vide (`content`, `embeds`, `attachments`), sauf pour les messages du bot lui-même, les messages privés et les messages qui mentionnent le bot ; avec Server Members désactivé, la liste des membres échoue.

### Options de ligne de commande

Depuis la 2.7.0, certains réglages existent aussi comme options de ligne de commande, pour les clients et les catalogues qui peuvent passer des arguments mais pas ces variables. Une option donnée en ligne de commande l'emporte sur sa variable, en stdio comme en HTTP. Les versions plus anciennes ignorent leurs arguments : en 2.6.x, `--read-only` expose encore les outils d'écriture.

| Option               | Remplace                | Description                                                                                                                                                                                                                |
| -------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--toolsets <list>`  | `DISCORD_MCP_TOOLSETS`  | Toolsets à exposer, séparés par des virgules, ou `all`. Forme `--toolsets=<list>` acceptée aussi. Un nom inconnu, une liste vide ou un second `--toolsets` arrête le serveur au démarrage.                                 |
| `--read-only`        | `DISCORD_MCP_READ_ONLY` | N'expose que les outils annotés `readOnlyHint: true`, quelle que soit la valeur de la variable.                                                                                                                            |
| `--no-guild-members` | `DISCORD_GUILD_MEMBERS` | Depuis la 2.8.0 ; une 2.7.x s'arrête au démarrage si on la passe. Se connecte sans l'intent privilégié Server Members, quelle que soit la valeur de la variable, pour un bot où il est désactivé dans le Developer Portal. |
| `--help`             | aucune                  | Affiche l'aide sur stderr et quitte. Forme `-h` acceptée aussi.                                                                                                                                                            |

Les options suivent le nom du paquet dans `args`, et le token reste dans `env` :

```json
"command": "npx",
"args": ["-y", "@pasympa/discord-mcp", "--toolsets", "discovery,messages", "--read-only"],
"env": { "DISCORD_TOKEN": "YOUR_BOT_TOKEN" }
```

Un catalogue qui fixe une version demande la 2.7.0 ou plus récente, par exemple `npx -y @pasympa/discord-mcp@2.7.0 --toolsets discovery,messages`. Tout autre argument arrête le serveur au démarrage et liste les options prises en charge.

## Outils

109 outils répartis en 15 toolsets. Chacun documente dans sa description ses permissions, ses effets de bord et la forme de sa réponse.

<details>
<summary><strong>Découverte</strong> (5 outils)</summary>

| Outil                          | Description                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `discord_list_guilds`          | Lister tous les serveurs auxquels le bot est connecté                                       |
| `discord_get_guild_info`       | Obtenir les infos détaillées d'un serveur (nom, membres, salons, rôles, boosts)             |
| `discord_list_channels`        | Lister tous les salons d'un serveur, groupés par catégorie                                  |
| `discord_find_channel_by_name` | Trouver un salon par son nom (correspondance partielle)                                     |
| `discord_get_channel_info`     | Obtenir les réglages d'un salon ou d'un fil (sujet, mode lent, NSFW, limite d'utilisateurs) |

</details>

<details>
<summary><strong>Messages</strong> (23 outils)</summary>

| Outil                             | Description                                                                 |
| --------------------------------- | --------------------------------------------------------------------------- |
| `discord_read_messages`           | Lire des messages, en remontant l'historique page par page                  |
| `discord_send_message`            | Envoyer un message texte, avec des fichiers en option                       |
| `discord_reply_message`           | Répondre à un message précis, avec des fichiers en option                   |
| `discord_edit_message`            | Modifier un message envoyé par le bot                                       |
| `discord_delete_message`          | Supprimer un message précis                                                 |
| `discord_add_reaction`            | Ajouter une réaction emoji à un message                                     |
| `discord_remove_reactions`        | Retirer des réactions (toutes, par emoji ou par utilisateur)                |
| `discord_get_reactions`           | Lister les utilisateurs qui ont réagi avec un emoji précis                  |
| `discord_create_thread`           | Créer un fil public ou privé                                                |
| `discord_add_thread_member`       | Ajouter un membre à un fil                                                  |
| `discord_remove_thread_member`    | Retirer un membre d'un fil                                                  |
| `discord_list_channel_threads`    | Lister les fils d'un salon textuel, par pages                               |
| `discord_bulk_delete_messages`    | Supprimer jusqu'à 100 messages par identifiant, après un aperçu             |
| `discord_send_embed`              | Envoyer un embed enrichi avec toutes les options, et des fichiers en option |
| `discord_edit_embed`              | Modifier un embed déjà envoyé par le bot                                    |
| `discord_send_multiple_embeds`    | Envoyer jusqu'à 10 embeds dans un seul message, et des fichiers en option   |
| `discord_pin_message`             | Épingler ou désépingler un message                                          |
| `discord_get_message_attachments` | Lister les pièces jointes d'un message avec leurs URL de téléchargement     |
| `discord_fetch_pinned_messages`   | Lister les messages épinglés d'un salon, par pages                          |
| `discord_search_messages`         | Chercher des messages par mot-clé (parmi les 100 derniers)                  |
| `discord_search_guild_messages`   | Chercher dans tous les salons avec l'index de recherche de Discord          |
| `discord_crosspost_message`       | Publier un message auprès des abonnés d'un salon d'annonces                 |
| `discord_forward_message`         | Transférer un message vers un autre salon                                   |

</details>

<details>
<summary><strong>Sondages</strong> (4 outils)</summary>

| Outil                      | Description                                                       |
| -------------------------- | ----------------------------------------------------------------- |
| `discord_create_poll`      | Créer un sondage natif avec jusqu'à 10 réponses                   |
| `discord_get_poll_results` | Lire la question, les réponses et les votes actuels d'un sondage  |
| `discord_end_poll`         | Terminer un sondage tout de suite au lieu d'attendre sa fin       |
| `discord_get_poll_voters`  | Lister, par pages, les utilisateurs qui ont voté pour une réponse |

</details>

<details>
<summary><strong>Salons</strong> (7 outils)</summary>

| Outil                                 | Description                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `discord_create_channel`              | Créer un salon textuel, un salon vocal ou une catégorie                              |
| `discord_delete_channel`              | Supprimer un salon                                                                   |
| `discord_edit_channel`                | Modifier le nom, le sujet, le mode lent, l'indicateur NSFW, la limite d'utilisateurs |
| `discord_move_channel`                | Déplacer un salon dans une catégorie ou l'en sortir                                  |
| `discord_clone_channel`               | Cloner un salon avec ses permissions                                                 |
| `discord_set_channel_position`        | Définir la position d'affichage dans une catégorie                                   |
| `discord_follow_announcement_channel` | Suivre un salon d'annonces                                                           |

</details>

<details>
<summary><strong>Permissions des salons</strong> (7 outils)</summary>

| Outil                               | Description                                                      |
| ----------------------------------- | ---------------------------------------------------------------- |
| `discord_lock_channel_permissions`  | Synchroniser les permissions avec la catégorie parente           |
| `discord_get_channel_permissions`   | Lister toutes les surcharges de permissions d'un salon           |
| `discord_set_role_permission`       | Autoriser ou refuser des permissions pour un rôle sur un salon   |
| `discord_set_member_permission`     | Autoriser ou refuser des permissions pour un membre sur un salon |
| `discord_reset_channel_permissions` | Retirer toutes les surcharges (retour aux permissions héritées)  |
| `discord_copy_permissions`          | Copier les surcharges d'un salon vers un autre                   |
| `discord_audit_permissions`         | Audit complet des permissions de tous les salons                 |

</details>

<details>
<summary><strong>Membres</strong> (11 outils)</summary>

| Outil                     | Description                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| `discord_list_members`    | Lister les membres du serveur avec leurs rôles                      |
| `discord_get_member_info` | Infos détaillées sur un membre (rôles, permissions, date d'arrivée) |
| `discord_search_members`  | Chercher des membres par nom d'utilisateur ou par pseudo            |
| `discord_set_nickname`    | Définir ou effacer le pseudo d'un membre                            |
| `discord_kick_member`     | Expulser un membre                                                  |
| `discord_ban_member`      | Bannir un membre (et supprimer ses messages récents, en option)     |
| `discord_unban_member`    | Débannir un utilisateur                                             |
| `discord_bulk_ban`        | Bannir plusieurs utilisateurs à la fois (contre les raids)          |
| `discord_list_bans`       | Lister tous les utilisateurs bannis                                 |
| `discord_timeout_member`  | Exclure temporairement un membre (0 pour lever l'exclusion)         |
| `discord_prune_members`   | Retirer les membres inactifs (avec simulation)                      |

</details>

<details>
<summary><strong>Rôles</strong> (11 outils)</summary>

| Outil                       | Description                                                                  |
| --------------------------- | ---------------------------------------------------------------------------- |
| `discord_list_roles`        | Lister tous les rôles avec leurs permissions et leur nombre de membres       |
| `discord_create_role`       | Créer un rôle                                                                |
| `discord_edit_role`         | Modifier un rôle (nom, couleur, permissions, affichage séparé, mentionnable) |
| `discord_delete_role`       | Supprimer un rôle                                                            |
| `discord_add_role`          | Attribuer un rôle à un membre                                                |
| `discord_remove_role`       | Retirer un rôle à un membre                                                  |
| `discord_bulk_add_role`     | Attribuer un rôle à 50 membres au plus, après un aperçu                      |
| `discord_bulk_remove_role`  | Retirer un rôle à 50 membres au plus, après un aperçu                        |
| `discord_get_role_members`  | Lister tous les membres qui ont un rôle donné                                |
| `discord_set_role_position` | Changer la position d'un rôle dans la hiérarchie                             |
| `discord_set_role_icon`     | Définir une icône personnalisée ou un emoji Unicode sur un rôle              |

</details>

<details>
<summary><strong>Forums</strong> (10 outils)</summary>

| Outil                          | Description                                               |
| ------------------------------ | --------------------------------------------------------- |
| `discord_get_forum_channels`   | Lister tous les salons forum d'un serveur                 |
| `discord_create_forum_channel` | Créer un salon forum                                      |
| `discord_create_forum_post`    | Créer une publication de forum (fichiers en option)       |
| `discord_get_forum_post`       | Obtenir les détails et les messages d'une publication     |
| `discord_list_forum_threads`   | Lister les fils (actifs + archivés)                       |
| `discord_reply_to_forum`       | Répondre à une publication (fichiers en option)           |
| `discord_delete_forum_post`    | Supprimer un fil de forum                                 |
| `discord_get_forum_tags`       | Obtenir les tags disponibles                              |
| `discord_set_forum_tags`       | Définir ou mettre à jour les tags d'un forum              |
| `discord_update_forum_post`    | Modifier le titre, l'archivage, le verrouillage, les tags |

</details>

<details>
<summary><strong>Webhooks</strong> (8 outils)</summary>

| Outil                            | Description                                                            |
| -------------------------------- | ---------------------------------------------------------------------- |
| `discord_create_webhook`         | Créer un webhook sur un salon                                          |
| `discord_send_webhook_message`   | Envoyer par un webhook (nom d'utilisateur et avatar, embeds, fichiers) |
| `discord_edit_webhook`           | Modifier le nom, l'avatar ou le salon d'un webhook                     |
| `discord_delete_webhook`         | Supprimer un webhook                                                   |
| `discord_list_webhooks`          | Lister les webhooks d'un salon ou d'un serveur                         |
| `discord_edit_webhook_message`   | Modifier un message envoyé par un webhook                              |
| `discord_delete_webhook_message` | Supprimer un message envoyé par un webhook                             |
| `discord_fetch_webhook_message`  | Récupérer un message de webhook précis                                 |

</details>

<details>
<summary><strong>Événements programmés</strong> (7 outils)</summary>

| Outil                            | Description                                                        |
| -------------------------------- | ------------------------------------------------------------------ |
| `discord_list_scheduled_events`  | Lister tous les événements programmés d'un serveur                 |
| `discord_get_scheduled_event`    | Obtenir les infos détaillées d'un événement programmé              |
| `discord_create_scheduled_event` | Créer un événement vocal, de conférence (stage) ou externe         |
| `discord_edit_scheduled_event`   | Modifier un événement programmé existant                           |
| `discord_delete_scheduled_event` | Supprimer un événement programmé                                   |
| `discord_get_event_subscribers`  | Obtenir les utilisateurs qui ont choisi « Intéressé » (Interested) |
| `discord_create_event_invite`    | Créer une invitation liée à un événement                           |

</details>

<details>
<summary><strong>Messages privés</strong> (7 outils)</summary>

| Outil                   | Description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| `discord_send_dm`       | Envoyer un message privé à un utilisateur, par son identifiant |
| `discord_send_dm_embed` | Envoyer un embed en message privé à un utilisateur             |
| `discord_read_dms`      | Lire l'historique d'une conversation privée                    |
| `discord_reply_dm`      | Répondre à un message privé précis                             |
| `discord_edit_dm`       | Modifier un message privé déjà envoyé (texte)                  |
| `discord_edit_dm_embed` | Modifier un embed déjà envoyé en message privé                 |
| `discord_delete_dm`     | Supprimer un message privé                                     |

</details>

<details>
<summary><strong>Invitations</strong> (5 outils)</summary>

| Outil                          | Description                                        |
| ------------------------------ | -------------------------------------------------- |
| `discord_list_invites`         | Lister toutes les invitations actives d'un serveur |
| `discord_list_channel_invites` | Lister les invitations d'un salon précis           |
| `discord_get_invite`           | Obtenir les détails d'une invitation par son code  |
| `discord_create_invite`        | Créer un lien d'invitation vers un salon           |
| `discord_delete_invite`        | Révoquer une invitation                            |

</details>

<details>
<summary><strong>Modération, contrôle d'adhésion et statistiques</strong> (4 outils)</summary>

| Outil                                 | Description                                                         |
| ------------------------------------- | ------------------------------------------------------------------- |
| `discord_get_audit_log`               | Récupérer le journal d'audit du serveur                             |
| `discord_get_membership_screening`    | Obtenir le formulaire de contrôle d'adhésion (membership screening) |
| `discord_update_membership_screening` | Mettre à jour les règles de contrôle des nouveaux membres           |
| `discord_get_server_stats`            | Statistiques du serveur : membres, salons, rôles, niveau de boost   |

</details>

## Dépannage

- **Chaque appel échoue avec `Used disallowed intents` (code de fermeture `4014`).** Le bot demande un intent privilégié désactivé dans le Developer Portal. Activez-y Server Members et Message Content, ou mettez `DISCORD_GUILD_MEMBERS=false` (ou passez `--no-guild-members`) / `DISCORD_MESSAGE_CONTENT=false`.
- **Les messages reviennent avec un texte vide.** Message Content est désactivé dans le portail. Activez-le ; l'option seule ne change pas ce que renvoie l'API REST.
- **Une lecture échoue avec « lacks the Read Message History permission ».** Sans cette permission, Discord renvoie une liste vide au lieu d'une erreur : les outils de lecture signalent donc la permission manquante plutôt qu'un salon vide. Accordez-la dans le salon, ou dans le salon parent d'un fil.
- **`Missing Access` ou `Missing Permissions`.** Le bot ne voit pas le salon, ou le rôle ou le membre ciblé se trouve au-dessus du rôle le plus élevé du bot. Vérifiez les surcharges avec `discord_get_channel_permissions`.
- **Trouver les identifiants.** Activez le **Mode développeur** (Developer Mode) dans Discord, sous Paramètres, Avancés (Settings, Advanced), puis faites un clic droit sur un serveur, un salon ou un utilisateur et choisissez **Copier l'identifiant** (Copy ID).

## Projets liés

- [Discord MCP by Orygn](https://github.com/OrygnsCode/discord-mcp) est un autre serveur MCP pour Discord. Une action risquée y demande une confirmation liée à cette action précise, et les changements de structure peuvent être annulés. Il existe aussi en version hébergée, [Orygn](https://gg.orygn.tech) : vous connectez Claude ou ChatGPT et vous vous connectez avec Discord, sans avoir à faire tourner votre propre bot.

## Contribuer

Les contributions sont les bienvenues. [CONTRIBUTING.md](CONTRIBUTING.md) décrit l'organisation des modules, le niveau de qualité attendu des définitions d'outils et le processus de publication. Signalez les vulnérabilités comme indiqué dans [SECURITY.md](SECURITY.md).

## Licence

MIT, voir [LICENSE](../../LICENSE). discord-mcp est un projet open source indépendant, ni affilié à Discord Inc., ni approuvé par elle.

Icônes VS Code et VS Code Insiders : [Codicons](https://github.com/microsoft/vscode-codicons) © Microsoft Corporation, sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

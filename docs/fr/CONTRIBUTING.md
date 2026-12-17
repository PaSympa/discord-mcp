# Contribuer

> Ceci est la traduction française de [CONTRIBUTING.md](../../CONTRIBUTING.md), faite à partir du texte anglais de `main` au commit `785a304` (2026-12-17, après la v2.7.1). Le texte anglais est la source : en cas de différence entre les deux, c'est lui qui fait foi. Le code, les commandes, les variables d'environnement, les noms d'outils, le JSON, le TOML et les URL ne sont pas traduits.

Merci de vouloir contribuer à discord-mcp !

## Ajouter un outil

1. Créez un fichier dans `src/tools/` (par exemple `myfeature.ts`)
2. Construisez-le avec des entrées `defineTool` assemblées par `defineModule([...])`, et exportez le résultat par défaut
3. Ajoutez-le à `allToolsets` dans `src/tools/index.ts` ; la clé devient son nom dans `DISCORD_MCP_TOOLSETS`
4. Mettez à jour `README.md` (tableaux d'outils, totaux, liste des toolsets)
5. Pour un nouveau toolset, donnez-lui aussi un `label` et un `blurb` dans `site/content.json`, sinon la génération du site échoue, et ajoutez son nom à la description de `DISCORD_MCP_TOOLSETS` dans les deux paquets de `server.json`. `npm test` vérifie les deux

### Structure d'un module d'outils

```typescript
import { z } from "zod";
import { discord } from "../client.js";
import {
  defineTool,
  defineModule,
  guildId,
  snowflake,
  intIn,
  httpUrl,
  structured,
} from "./define.js";

const tools = [
  defineTool({
    name: "discord_my_tool",
    description:
      "One clear action sentence. Then: when to use it vs. similar tools, required Discord permissions, any side effects or destructive/irreversible behavior, and what it returns.",
    annotations: {
      title: "My tool",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    schema: z.object({
      guild_id: guildId,
      limit: intIn(1, 100).default(25).describe("How many entries to return (1–100). Default 25."),
    }),
    outputSchema: z.object({ items: z.array(z.object({ id: z.string() })) }),
    handle: async ({ guild_id, limit }) => {
      const guild = await discord.guilds.fetch(guild_id);
      // ... tool logic: args arrive validated and typed
      return structured({ items: [] });
    },
  }),
];

export default defineModule(tools);
```

### Conventions

- Le `schema` zod est la seule source de vérité : il produit l'`inputSchema` annoncé et valide les arguments avant l'exécution de `handle`. Pas de validation manuelle, pas de cast `as`
- Réutilisez les champs partagés de `define.ts` : `snowflake`, `guildId` (applique `DISCORD_ALLOWED_GUILDS`), `intIn(min, max)` pour les entiers bornés, `textUpTo(max)` pour le texte borné (et non `z.string().max(n)`, que zod 4.3 compte en unités UTF-16), `messageText` pour le texte d'un message (2000 caractères), `httpUrl` pour les URL en http(s) uniquement ; les entrées d'embed viennent de `embedFieldsShape` dans `src/embeds.ts`
- Résolvez les salons avec `getTextChannel` / `getGuildChannel` / `fetchChannelChecked` de `client.ts`, jamais directement avec `discord.channels.fetch`, pour que la liste d'autorisation des serveurs reste appliquée en un seul endroit
- Les outils de lecture déclarent un `outputSchema` (racine objet : enveloppez les tableaux dans `{ items: [...] }`) et renvoient leur résultat avec `structured(data)`, qui émet le texte correspondant + `structuredContent`
- Les messages de succès commencent par `✅` ; les noms d'outils ont le préfixe `discord_`

### Qualité des définitions d'outils

Chaque définition d'outil doit être à la hauteur : les annuaires qui analysent les serveurs (par
exemple Glama) donnent un poids fort à l'outil de _plus faible_ qualité, si bien qu'une seule
définition trop maigre fait baisser la note de tout le serveur.

- **Description** : l'action de l'outil + quand l'utiliser plutôt que des outils voisins + les
  permissions Discord requises + les effets de bord et le comportement destructif + ce qu'il renvoie.
- **Renvois croisés** : chaque outil qu'une description nomme doit nommer cet outil en retour et dire
  quand l'utiliser. Un outil sans voisin avec lequel le confondre va dans la courte liste de
  `test/registry.test.ts`, qui vérifie ces deux règles.
- **`annotations`** : renseignez les indications MCP : `readOnlyHint` (true pour les lectures pures),
  `destructiveHint` (true pour delete/ban/prune et pour toute écriture qui peut perdre un état
  qu'aucun outil ne peut restaurer), `idempotentHint` (true quand répéter le même appel n'a aucun
  effet supplémentaire, même quand la répétition échoue parce que la cible n'existe plus ou est déjà
  dans cet état ; la spécification MCP : « calling the tool repeatedly with the same arguments will
  have no additional effect on its environment »), et `openWorldHint: true` (chaque outil appelle
  l'API Discord). Ajoutez un `title` court.
- **Paramètres** : donnez à chaque champ du schéma un `.describe()` avec son format et ses
  contraintes (par exemple snowflake, plage de valeurs, valeurs par défaut). Quand les mêmes champs
  reviennent dans plusieurs outils, extrayez-les dans une forme partagée et réutilisez-la avec
  l'opérateur spread (voir `embedFieldsShape` dans `src/embeds.ts`).

## Développement

```bash
npm install
npm run build
npm run dev       # build + run
npm run bundle    # after a build: packs discord-mcp.mcpb for Claude Desktop
npm run site      # after a build: renders the docs site into _site/
```

La CI lance `npm run lint`, `npm run format:check`, `npm run build` et `npm test` sur Node 22, 24 et 26, la version qu'utilise l'image Docker. Lancez-les avant d'ouvrir une pull request.

Le site de documentation à l'adresse https://pasympa.github.io/discord-mcp/ est généré à partir de `README.md`, de `site/content.json` et des définitions d'outils. `.github/workflows/pages.yml` le régénère et le déploie à chaque push sur `main` : une modification du README ou d'un outil y apparaît dès sa fusion, sans nouvelle version.

## Traductions

`README.md`, `CONTRIBUTING.md`, `SECURITY.md` et `plugin/README.md` sont la source en anglais. Les traductions vietnamienne et française des trois premiers sont dans `docs/vi/` et `docs/fr/`, et `plugin/README.vi.md` et `plugin/README.fr.md` traduisent le README du plugin. Chaque traduction indique en tête la version du texte anglais à partir de laquelle elle a été faite. Le site de documentation ne lit que `README.md`. Une pull request qui modifie la documentation en anglais n'a pas à mettre à jour les traductions.

En cas de différence entre les deux, c'est le texte anglais qui fait foi.

## Pull requests

1. Forkez le dépôt
2. Créez une branche de fonctionnalité (`git checkout -b feature/my-feature`)
3. Compilez et testez vos modifications
4. Commitez avec un message descriptif (par exemple `feat: add my-tool`)
5. Ouvrez une pull request vers `main`

## Publier une version (mainteneurs)

La version est inscrite dans cinq fichiers qui doivent toujours concorder : `package.json`, `package-lock.json`, `server.json` (le manifeste du MCP Registry), `manifest.json` (le manifeste du bundle Claude Desktop) et `plugin/.claude-plugin/plugin.json` (le plugin Claude Code, qui fixe aussi la version npm qu'il exécute). Ne les modifiez jamais à la main. `main` n'accepte que des pull requests, d'où la marche à suivre :

```bash
git switch -c release/x.y.z main   # from an up-to-date main
npm version patch                  # or minor / major
git push -u origin release/x.y.z
```

`npm version` met à jour les cinq fichiers (`server.json`, `manifest.json` et `plugin.json` par le script de cycle de vie `version`, dans `scripts/sync-version.js`), crée un commit et crée le tag `vX.Y.Z` en local. Vérifiez que `CHANGELOG.md` a une entrée pour la nouvelle version (sinon, commitez-la sur la branche).

Ouvrez une PR avec le label `release`, que `.github/release.yml` exclut des notes de version générées, et **fusionnez-la avec un commit de fusion** (pas de squash ni de rebase : le commit tagué doit se retrouver dans l'historique de `main`). Le plugin sur `main` fixe alors une version que npm n'a pas encore : ses installations échouent jusqu'à ce que la publication la mette en ligne. Poussez le tag tout de suite :

```bash
git push origin vX.Y.Z
```

Le tag déclenche `.github/workflows/release.yml`, qui fait automatiquement tout le reste :

1. Construit le bundle Claude Desktop, `discord-mcp.mcpb`, avec `npm run bundle`, puis le démarre une fois avec `scripts/check-bundle.mjs`. Un bundle cassé arrête la publication avant que quoi que ce soit ne soit publié
2. Échoue tout de suite si le tag ne correspond pas à `package.json`, `server.json`, `manifest.json`, `plugin.json` et à la version npm qu'exécute le plugin
3. Lance le lint, la compilation et les tests, puis publie sur npm par trusted publishing (GitHub OIDC). Aucun token npm n'est stocké : le trusted publisher configuré sur npmjs.com doit nommer `release.yml`
4. Pousse les images Docker
5. Crée la GitHub Release et y joint `discord-mcp.mcpb`
6. Publie sur le MCP Registry officiel par GitHub OIDC (aucun secret nécessaire). Le registry récupère l'image Docker taguée pour valider l'entrée OCI de `server.json`. L'entrée du bundle n'est ajoutée qu'à cette étape : `scripts/registry-mcpb.mjs` télécharge l'asset public de la release et enregistre son sha256. Le `server.json` commité ne la liste jamais. Le [GitHub MCP Registry](https://github.com/mcp) est une sélection : un nouveau serveur y est demandé une seule fois dans [github/github-mcp-server#1257](https://github.com/github/github-mcp-server/discussions/1257), puis les versions suivantes se synchronisent depuis le registry officiel
7. Avance la branche `stable` en fast-forward jusqu'au commit tagué, une fois que npm, Docker Hub et la GitHub Release ont la version. Un tag de préversion, comme `v2.8.0-rc.1`, laisse `stable` où elle est

Si un job échoue, reprenez l'exécution avec `gh run rerun <run-id> --failed`. Une fois que npm a la version, « Re-run all jobs » s'arrête à `npm publish`, qui refuse de la publier deux fois. Une réexécution complète construit aussi un nouveau bundle, avec un autre sha256, puisque le zip enregistre l'heure de construction. La release garde le premier asset (`overwrite_files: false`), et l'étape du registry calcule l'empreinte de ce fichier public.

Le Docker MCP Catalog construit le serveur depuis `stable` et suit sa tête : `stable` ne doit donc pointer que sur un commit publié. Le job `advance-stable` la déplace par un simple push, qui ne fait que du fast-forward. Il ne change rien quand `stable` est déjà sur le tag, et il échoue plutôt que de faire reculer `stable`, comme lors de la réexécution d'une release plus ancienne. GitHub peut aussi refuser le push quand la release modifie un fichier de `.github/workflows/`, car le token du workflow n'a pas la permission `workflows`. L'échec de ce job laisse l'exécution au vert. Son avertissement `stable not moved` en donne la raison et la commande à lancer à la main :

```bash
git push origin 'vX.Y.Z^{commit}:refs/heads/stable'
```

Les pull requests qui touchent aux entrées du bundle lancent `.github/workflows/bundle.yml`. Ce workflow construit le bundle, le démarre, valide son manifeste et l'entrée de `server.json`, et téléverse `discord-mcp.mcpb` comme artefact à installer à la main. `mcp-publisher validate` ne vérifie que la forme de l'entrée. Le registry envoie sa requête HEAD vers l'URL de l'asset pendant `publish` : la release doit donc être publique à ce moment-là.

Pas de `npm publish` manuel : de toute façon, la politique 2FA de npm bloque les publications locales.

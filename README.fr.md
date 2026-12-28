<p align="center"><a href="README.md">English</a> · <a href="README.ar.md">العربية</a> · <b>Français</b></p>

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo.svg" width="112" height="112" alt="Plyrxio logo">
</picture>

# Plyrxio

<p><b>Un lecteur vidéo pour tous les sites, qui trouve, traduit et explique les sous-titres.</b></p>

<p><a href="https://plyrxio.sdxrnx.xyz">Ouvrir</a> &nbsp;|&nbsp; <a href="https://t.me/Saddex_x">Telegram</a> &nbsp;|&nbsp; <a href="https://sdxrnx.xyz">Mes autres projets</a></p>

</div>

<p align="center">
  <img src="docs/player.webp" width="100%" alt="Le lecteur Plyrxio">
</p>

## Pourquoi je l’ai fait

Je voulais des sous-titres sur un site sans payer pour transcrire des vidéos qui en contenaient déjà. La plupart des outils passent tout de suite à la transcription. Plyrxio cherche d’abord la solution gratuite.

## Ce qu’il fait

- **Trouve les sous-titres existants** dans les fichiers MP4, MKV, MOV et WebM, dans le navigateur.
- **Accepte vos fichiers** : SRT, VTT, ASS et TTML.
- **Traduit** dans plus de 30 langues, et affiche bien l’arabe.
- **Répond aux questions** sur la vidéo et la résume, avec des chapitres.
- **Exporte** un fichier dans une ou deux langues.
- **Reste sur vos sites** : chaque lecteur peut être limité aux domaines de votre choix.

## L’ajouter à une page

Créez un lecteur dans le tableau de bord, puis collez le code :

```html
<iframe
  src="https://YOUR-PLYRXIO-SITE/embed?id=pub_your_embed_id"
  width="100%" height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen style="border:0"
></iframe>
```

## Le lancer chez vous

Il faut [Bun](https://bun.sh) et un projet [Supabase](https://supabase.com) gratuit.

```sh
git clone https://github.com/SaddexRnx/Plyrxio.git
cd Plyrxio
bun install
cp .env.example .env
bunx supabase link
bunx supabase db push
bun run dev
```

Les réglages et les étapes de recherche des sous-titres sont dans la [version anglaise](README.md).

## Sécurité

Les clés d’IA sont enregistrées chiffrées, et les visiteurs de votre site ne les voient jamais.

## Licence

MIT.

## Contact

Un problème, une idée ? Écrivez-moi sur **[Telegram : @Saddex_x](https://t.me/Saddex_x)**.

Fait par [Saddek Renane](https://github.com/SaddexRnx), développeur algérien installé à Doha.

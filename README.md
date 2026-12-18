# Planitor

Projet de suivi d'infestation

## Project Setup

```sh
npm install
```

## Configuration

Copier le fichier .env en .env.local (pour le développement) ou en .env.production pour la prod

Renseigner l'endpoint de l'API dans le fichier (en dev: `http://localhost:8000/app_dev.php`)

### Compile and Hot-Reload for Development

```sh
npm run dev
```

Ça prends en compte le fichier `.env` et le fichier `.env.local`

### Compile and Minify for Production

```sh
npm run build
```

Ça prends en compte le fichier `.env` et le fichier `.env.production`

La commande génère les fichiers dans `dist/`, et il faut faire pointer le apache sur `dist/index.html`

Apache doit avoir le mod_rewrite d'activé :

```
<IfModule mod_negotiation.c>
  Options -MultiViews
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . index.html [L]
</IfModule>
```

Ou simplement la directive `FallbackResource index.html`

# Dulce Idea — React + JavaScript + JSX

Aplicación de Dulce Idea preparada con React y Vite, usando JavaScript/JSX.

## Ejecutar

```bash
npm install
npm run dev
```

Vite mostrará la URL local (normalmente `http://localhost:5173`).

## Validar

```bash
npm run lint
npm run build
```

## Publicar en GitHub Pages

El workflow `.github/workflows/deploy-pages.yml` compila el sitio y publica el contenido de `dist` al hacer push a `main`. También puede ejecutarse manualmente desde la pestaña **Actions** de GitHub. En **Settings → Pages**, selecciona **GitHub Actions** como origen de publicación.

La configuración actual de Vite usa `/dulceidea.a/` como ruta base, adecuada para un repositorio de proyecto llamado `dulceidea.a`. Si el repositorio tiene otro nombre, actualiza `base` en `vite.config.js` para que coincida antes de publicar.

Desde una copia clonada del repositorio:

```bash
git status
git add .
git commit -m "Prepare Dulce Idea for GitHub Pages"
git push origin main
```

El push inicia el workflow; revisa su resultado en **Actions** y el enlace publicado en **Settings → Pages**. No subas `.env.local` ni otros archivos `.env`; `.env.example` no contiene credenciales.

## Stack
- React
- JavaScript + JSX
- Vite
- CSS local (sin Tailwind)
- Lucide React
- canvas-confetti

No utiliza TypeScript, Next.js, Create React App, Tailwind, Bootstrap, Material UI, React Router ni Axios.

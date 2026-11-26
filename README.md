# Raghav Tiwari: portfolio

A static portfolio site (HTML, CSS, JavaScript). No build step. Smooth scrolling uses Lenis (MIT), included in `vendor/`.
It includes an in-browser resume search using TF-IDF and cosine similarity.

## Run locally

    python3 -m http.server 8000

Open http://localhost:8000

## Deploy with GitHub Pages

1. Create a public repository. Name it `Raghav10022005.github.io` for the address
   `https://raghav10022005.github.io`, or any name (for example `portfolio`) for
   `https://raghav10022005.github.io/portfolio/`.
2. Upload the contents of this folder so that `index.html` is at the top level.
   With git:

       git init
       git add .
       git commit -m "Add portfolio"
       git branch -M main
       git remote add origin https://github.com/Raghav10022005/REPO_NAME.git
       git push -u origin main

3. In the repository: Settings > Pages > Source: Deploy from a branch >
   Branch: `main`, folder `/ (root)` > Save.

Vercel and Netlify also work: import the repository with no build command.

## Edit

- Text: `index.html`. The search reads any element with `data-chunk`, so it
  updates when you edit. `data-keywords` adds words a passage should match.
- Colours: variables at the top of `styles.css`.
- Effects: `effects.js` and the "Motion and effects" block in `styles.css`.
- 3D globe: `shape.js`. Smooth scroll strength: `lerp` in `smooth.js`.
- Resume: replace `assets/Raghav_Tiwari_Resume.pdf`, keeping the file name.
- Project links: see the commented lines in `index.html`.

Font licences are in `assets/fonts/`.

# Stiri24

Site static în HTML, CSS și JavaScript. Citește articolele din `data/articles.json` și poate fi publicat prin GitHub Pages.

## Publicare pe GitHub Pages
1. Creează un repository GitHub numit `stiri24` și încarcă toate fișierele din acest proiect pe ramura `main`.
2. În repository, deschide **Settings → Pages** și la Build and deployment selectează **GitHub Actions**.
3. Workflow-ul din `.github/workflows/deploy.yml` va publica site-ul la următorul push. Adresa va fi de forma `https://UTILIZATOR.github.io/stiri24/`.

## Cum se publică o știre
Formularul nu cere cont și permite nume de utilizator, titlu, categorie, text și până la 3 imagini. Din motivele explicate mai jos, formularul descarcă o propunere JSON pe dispozitivul vizitatorului. Vizitatorul o trimite administratorului, iar administratorul o verifică și o adaugă în `data/articles.json`, apoi face commit/push. GitHub Pages va afișa automat articolul după redeploy.

Un articol are forma:
```json
{
  "title": "Titlul știrii",
  "category": "Sport",
  "author": "NumeUtilizator",
  "date": "15 decembrie 2026",
  "body": "Textul articolului",
  "images": []
}
```
Imaginile atașate de formular sunt incluse ca data URLs în fișierul JSON. Pentru o publicație reală, e mai bine ca administratorul să le salveze ca fișiere în repository și să pună căile lor în `images`, de exemplu `["images/meci.jpg"]`.

## Limitarea importantă
Un site GitHub Pages este static. JavaScript-ul din browserul vizitatorului nu poate scrie în repository. GitHub nu oferă un endpoint public prin care oricine, fără autentificare, să creeze în siguranță fișiere sau să pornească workflow-uri în repository. Un token GitHub pus în codul paginii ar fi public și ar compromite repository-ul.

Prin urmare, **publicare complet automată, anonimă și exclusiv GitHub nu este posibilă** doar cu GitHub Pages și GitHub Actions. Această versiune păstrează găzduirea și stocarea articolelor pe GitHub și acceptă propuneri fără cont, dar administratorul trebuie să le introducă în repository. Pentru trimitere automată anonimă ar fi necesar un endpoint backend separat.


## Conectare la Cloudflare
Versiunea actualizată trimite formularul către `https://stiri24.splatoonluis.workers.dev/publish`.
Worker-ul trebuie să fie configurat cu `GITHUB_OWNER=splatoonluis-alt`, `GITHUB_REPO=Stiri24`, `GITHUB_BRANCH=main`, `ALLOWED_ORIGIN=https://splatoonluis-alt.github.io` și `GITHUB_TOKEN` ca Secret cu permisiunea Contents: Read and write.
Înainte de lansare publică, adaugă protecție anti-spam (de exemplu Turnstile/rate limiting). CORS nu împiedică apelurile directe din scripturi automate.

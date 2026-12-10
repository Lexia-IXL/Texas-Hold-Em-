# Texas Hold'em Practice

A browser-based Texas Hold'em learning simulator with a classic green casino-style table and five computer opponents.

## Important
This project is for learning card rules and hand rankings only. It has no betting, wagering, chips, cash value, prizes, or payment features.

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this project folder.
3. Run `npm start`.
4. Open `http://localhost:3000`.

No npm packages are required.

## Deploy to Render
1. Create a GitHub repository and upload the contents of this folder.
2. In Render, choose **New +** → **Web Service** and connect the repository.
3. Set **Runtime** to Node.
4. Set **Build Command** to `npm install` (there are no external packages).
5. Set **Start Command** to `npm start`.
6. Deploy.

The server listens on Render's `PORT` environment variable automatically.

## Files
- `server.js` — small static web server.
- `public/index.html` — page structure.
- `public/styles.css` — casino-style green table design.
- `public/app.js` — deck, dealing, reveal stages, and poker hand evaluator.

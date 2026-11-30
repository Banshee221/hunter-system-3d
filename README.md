# Hunter System 3D - online version

Browser RPG with accounts, cloud saves and a leaderboard.
Stack: Node + Express, MongoDB Atlas (free), hosted free on Render.

```
public/index.html   the game
server.js           API: register, login, save, leaderboard
validate.js         checks saves so players cannot just type in level 100
render.yaml         one-click Render config
.env.example        settings template
```

## 1. Free database (MongoDB Atlas)
1. Sign in at mongodb.com/atlas and create a free **M0** cluster (or reuse one you already have).
2. **Database Access** -> add a user with a password (letters and numbers only keeps the URL simple).
3. **Network Access** -> Add IP Address -> **Allow access from anywhere** (0.0.0.0/0). Render has no fixed IP.
4. **Connect -> Drivers** -> copy the connection string. Put a database name before the `?`, for example `.../hunter-system?retryWrites=...`

## 2. Test on your computer (optional)
```
npm install
cp .env.example .env     # then edit .env with your connection string
npm start                # open http://localhost:3000
```

## 3. Put it online (Render, free)
1. Create a GitHub repo and upload everything in this folder (do NOT upload `.env`).
2. On render.com: **New -> Blueprint** (or **New -> Web Service**) and pick your repo.
3. Set the environment variable **MONGODB_URI** to your Atlas string. `JWT_SECRET` is generated for you by render.yaml (if you create a plain Web Service instead, set it yourself to a long random string).
4. Deploy. Your game is live at `https://hunter-system-3d.onrender.com` (or similar). Share that link.

## 4. Free tier notes
- Render free services sleep after about 15 minutes idle, and the first visit then takes ~30-60 seconds to wake. A free pinger such as UptimeRobot hitting `/health` every 5 minutes keeps it awake.
- Players: tell them to tap **Add to Home Screen** after opening the link.

## Security notes
- Passwords are hashed with bcrypt and sessions use 30-day signed tokens.
- Login and register are rate limited. Saves are validated on the server (level, stat points, skins and XP must add up).
- A game that runs in the browser can never be fully cheat-proof. This stops casual edits, not a determined hacker. Rotate `JWT_SECRET` if it ever leaks (everyone is logged out).

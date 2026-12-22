<p align="center"><img src="public/logo.png" width="112" alt="A bloodshot eye staring through a browser window"></p>

# please close this tab.

you have an assignment due tomorrow. you open the feed for five minutes.

now it’s 3:33 am, and the room knows what you liked.

a short browser horror game about doomscrolling. headphones help. contains blood and sudden scares.

**wasd** to walk · **mouse** to look · **e** to interact · **esc** to pause

## run it

```sh
npm ci
npm run dev
```

the game works without keys. for the live director, copy [.env.example](.env.example) to `.env.local` and add a Groq or Gemini key.

deploy on Vercel from the repo root. set the same server variables there for live AI. `npm run build` creates the client in `dist/`.

the public build uses stand-ins for a few licensed assets. [credits](public/credits.txt)

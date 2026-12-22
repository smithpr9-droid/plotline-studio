# Plotline

Plotline is a studio for 30-second vertical micro-dramas. Each series keeps its own cast and episodes. Work moves through Cast Lock, Main Stage, Scene Images, Voice & SFX, Video Clips, and Export.

A demo series, **Sample Drama — Demo Project**, is created the first time the studio starts. It is editable, and it stays separate from series you create.

## Run

```bash
npm install
npm run dev
```

The studio opens at [http://127.0.0.1:5173](http://127.0.0.1:5173). The API listens on port 8787.

```bash
npm run build
npm start
```

`npm start` serves the built app and the API together on port 8787.

Series, cast, episodes, and uploads are stored in `data/` (SQLite plus an uploads folder). That folder is local to the machine running the server.

## Checks

```bash
npm run check
npm run typecheck
```

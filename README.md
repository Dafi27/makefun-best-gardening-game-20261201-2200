[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Dafi27/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Dafi27/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# 🌱 Mossbell Garden — a year in the soil

A complete gardening game for the [make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). It runs in a desktop browser from static files with no network request, played with keyboard and mouse.

You are the gardener of Mossbell Garden for one year — 120 days across Spring, Summer, Autumn and Winter. Plant seeds in four beds, keep them watered with your watering can, pull the weeds, and harvest ripe crops to sell. Earn **150 coins before Day 120** to win. Each crop loves one season best and grows fastest there; rain waters every bed for free.

## Crops

| Crop | Loves | Seed | Sells for | Grows in |
| --- | --- | --- | --- | --- |
| 🍅 Tomato | Summer | 3c | 8c | 5 days |
| 🥕 Carrot | Spring | 2c | 6c | 4 days |
| 🎃 Pumpkin | Autumn | 4c | 12c | 7 days |
| 🍓 Strawberry | Spring | 3c | 9c | 5 days |
| 🌻 Sunflower | Summer | 2c | 7c | 6 days |
| 🥬 Lettuce | Spring | 2c | 5c | 3 days |

Crops grow only while their bed is watered. Dry beds stall growth — watch the blue water bar under each plot.

## How to play

- **Arrows / WASD** — move the gardener between beds
- **1–6** or click the seed pouch — pick a seed
- **E** or click an empty bed — plant the picked seed
- **Hold Space** or click a thirsty bed — water it with the can
- **H** or click a ripe crop — harvest it for coins
- **X** or click a weed — pull it out
- **B** — buy one seed of the picked kind
- **P** — pause

The season calendar on the right shows all 120 days; the seed pouch on the left holds your seeds and the harvest basket counts what you have sold.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. No build step, no dependencies, no network requests — the game is plain HTML, CSS and canvas JavaScript under `game/`.

## Screenshots

The three screenshots under `screenshots/` are real renders of the game's own code, staged with `?shot=start|play|end&seed=1` — the title screen over a spring garden, a summer day mid-play, and a winter garden near the end of the year.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).

# Reel Suspects

A movie and TV whodunit, built like Reel Smart. The TV shows a lineup of real characters (with the actors who played them), the game secretly picks one, and two teams take turns asking yes/no questions on their phones to clear the lineup and name the suspect. No accounts, no database. Everything runs from this GitHub repo.

**Play:** <https://apardali.github.io/reel-suspects/>

## How a game goes
1. **TV:** open the site → pick difficulty and number of cases → **TV + phones**. The lobby shows a room code and QR code.
2. **Phones:** scan the QR code (or open the site → **Join a game on this phone**), enter a name, pick a team. The TV can **Shuffle teams**.
3. **A turn:** one player from the team whose turn it is picks a yes/no question on their phone ("Is the character a villain?", "Has the actor won an acting Oscar?"). The game answers it, and every suspect who doesn't fit gets a CLEARED stamp on the TV and on every phone.
4. After the answer, that player can **accuse** a suspect or **end the turn**. A player can also skip the question and accuse straight away.
5. **Scoring:** a correct accusation is worth 5 points plus 1 for every other suspect still in the lineup, so solving it early pays more. A wrong accusation costs 5 points (scores never go below 0), clears that suspect, and passes the turn.
6. Turns rotate between teams and through each team's players. Teams take turns starting each case.

**Difficulty:** Easy = 16 suspects everyone knows; Medium = 24 suspects, a few less obvious; Hard = 24 suspects including deep cuts, plus 25 seconds to pick a question.

**One screen** mode needs no phones: tap questions in the side panel, then **Accuse** and tap a card.

**Host controls (TV):** in phone games the TV can still tap a question or accuse for the team whose turn it is (handy if a phone drops). **Reveal & skip case** ends a case with no points.

## The faces
Each character shows an original cartoon mugshot, generated from the character's id. The faces are made up and aren't meant to look like the character or the actor. The game is played from the names, actors, titles and clues.

### Adding real photos
Two ways, and both are optional:
- **On the TV:** **Photos** on the home screen. Upload a picture or paste an image link for any character. These are saved in that browser only.
- **For every device:** add an image to `img/suspects/` named after the character's id, for example `img/suspects/jack-sparrow.jpg` (ids are the first value of each row in `js/suspects.js`). It shows on the TV and the phones. Square images look best.

## How it works
- **Hosting:** GitHub Pages serves this repo (Settings → Pages → Deploy from branch → `main` / root).
- **TV ↔ phones:** peer-to-peer (WebRTC via [PeerJS](https://peerjs.com)), same as Reel Smart. PeerJS's free public service only introduces each phone to the TV; after that they talk directly.
- **Nothing is saved** except photos added on the Photos screen; scores live only in the TV's memory.
- **Fair lineups:** every lineup is drawn so no two suspects give exactly the same answers to every question, so a case can always be solved.

## Adding characters and questions
Everything is in `js/suspects.js`:
- `SUSPECTS`: one row per character, `[id, character, actor, title, year, kind, level, flags, genres]`. The comment at the top of the file explains the flag and genre letters (for example `W` = woman or girl, `V` = villain, `O` = actor has won an acting Oscar, `c` = comedy).
- `QUESTIONS`: each question's test. Add a new one by adding a flag letter to the characters and a line here.

Facts were checked as of December 2026. Oscar wins and "got a sequel" can change, so update the flags when they do.

## Limits to know
- Some strict networks (hotels, offices, some carriers) block direct connections; if a phone can't join, switch it between Wi-Fi and mobile data.
- The free PeerJS service has no uptime guarantee. To run your own, use `?peerhost=your.server&peerport=443`.

## Local testing
Serve the folder (`npx serve .`), run a local PeerJS server (`npx peerjs --port 9000`) and add `?peerhost=127.0.0.1&peerport=9000&peersecure=0` to the URL.

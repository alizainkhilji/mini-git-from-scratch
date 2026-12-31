# Mini Git From Scratch

**Git's core, reimplemented from scratch** in dependency-free JavaScript — content-addressable object store, blobs, nested trees, commits with parent chains, an index, log, checkout, status and diff. The same design that versions the world's code, small enough to read in one sitting.

## Engine features

- **Content-addressable storage** — every object keyed by SHA-1 of `type + length + content`, exactly like Git; identical files deduplicate automatically
- **Blobs, trees, commits** — nested directories become nested tree objects; commits form a parent-linked history
- **Index (staging area)** — `add` / `addAll` stage file hashes before committing
- **Log & checkout** — walk history, restore any snapshot to the working tree
- **Status & diff** — staged / modified / untracked detection, added/removed/changed between commits

## Run it

```bash
npm test     # hashing, commit chain, checkout, nested trees, status, diff, dedup
npm run demo # creates a repo, commits twice, checks out the first snapshot
```

## Usage

```js
import { MiniGit } from "./src/index.js";

const git = new MiniGit("./my-project").init();
git.addAll();
const first = git.commit("first commit");
// ... edit files ...
git.addAll();
git.commit("second commit");
console.log(git.log().map(c => c.message));
git.checkout(first); // time travel
```

## Architecture

| File | Role |
|---|---|
| `src/minigit.js` | Object store, index, tree builder, commit/log/checkout/status/diff |

## Author

**Ali Zain** — Developer from Burewala, Pakistan

- Portfolio: https://alizain.indevs.in
- GitHub: https://github.com/A322-sketch
- WhatsApp: https://wa.me/923035559246

For websites, web applications or custom software, contact on WhatsApp. Text and voice notes are both welcome.

## License

MIT — see [LICENSE](LICENSE).

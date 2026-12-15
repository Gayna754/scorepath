# Scorepath

Scorepath is an independent, local-first dashboard for ghfind. It reads a public ghfind score, displays the reported dimensions, suggests practical next steps for the lowest-scoring areas, and optionally saves score snapshots in the browser.

## Run it

Open `index.html` in a modern browser. No build step, account, API key, or server is needed. The page requests score data from `https://ghfind.com/api/score/{username}` when you submit a GitHub username. Internet access is needed for that lookup.

## What it does

- Shows the ghfind score and `Lv. floor(score)`.
- Displays score dimensions returned by ghfind.
- Prioritizes suggestions for the lowest reported dimensions.
- Saves up to 30 snapshots per username in the browser's local storage; it does not send the log anywhere.
- Includes an empty-state friendly experience and handles API errors.

## What it does not do

Scorepath does not automate commits, create pull requests, copy repositories, or claim that a particular task will raise a score. ghfind scores public evidence of sustained, original work and meaningful contributions; score changes are entirely up to ghfind's formula and the work's real impact.

## Attribution

Scorepath is an independent companion and is not affiliated with ghfind. Score data is fetched from ghfind's public API. See [ghfind's scoring methodology](https://ghfind.com/en/methodology).

## License

MIT. See [LICENSE](LICENSE).

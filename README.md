# Scorepath

Scorepath is a free, local-first dashboard for turning a ghfind score into an open-source work plan. It combines a public score breakdown with a live GitHub issue finder and a private contribution log that stays in the browser.

## Run it

Open `index.html` in a modern browser. There is no build step, account, API key, or server. An internet connection is needed to fetch public score and issue data. The app uses ghfind's public score endpoint and GitHub's public REST API.

## Features

- Load a ghfind score and show its reported dimensions and level.
- Prioritize practical next steps for the lowest dimensions.
- Search recent open, unassigned issues by language, label, topic, and minimum repository star count.
- Show repository star counts and languages when GitHub returns the metadata.
- Track an issue through saved, checking fit, working, PR open, and merged statuses.
- Keep notes and score snapshots in browser storage; export the contribution log as JSON.
- Use the score and issue finder without a GitHub token. GitHub applies rate limits to unauthenticated searches.

## Privacy

Scorepath has no backend. Search requests go to ghfind and GitHub. Tracked issues, notes, repository metadata cache, and score history stay in the current browser's local storage unless you export the tracker. The app does not create commits, open pull requests, or submit issue comments.

## Responsible use

Scorepath is not affiliated with ghfind. It cannot promise a level increase. ghfind evaluates sustained original projects, substantive merged contributions, broader ecosystem impact, and authentic activity; a score can only change based on the public evidence its scoring engine recognizes. Always read a project's contribution guide and check that an issue is still available before working on it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the project's scope and contribution workflow.

## Attribution and license

Scorepath is an independent companion. Score results come from ghfind's public API. See [ghfind's scoring methodology](https://ghfind.com/en/methodology) and [GitHub's issue search documentation](https://docs.github.com/en/search-github/searching-on-github/searching-issues-and-pull-requests). Scorepath is MIT licensed; see [LICENSE](LICENSE).

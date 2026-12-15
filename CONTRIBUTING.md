# Contributing to Scorepath

Thanks for helping make Scorepath more useful. The project is a static, local-first dashboard for public ghfind scores and open GitHub issues.

## Scope

Contributions should improve one of these areas:

- Reliable score and dimension parsing from ghfind's documented public API.
- Useful, accurate issue discovery using GitHub's public API.
- Accessible, responsive interface behavior.
- Clear privacy and responsible-contribution guidance.

Scorepath must not automate commits, generate contribution activity, submit PRs or comments on a user's behalf, collect credentials, or claim a score increase is guaranteed.

## Before opening a pull request

1. Describe the user problem and the behavior you plan to change.
2. Check the current ghfind and GitHub API documentation before changing request formats.
3. Keep issue titles, descriptions, labels, and other remote content as text. Do not render untrusted API content as HTML.
4. Respect unauthenticated API rate limits and avoid adding a server or token requirement without discussion.
5. Keep saved notes and issue progress in local browser storage unless a change explicitly documents otherwise.
6. Include clear manual reproduction steps in the pull request description.

## Local development

Open `index.html` in a current browser. No dependencies are required. For browser environments that restrict local-file network requests, serve the folder with any simple static HTTP server.

## Pull requests

Keep pull requests focused. Explain the problem, the visible behavior change, how you checked it, and any new API requests or local data stored by the app. Do not include private user data, access tokens, or generated contribution history in sample fixtures.

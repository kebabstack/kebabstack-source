# Your first look at Kebabstack

**What needs attention today? Who can manage company devices?** You can explore the Hub with sample data or run a terminal check. Both work in a fresh clone with [Node.js](https://nodejs.org/) and npm. We recommend Node 24. The minimum is 22.22.2.

## Explore the Hub

Already cloned? Open a terminal in the folder containing this file and skip to `npm start`.

```sh
git clone https://github.com/kebabstack/kebabstack-source.git
cd kebabstack-source
```

```sh
npm start
```

Open the **`http://127.0.0.1:…` link printed in the terminal**. Leave that terminal running. You'll be signed in as Alex Morgan, a fictional company owner. There is no setup code, dependency install, ICP identity or Cloud Engine to prepare.

1. Choose **Local preview · Start here** and open **Operations**. Five sources report in. Find **Review overdue requests**. Desk has two. The sample stops at the summary.
2. Open **Permissions** and select **Assets**. Alex Morgan and Jamie Weber both have Admin access. Alex inherits it as a Hub owner. Jamie has an individual assignment.
3. Reload to reset sample permissions. Stop the server with **Ctrl+C**.

This is the Hub interface with [simulated responses](hub/test/preview-fixture.js). Connected apps run separately. Some actions are unavailable and some settings can stay in your browser. Use fictional values only. The preview cannot verify real sign-in, backend permissions or deployment readiness.

## Using a coding agent?

Open the cloned folder in your tool. Some agents read [AGENTS.md](AGENTS.md) automatically. For any agent you can paste this as your first message.

> Read AGENTS.md and START_HERE.md. Explore this checkout without editing files, installing packages, reading credentials, signing in or deploying. Run npm run check:quick from the repository root. Report what passed or failed and what remains untested. Explain how I can open the sample Hub and suggest the next step for my goal. Stop there.

You can run the same check yourself, even without a browser.

```sh
npm run check:quick
```

Look for **zero failures** and exit code 0. This checks the preview server, guide links and selected Desk, Watch and Crumbs logic. It uses a temporary loopback port and stops automatically. It does not run the complete release checks. You don't need an MCP server to explore the source.

## If you're stuck

| Symptom | What to do |
|---|---|
| Command missing or unsupported Node | Check `node -v` and `npm -v`. Install Node 24 with npm and reopen the terminal. |
| Missing script or package.json | Run `npm run` in the folder containing this file. Look for `start` and `check:quick`. If absent, check out a current copy of [the public repository](https://github.com/kebabstack/kebabstack-source). |
| Port busy or the page won't open | Use the latest printed URL. Remove `HUB_PREVIEW_PORT` to let the OS select a free port. A remote agent's loopback address belongs to its machine. Run `npm start` on your own computer to see the page. |
| Local servers blocked in a sandbox | Run `node --test desk/test/oncall-planning.test.mjs` for a smaller check. Report the preview as unverified. |
| A link asks you to sign in | Return to the printed local address and use **Local preview · Start here**. Never enter a real credential in the sample. |

## Choose what comes next

| Goal | Next step |
|---|---|
| Evaluate the alpha | Review [known gaps](docs/GAPS.md), [cost assumptions](docs/POSITIONING.md) and [recovery responsibilities](docs/OPERATIONS.md). |
| Install a disposable pilot on a Cloud Engine | Follow [Install, A0 and A1](docs/INSTALL.md) to check tools and build locally. Stop before A2. The operator chooses the engine, signs in and handles the live deployment and private codes. |
| Update an existing installation | Follow [Kitchen's update workflow](kitchen/INSTALL.md). Keep the existing workspace. |
| Change the source | Read [Contributing](CONTRIBUTING.md) and the affected module's documents. Run the full checks before proposing changes. |
| Connect your own app | Follow the [SDK walkthrough](docs/agent/onboard-app.md) with a test Hub. |
| Let an assistant use installed apps | After setup, see the [optional MCP server](kebab-mcp/README.md) for access as a signed-in person. |

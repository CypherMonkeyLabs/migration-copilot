# Migration Copilot

**Live demo:** https://cyphermonkeylabs.github.io/migration-copilot/  
**Source:** https://github.com/CypherMonkeyLabs/migration-copilot  
**License:** MIT


LAB. This is a static web page and a small command-line tool. You give it a synthetic Cisco contact-center export. Four browser agents count the objects, map them to a cloud target, flag the gaps, and write a cutover pack.

It does not connect to a live contact center. It does not call a model. The sample files are invented.

## Why it matters

A move off an on-premises contact center dies in the inventory. Dialed numbers, skills, scripts, and IVR apps live in different places, and the cloud products do not use the same words. This lab puts one synthetic export through the same four steps a person would do by hand, and it shows the confidence of each guess.

It pairs with the UC Lab campus: https://github.com/CypherMonkeyLabs/uc-lab-free-university-mesmerizing

## Run it

From this folder:

```
npm install
node --test test/acceptance.test.mjs
node cli/migrate.mjs --fixture fixtures/small.json --target webex --out /tmp/mc-pack
node cli/serve.mjs
```

Then open http://127.0.0.1:8765/ on the same machine. `npm install` is only for the browser check. The page and the CLI need Node and nothing else.

Targets are `webex`, `genesys`, and `five9`. Fixtures are `fixtures/small.json` (10 objects), `fixtures/medium.json` (60), and `fixtures/messy.json` (orphans, a loop, custom IVR).

The browser check (it uses the Chrome already installed; set `CHROME_PATH` to point at another build, and `PORT` if 8765 is taken) is:

```
node test/browser.mjs
```

## 90-second demo

1. Open the page. Point at the LAB label and say the export is synthetic.
2. Leave the small export and Webex Contact Center selected. Press Run agents.
3. Read the hand-off: Inventory, Mapper, Risk, Plan, in that order.
4. Say the inventory counted 10 objects and found no orphans.
5. Switch the diagram to After and show one route landing on an entry point.
6. Press Download pack. Open the markdown and show one Given, When, Then test.
7. Switch the export to Messy and the target to Five9. Run again.
8. Point at the orphan, the script loop, and the custom CVP Java risk.
9. Say the hostile name is visible as text and did not run.
10. Stop. Do not claim this changed a real contact center.

## What you get

A zip with `migration-pack.md`, `migration-pack.json`, and `mappings.csv`. The page draws the before and after routes and prints the mermaid source under the picture.

## Credits

Inspired by Andrej Karpathy; built with Grok Bot. Published by CypherMonkey Labs under the MIT license.

# Prior art

Checked 9 December 2026 (Arizona time). This note cites the public pages that were actually opened. It is a research note, so the links below are the sources. The product readme does not repeat them.

This lab does not claim those vendors' features. It does not move a real contact center.

## Cisco, Unified CCE to Webex Contact Center

*Transitioning from Cisco Unified Contact Center Enterprise to Webex Contact Center*, Deployment Guide, March 2026.

https://www.cisco.com/c/dam/en/us/td/docs/solutions/PA/mcp/DEPLOYMENT_CONTACT_CENTER_UnifiedCCE_to_WebexCC.pdf

What it is: a process guide. Prepare, plan, design, implement, optimize. It tells a team to collect agents, queues, skills, scripts, CVP external scripts, and desktop differences, then map them to Webex Contact Center.

What it lacks: a parser. There is no file you run on an export, no confidence label, no Genesys or Five9 column, and no downloadable test per route.

What this lab adds: a synthetic export goes through a fixed mapping table and comes back as markdown, JSON, and CSV without a tenant login.

## Webex, Unified CCX migration tool

*Migrate Cisco Unified Contact Center Express to Webex Contact Center*, Webex help, read 9 December 2026.

https://help.webex.com/en-us/article/0hd75db/Migrate-Cisco-Unified-Contact-Center-Express-to-Webex-Contact-Center

What it is: a discovery tool aimed at Contact Center Express. The page says the tool keeps changing and may not cover every current feature, and that it needs access to the Express server.

What it lacks: Unified CCE scripts, precision queues, and CVP. It is not an offline file. It does not target Genesys Cloud or Five9.

## Genesys

*Genesys Cloud CX Maturity Level*, Genesys documentation, read 9 December 2026.

https://all.docs.genesys.com/UseCases/Current/GenesysCloudMigration

What it is: a maturity model for moving Genesys workloads toward Genesys Cloud. The page frame lists the guide. It is not a Cisco field map.

*Genesys Engage Migration for Echopass Guide*, PDF dated 12/31/2021.

https://all.docs.genesys.com/images/pdf/en-PSAAS-Public-EMG-book.pdf

What it is: a map from Enterprise Legacy Cloud (Echopass) applications to Genesys Engage cloud. EchoRouting becomes Designer. EchoAdmin becomes Agent Setup.

What it lacks: Unified CCE objects, a file format, confidence labels, and any path to Webex or Five9. The PDF says the online docs are the authority.

## Five9

*Five9 Is Ready for Your Genesys PureConnect Contact Center*, Liftoff white paper, file name dated September 2022.

https://www.five9.com/sites/default/files/2022-09/white_paper_liftoff_genesys_pureconnect_2022_09.pdf

What it is: a services story. Liftoff is a team and a questionnaire (infrastructure, third-party apps, workflow change) for moving Genesys platforms to Five9.

What it lacks: a tool, a Cisco object list, and an artifact the reader can regenerate. You cannot point it at a JSON export.

## Public GitHub tools

`sieteunoseis/cisco-ucce`, MIT, repository created 20 March 2026. Read 9 December 2026.

https://github.com/sieteunoseis/cisco-ucce

What it is: a read-only CLI for a live Unified CCE 12.6 system. It can list agents, skill groups, call types, precision queues, dialed numbers, and peripheral gateways, and it can write CSV.

What it lacks: it needs a live host and credentials. It does not map to a cloud target, flag script loops, or write a cutover plan.

`simranjit-uc/Cisco-UCCX-WxCC-Migration`, MIT, repository created 23 May 2025. Read 9 December 2026.

https://github.com/simranjit-uc/Cisco-UCCX-WxCC-Migration

What it is: extract Contact Center Express over its API, transform teams, queues, and skills into Webex Contact Center spreadsheets, then push them with OAuth.

What it lacks: Unified CCE, precision-queue steps, ICM scripts, CVP Java, Genesys, and Five9. It writes into a live tenant. This lab never does that.

## Where this lab is ahead, and where it is not

Ahead: one offline export, three targets, a confidence label on every object, named risks (including a loop and custom CVP), one test per route, and a browser agent network that does not need a key.

Not ahead: the vendor guides and the live tools talk to real systems. This lab does not. The mapping table is a lab opinion, not a vendor certification. It will miss a script feature that is not one of the named node types.

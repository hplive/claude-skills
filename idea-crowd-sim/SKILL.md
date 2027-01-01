---
name: idea-crowd-sim
description: Stress-test a product, feature, pricing or campaign idea with a simulated crowd. Invents dozens of varied personas, deals them cards that do not repeat, asks each one blind, keeps a ledger so an idea only counts once, and can also let them argue on two fake social networks. Then reports who liked it, who hated it, why, and the angles nobody had thought of. You can then "talk" to any persona. A light take with no extra service to pay on the MiroFish / OASIS method, run with subagents. Use when someone asks "will this idea work?", "what would people say about X?", "simulate users/customers reacting", "test my pricing", "MiroFish", or wants objections before a launch, pitch or meeting.
---

# Idea crowd simulation

What this is for: **finding angles, not deciding.** The personas are one or a few similar models doing many voices. Change the model, the wording of the brief or the persona mix and the verdict can flip. Say this in the report every time, and never present the result as market research or a prediction.

Inspired by MiroFish (github.com/666ghj/MiroFish, built on CAMEL-AI's OASIS). That engine runs thousands of agents with memory on simulated Twitter and Reddit; it is free software but needs a paid LLM API and a memory service. This skill keeps the useful part (varied people, real disagreement, two networks, a harvest at the end) at the scale of a few subagents.

## 1. Brief (5 minutes, before any agent runs)

Write `brief.md` in a scratch folder. Keep it to what an outsider would see:
- the idea in two lines, who makes it (solo founder? big company? that changes trust);
- what is free, what is paid and the **real prices**;
- the alternatives people already use (named competitors, "doing nothing", spreadsheets);
- what is still undecided (so personas can push on it).

Pull facts from the project's own docs when they exist. Do not oversell in the brief: marketing language makes the crowd friendlier than real people.

Ask the user only if the price or the target market is unknown. Otherwise go.

## 2. Deal the cards (this is what stops repetition)

Left alone, one model invents the same ten people every time. So the script deals them:

```
node scripts/deal.mjs --n 12 --seed 7 --axes axes.json --out cards.json
```

- Each card mixes age, country, money, constraint, past burn, voice and starting stance. Values are spread evenly and the script keeps the deal whose closest pair has least in common. It prints how many traits that pair shares.
- `--axes` adds or replaces axes. Add one or two that matter for this idea (who they play with, which tool they use now).
- `--avoid old-cards.json` keeps a later round away from people already used.
- Every card also carries a **job** that pulls a different way: kill it, sell it, copy it cheaper, abuse it, misunderstand it, name what they would pay for that is not on the list, and so on.
- Cards are prompts for variety, not claims about a country or an age. Drop a combination that makes no sense.

Start with 8 to 12 cards. More only if section 4 says so.

## 3. Blind round, one subagent per card

Launch them in the **same message**, in the background, with `templates/persona-prompt.md`. Each reads only the brief, never another answer, and returns at most 180 words.

Mix models across the cards (`--models haiku,sonnet,opus` is the default). In the one test so far, Opus gave 9 new ideas in 12, Sonnet 6, Haiku 1; the jobs differed too, so treat it as a hint. If money is tight, drop the weakest model before dropping people.

Want the arguments as well, and who changes their mind? Run `templates/segment-prompt.md`: 3 or 4 groups of about 10, debating on two fake networks. It is good at showing **how strong** an objection is, and weaker at finding new ones. Run it first and use its ideas as the start of the ledger.

## 4. The ledger, and when to stop

Keep `templates/ledger.md`. After each round:
1. Put every idea on the list **once**, merging the same thing said differently.
2. Before calling an idea new, search the **full text** of earlier rounds, not just the summaries. In the test, five ideas that looked new had already been said.
3. Count ideas offered, new and already said.

**Another round?** Only if the last one brought two or more new ideas that matter, and the user wants to spend more. Deal new cards with `--avoid`, and paste the ledger into the prompt with: "these are taken; an answer that repeats one does not count".
Stop as soon as a round brings fewer than two. Never pad the report to look busy.

What the test showed (one idea, so a hint, not proof): a group round of 40 personas gave 25 different ideas. A blind round of 12 cards then gave 15 more, but used about 2.7 times the tokens, because every subagent carries its own fixed cost.

## 5. Report

Read the summaries (open the full files only to quote). Write the report from `templates/report.md`, in the user's language:
1. **Verdict in one line**, plus the caveat (one model, many voices).
2. **How many different ideas**, per round: offered, new, already said. Lead with this, not with how many people spoke. Add a stance scoreboard only if a group round ran.
3. Top objections across segments, with counts, merged when they are the same thing said differently.
4. What people loved (the hooks).
5. **Angles nobody had thought of**: the reason to run this. Be strict: only list things the founder's docs do not already address.
6. Arguments that changed minds: use them in the landing page, pitch or store text.
7. What to do next: 3 concrete, cheap checks with real people (a question to ask 5 real users, a fake-door test, a call with one buyer).

Save the report and the raw simulation files where the user keeps product docs (e.g. `docs/product/crowd-sim-YYYY-MM-DD.md` plus a folder for the raw files), and tell them in a few bullets. Long reports lose people: lead with the verdict and the surprises.

## 6. Talk to a persona (optional)

When the user wants to question someone ("pergunta à Rosa porque é que não pagava"), spawn a small agent with that persona's card and their posts from the raw file, and ask it to stay in character and answer briefly. Or continue the segment agent with SendMessage if it is still addressable. Tell the user again that it is a simulated voice.

## Rules that mattered

- Real prices and real competitors in the brief, or the crowd invents its own.
- Do not let the crowd converge: if almost everyone ends positive, the run is too friendly. Rerun the segment with a harsher mix or tell the user the result is suspect.
- Personas speak in their own language and register (typos, slang, short replies). Polished paragraphs from everyone mean the voices are not distinct.
- Never put the user's private data (emails, revenue, customer names) into the brief. Anything in it can end up in files the user shares.
- Cost: every subagent has a fixed cost, so 12 blind cards cost more than 4 groups of 10. Say so before going past 12. Do not scale to "thousands" to imitate MiroFish; more voices from one model mostly add repetition, not insight.
- Repetition never reaches zero: the voices come from similar models. The ledger is what keeps it out of the report.

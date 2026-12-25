---
title: Rosetta
url: /#projects
updated: 2026-12-25
---
# Rosetta

## One line
Rosetta is an AI tool that explains each GitHub commit to everyone on a team, in words that suit their role.

## Problem
Engineers push code, but managers, clients and marketing also need to know what a change means for them.

## Users
Six kinds of reader: engineer, senior developer, intern, manager, client and CMO.

## My role
Vaibhav was UI/UX designer and team lead. His main focus was UI/UX, and he also debugged the product.

## Team
A team project by Team CodeCrunchers.

## What I built
The UI/UX, and fixes for problems he found while debugging.

TODO: name two or three screens or fixes in Rosetta that were yours

## What others built
TODO: which parts of Rosetta teammates built, by role and without names

## Tech and why
Next.js, React, TypeScript and Tailwind CSS for the app, and Mermaid for flowcharts. Gemini writes the explanations. Groq checks them, so a different model judges the work. Data is in Firestore. A GitHub App receives new commits through webhooks.

## How it works
1. An engineer pushes a commit and GitHub notifies Rosetta.
2. Gemini writes six versions of the explanation and a flowchart.
3. Code rules and a second AI model check each explanation against the real code change and score it out of 100.
4. Below 75, it is rewritten once with the problems as feedback. If it is still below 75, it is flagged for an engineer to review.
5. Each person sees the version for their role. With "Ask Why", questions are answered from the code or sent to the engineer who wrote it.

## Hardest problem
The idea stage: deciding what to build and how to start.

## Result
Working product with public code. On free AI plans it can explain about 20 commits a day.

TODO: the hackathon Rosetta was made for, and how it placed

## What I would improve
How AI is used in it, and making it more responsive and free of lag.

## Links
Code: https://github.com/vaibhav025/Rosetta

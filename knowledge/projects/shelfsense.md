---
title: ShelfSense
url: /#projects
updated: 2026-12-25
---
# ShelfSense

## One line
ShelfSense shows online sellers the price and stock of their products and their rivals' products, on a live heatmap.

## Problem
On quick-delivery apps every local store has its own stock, so a product can be missing in one area and available two kilometres away. Sellers do not see the sales they lose.

## Users
Sellers on quick-delivery apps and online marketplaces.

## My role
Vaibhav was the UI/UX designer. He also looked for flaws in the product. He did not build the backend.

## Team
Built by Team CodeCrunchers for HackIIITD.

## What I built
The user experience, the design system, 9 screens, and the design of the one-tap Telegram approval flow. Every status colour also has an icon and a label.

## What others built
Teammates wrote the backend and the full-stack and front-end code.

## Tech and why
Next.js for the website and FastAPI (Python) for the backend. Supabase stores the data. TinyFish web agents read the shopping sites the way a shopper would. The Gemini API writes summaries and advice, and a Telegram bot sends alerts.

## How it works
1. A seller adds a product and confirms its rivals.
2. Web agents check price and stock. On Zepto and Instamart this is done for each pincode. Amazon and Flipkart are checked once per listing, not per pincode.
3. Results appear on the heatmap with a screenshot as proof.
4. AI explains what is happening and suggests an action.
5. The seller approves it with one tap on Telegram. Nothing changes without approval.

## Hardest problem
The idea stage: deciding what to build and how to start.

## Result
Working hackathon prototype with public code. The backend ran locally for the demo, and applying price changes in seller dashboards is not connected yet.

TODO: how ShelfSense placed at HackIIITD

## What I would improve
How AI is used in it, and making it more responsive and free of lag.

## Links
Code: https://github.com/vaibhav025/HackIIITD

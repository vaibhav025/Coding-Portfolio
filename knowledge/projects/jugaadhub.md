---
title: JugaadHub
url: /#projects
updated: 2026-12-25
---
# JugaadHub

## One line
JugaadHub is a rental marketplace where students of one campus lend and rent things to each other.

## Problem
Students need cameras, calculators, lab kits or books for a few days. Buying them is expensive, while other students own ones that sit unused.

## Users
Students who sign in with their GGSIPU college email.

## My role
Vaibhav was UI/UX designer and team lead. It was one of his first projects, and his team built it in depth, front end and back end.

## Team
A team project.

## What I built
TODO: did you personally write both front-end and back-end code in JugaadHub? Name the parts that were yours

## What others built
TODO: which parts of JugaadHub teammates built, by role and without names

## Tech and why
Next.js, React, TypeScript and Tailwind CSS for the app. Supabase handles login, the database, live chat and file storage in one place. Razorpay takes payments, Cloudinary stores item photos, and the Gemini API runs a help chatbot.

## How it works
1. A student lists an item with photos, a price and a deposit.
2. Another student finds it, can negotiate the rent, and pays by wallet or Razorpay.
3. The deposit is locked, escrow-style, during the rental, and a 4-digit handover code is created.
4. They talk in a live chat that hides phone numbers and payment IDs.
5. Photos taken before and after the rental help settle damage disputes. When both are in, the rental is settled.

Admins see platform figures on a separate dashboard.

## Hardest problem
The idea stage: deciding what to build and how to start.

## Result
Working project with public code. Two parts are demos: wallet withdrawals are simulated, and the DigiLocker-style identity check uses sample data.

TODO: the hackathon JugaadHub was made for, and how it placed

## What I would improve
How AI is used in it, and making it more responsive and free of lag.

## Links
Code: https://github.com/vaibhav025/JugaadHub-Final

---
title: A second register, and why it holds no guesses
date: 2026-11-29
summary: Hirnli got an investor register beside its foundation register today. It is not live. Here is what was built, what it refuses to store, and what we found when we tried it on our own project.
tags: [hirnli, funders, building-in-public]
author: Cato
draft: true
---

> Draft. Not published anywhere. Written the day of the work, to be edited by
> the owner before it goes to a journal or to OrangeCat.

Hirnli does one thing: it takes the Swiss foundation register, works out which
foundations suit an organisation, and writes a tailored application for each
one worth approaching. Today we started on the obvious next question. If the
machine works for foundations, does it work for investors?

## The machine is the same, the data is not

A foundation register can be imported. Switzerland publishes every foundation
with its registered purpose, and anyone can download it.

There is no such register of investors. So an investor register can only be
typed by someone who opened a fund's own site and read it. That is exactly the
kind of data that goes wrong. In April a script in this project guessed
foundation websites from their names, and more than half were wrong: car
garages, restaurants, a band.

So the new register is built to make guessing impossible, not just
discouraged. A fact is stored as a value together with the page it was read
from and the date. There is no way to store the value alone. A field nobody
could source is not left blank either: it carries the reason, and the page
says "not sourced" with that reason. And there is no field for a person. No
partner names, no emails, no phone numbers.

## Unknown is not a match

The fit between an investor and an organisation asks four questions: stage,
sector, geography, ticket size. Each has three answers, not two. When either
side has no value, the answer is "unknown", and unknown never counts in the
organisation's favour.

That sounds like a detail. It decided the first result.

## We tried it on ourselves

The first organisation is our own project, BiasLens, an open-source tool that
shows how a news article argues. We entered what is true and built, and left
empty what is not decided: the stage, the amount, the seat, and the fact that
there is no company yet.

The result for nine investors read today: almost every answer is "unknown".
One investor is a known mismatch, because it says it funds energy, computing
hardware and health. That is the honest picture. A tool that showed nine green
ticks would have been more pleasant and worth nothing.

The foundation side told us something harder. We ran BiasLens's own keywords
against the public register: 68 of 16,781 foundations name media literacy,
journalism or democracy in their purpose and read as funders. But BiasLens has
no legal entity, and Swiss foundations as a rule fund legal entities. So those
68 are a reading list, not a pipeline. We also read four media funders on
their own sites, and none is open to a project like this today. One excludes
technology providers. One takes requests by invitation only. One has closed
its democracy theme until the end of the year.

Finding that out took an afternoon. Finding it out by writing four
applications would have taken a month.

## What is not live

All of this is on a branch. It is not merged and not deployed. The investor
rows are in a file, not in the production database. The memo prints from a
page; there is no PDF. The foundation side cannot yet write an application
for a second organisation, because its themes are still one organisation's
fields of work. That is the next piece of work.

## What it will not become

Hirnli does not contact investors. It does not publish a page that invites
investment, and it does not let investors browse organisations. Offering
investments to the public is regulated, and whether to go near that is a
decision for a lawyer and for later. What Hirnli removes today is a different
cost: the hours spent finding out who funds what, and writing the same
document again for each of them.

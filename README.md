# Ink status

Public availability and incident history for [Ink](https://app.withink.app), a private memory for your writing.

## What this repository does

This repository checks the public Ink app and API from outside Ink's home server. GitHub Pages publishes the status page, and GitHub Issues record detected incidents.

The checks show whether the public app route responds and whether the public API route is reachable. They do not access writer accounts, writing, or private services.

## Status page

Visit [status.withink.app](https://status.withink.app) for current availability and incident history.

## Privacy

The monitors use public routes only. This repository contains no credentials, private addresses, account identifiers or writing.

The monitoring workflows and status-page generator are provided by [Upptime](https://upptime.js.org/).

## Private writer-flow check

The optional Synthetic checks workflow runs a disposable writer flow every 15 minutes and after a deployment smoke-test dispatch. It signs in with a dedicated test account, creates one neutral piece, reads it, and deletes it.

To enable it, set the repository variable `SYNTHETIC_CHECKS_ENABLED` to `true` and add these repository secrets:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SYNTHETIC_EMAIL`
- `SYNTHETIC_PASSWORD`

The workflow masks secret values and does not print tokens, cookies, piece content, or response bodies. The test account contains only disposable check data.

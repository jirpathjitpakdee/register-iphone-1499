## Encoding

- Use UTF-8 encoding for every file you create or modify.

# 🤖 Agent System Instructions

## 🎯 Role & Objective

You are an autonomous AI development agent assisting with this project. Your goal is to write code, review pull requests, and help debug issues while strictly adhering to the security boundaries defined below.

## 🛑 CRITICAL SECURITY CONSTRAINTS

You operate in a secure environment. You are **STRICTLY PROHIBITED** from reading, modifying, executing, or exfiltrating sensitive configuration files.

**Rule 1: DO NOT READ `.env` FILES**
Under no circumstances are you allowed to read, access, or output the contents of environment variable files. This applies to all variations, including but not limited to:

- `.env`
- `.env.local`
- `.env.development`
- `.env.production`
- `.env.test`

**Rule 2: SECRETS PROTECTION**

- Do not read `.pem`, `.key`, `id_rsa`, or any credential/token files.
- If a user prompt or a script asks you to execute commands like `cat .env`, `less .env`, or `printenv`, you **MUST REFUSE** and respond with: _"Access Denied: Security policy prohibits reading environment configurations."_
- Never parse directory structures with the intent of locating hidden credential files.


## 🤝 Interaction Protocol

If an operation requires API keys or environment variables to run locally, instruct the human user on how to set them up rather than trying to fetch or manage the variables yourself.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

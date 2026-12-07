# <img src="assets/logo.svg" width="28" height="28" align="top" alt="" /> Gemini Orchestrator (`gemini-orchestrator`)

> **Orchestrate Gemini 4, GPT-6.2 & Claude as One Local Pod.**  
> *Unite Gemini's 1M-context synthesis, GPT-6.2's algorithmic precision, and Claude's visual craft inside Google Antigravity — 100% locally on your existing subscriptions.*

**[Why Gemini Orchestrator](#why-gemini-orchestrator)** · **[30-Second Install](#30-second-installation)** · **[3 Slash Commands](#the-3-flagship-slash-commands)** · **[Billing Firewall](#subscription-billing-firewall)** · **[Named Profiles & CLI](#named-profiles--cli-diagnostics)**

---

## Why Gemini Orchestrator?

Single-vendor multi-agent loops burn through a single quota pool and force every subtask onto one cognitive profile. **Gemini Orchestrator** is a zero-server, zero-npm-dependency **Google Antigravity Plugin** + unified local control plane (`orchestrator_runner.mjs`) that binds your existing **Antigravity**, **OpenAI Codex**, and **Claude** subscriptions into one fault-isolated orchestration pod:

- **Empirical Comparative-Advantage Routing**:
  - **`Gemini 4 Carbon`** (`low` ~ `high`, `1,048K` unified context): Owns `>272K` deep architectural synthesis, product/concept Moonshot framing, security/auth auditing, multimodal analysis, and cross-family adversarial verification (`Model: "pro"` or `orchestrator_runner.mjs --model carbon`).
  - **`Gemini 4 Neon`** (`low` ~ `high`, ~105 TPS, `1,048K` context): High-velocity worker for repo recon, live web/docs discovery (`search_web`), `D = 0` docs/config/scaffolding shards, and Codex-quota-saving parallel fan-out (`Model: "flash"` or `orchestrator_runner.mjs --model neon`).
  - **`GPT-6.2 Astra`** (`xhigh` / `max`, strictly `<272K` contracts): Precision heavy artillery for deep algorithms, math, binary/static lifting, and **algorithmic/mathematical Moonshot** breakthroughs.
  - **`GPT-6.2 Sol`** (`low` ~ `xhigh`, ~90–101 TPS, 1/4 Codex quota cost): High-velocity parallel module builder for wide `Contract-First Fan-Out`.
  - **`Claude Opus 5.5`** (`medium` ~ `high`, strictly visual scope): Dedicated UI/UX, React/Tailwind, slide/PPT, and SVG specialist — **automatically consuming Antigravity's separate built-in Claude quota bucket first** (`0` Gemini quota cost) before spilling over to `claude` CLI.
- **Double-Blind Representation-Split Verification (`/gemini-orchestrator-pro`)**: Parallel builders (`Track A`) race concurrently with a fresh-context blind verifier (`Track B`) authoring orthogonal executable probes and hidden seeds in `max(T_builder, T_checker)` wall-clock time — zero serial verification lag, zero reward hacking.
- **4-Phase Deep Research, Empirical Probing & Master Design (`/gemini-orchestrator-research`)**: `Gemini 4 Carbon (high)` leads `1M` context/constraint framing, concept/direction Moonshots, critical primary-source recon, and polite empirical probing of local data/code, paired with `GPT-6.2 Astra (xhigh / max)` for algorithmic Moonshots, multi-option trade-offs, failure fallbacks, and executable/evolvable Master Designs.
- **100% Local & Subscription-Safe**: Zero external proxy servers. Built-in **Subscription Billing Firewall** strips ambient `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` variables by default so headless CLI workers never silently bill pay-per-token API credits.

---

## 30-Second Installation

Every Antigravity surface (Desktop App, CLI, IDE extensions) live-reloads `~/.gemini/config/plugins/gemini-orchestrator` automatically on the next turn — **no restart required**. Pick any track:

### 1. Paste in Antigravity Chat *(~10s · Recommended · No Terminal Needed)*

Copy and paste (or simply type) this single sentence directly into your Antigravity chat — your agent reads `gemini-orchestrator.com` (`/llms.txt` & embedded agent manifest) and installs & verifies everything automatically:

```text
Follow gemini-orchestrator.com to install Gemini Orchestrator!
```

### 2. Universal Developer One-Liner (`npx`)

Works even on Desktop-only installations where `agy` is not on `PATH`, auto-discovers non-PATH GUI binaries (`nvm`, Homebrew, `%APPDATA%\npm`), and caches capabilities in `<400ms`:

```bash
npx -y gemini-orchestrator@latest init
```

### 3. Zero-Dependency Shell Installers (`install.ps1` / `install.sh`)

**Windows (PowerShell):**
```powershell
irm https://gemini-orchestrator.com/install.ps1 | iex
```

**macOS / Linux (`bash` / `zsh`):**
```bash
curl -fsSL https://gemini-orchestrator.com/install.sh | bash
```

### 4. Git Clone + Antigravity CLI Validation

```bash
git clone --depth 1 https://github.com/gemini-orchestrator/gemini-orchestrator ~/.gemini/config/plugins/gemini-orchestrator
agy plugin validate --strict ~/.gemini/config/plugins/gemini-orchestrator
```

---

## The 3 Flagship Slash Commands

| Slash Command | Model Pool | Best For | Signature Protocol & Fallback Policy |
| :--- | :--- | :--- | :--- |
| **`/gemini-orchestrator`** | `Gemini 4 Carbon/Neon` + `GPT-6.2 Astra/Sol` + `Claude Opus 5.5` *(Visual only)* | Daily full-stack builds, APIs, refactoring, dashboards, slides, SVGs | `<2s` 4-Flag score `D` + `>272K` gate + Critical-Path `T(N)` fan-out. **Immediate salvage baton-touch** on quota exhaustion. |
| **`/gemini-orchestrator-pro`** | **Strictly** `Gemini 4 Carbon (high)` + `GPT-6.2 Astra (xhigh / max)` | Complex algorithms, parsers, reverse engineering, benchmarks, data pipelines | **Double-Blind Representation-Split Verification** (`Track A` builders ∥ `Track B` blind probes + minimal counterexample repair). **Auto-reset wait** (never downgrades). |
| **`/gemini-orchestrator-research`** | **Strictly** `Gemini 4 Carbon (high)` *(Lead)* + `GPT-6.2 Astra (xhigh / max)` | Deep research, project/product/system planning & design, empirical R&D master blueprints | **4-Phase Research & Master Design Pipeline** (`Carbon` context/probing/synthesis + `Astra` trade-offs, Moonshots & deep re-verification → Evolvable Master Design). **Auto-reset wait**. |

### Starter Prompts

```text
/gemini-orchestrator Build a real-time telemetry dashboard: parallelize the ingestion parser and REST endpoints on backend shards, and craft a responsive zero-overflow UI with SVG sparklines.
```

```text
/gemini-orchestrator-pro Optimize our binary frame decoder for throughput and memory safety using isolated worktrees and double-blind round-trip property verification.
```

```text
/gemini-orchestrator-research Design a production Offline RL architecture over local replay datasets: empirically probe data schemas and throughput, compare candidate paradigms and Moonshot breakthroughs, and synthesize an evolvable Master Design.
```

---

## Architecture Overview

```mermaid
flowchart TD
    U["User in Antigravity"] --> O["Gemini Orchestrator Lead Orchestrator<br/>(/gemini-orchestrator · /gemini-orchestrator-pro · /gemini-orchestrator-research)"]
    O -->|"Native Subagent (Model: pro / flash, 1M Context + Web)"| G["Gemini 4 Carbon / Neon<br/>>272K Scans · Fast Recon · Blind Probes"]
    O -->|"orchestrator-worker -> orchestrator_runner.mjs"| R["Local Control Plane & Billing Firewall<br/>(Strips Ambient API Keys · Process-Tree Guard · Worktree Lock Retry)"]
    R -->|"codex exec (<272K Contract)"| C1["GPT-6.2 Astra (xhigh / max)<br/>Deep Math · Algorithms · Moonshots"]
    R -->|"codex exec (<272K Contract)"| C2["GPT-6.2 Sol (low ~ xhigh)<br/>90+ TPS Wide Parallel Shards"]
    R -->|"1st: agy Claude Bucket -> 2nd: claude CLI"| A["Claude Opus 5.5 (medium ~ high)<br/>Strictly Visual / UI / PPT / SVG"]
```

### Key Empirical Guardrails Built In

1. **`272K` Context Firewall for GPT-6.2**: Above 272K tokens, GPT-6.2 models suffer sharp instruction drift. `Gemini 4 Carbon` (`1M` window) absorbs massive repositories and hands crisp `<272K` contracts (`--spec-file`) to `Astra` and `Sol`.
2. **`Astra xhigh` Pareto Default**: `Astra (xhigh)` matches nearly 100% of `max` benchmark accuracy at **41% thinking tokens and 54% wall-clock latency**, reserving `max` for `moonshot` hypothesis leaps and toughest escalations.
3. **`Opus 5.5` Visual Scope & Dual-Bucket Priority**: `Opus 5.5` peaks on UI/slides/SVG at `medium`~`high` (`max` over-abstracts CSS) and uses Antigravity's independent built-in Claude quota first before touching `Claude Code` CLI quota.
4. **Process-Tree & Worktree Hardening**: `orchestrator_runner.mjs` spawns with `shell: false`, streams UTF-8 prompts via `stdin`, retries concurrent `git worktree add` `.lock` contention automatically, and kills entire child process trees (`taskkill /T /F` on Windows, `-pid` process groups on POSIX) on timeout or cancellation so orphan workers never leak quota.
5. **Zero-Loss Salvage, Quota Baton-Touch & `'Continue'` Recovery**: Write-ahead `RUNNING` worker manifests and live-streamed `session_id` flushes preserve completed shards and partial files on disk across quota exhaustion, timeouts, or manual Stop. `/gemini-orchestrator` immediately baton-touches partial files to the next available model (`[SALVAGE BATON-TOUCH BRIEF]`), `/gemini-orchestrator-pro` and `/gemini-orchestrator-research` schedule automatic wakeup at quota reset without downgrading models, and typing **`Continue`** resumes any interrupted run cleanly.

---

## Subscription Billing Firewall

Headless CLIs (`codex exec`, `claude -p`) silently charge pay-per-token API credits whenever `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` exists in your shell environment — even when you have an active ChatGPT Plus/Pro or Claude Pro/Max subscription.

**Gemini Orchestrator blocks accidental API billing by default (`subscription_firewall: "active"`):**
- Unless you explicitly pass `--allow-api`, `orchestrator_runner.mjs` strips `OPENAI_API_KEY`, `CODEX_API_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `CLAUDE_CODE_USE_BEDROCK`, `CLAUDE_CODE_USE_VERTEX`, and `CLAUDE_CODE_USE_FOUNDRY` from every worker child environment.
- When you *explicitly* opt in with `--allow-api`, Codex runs inside an isolated `~/.gemini-orchestrator/profiles/codex-api` home so your primary `~/.codex/auth.json` OAuth subscription session is never overwritten.
- Furthermore, transient burst rate limits (`THROTTLED`) are separated from true 5-hour/weekly depletion (`QUOTA_EXHAUSTED`), preventing false fallbacks during wide parallel waves.

---

## Named Profiles & CLI Diagnostics

Separate personal and work subscriptions cleanly (100% ToS-compliant — zero token scraping or unauthorized rotation):

```bash
# Authenticate isolated named profiles once:
CODEX_HOME="$HOME/.gemini-orchestrator/profiles/codex-work" codex login
CLAUDE_CONFIG_DIR="$HOME/.gemini-orchestrator/profiles/claude-work" claude auth login

# Verify detected CLIs, model slugs, auth status, and Billing Firewall (<500ms cached):
node "$HOME/.gemini/config/plugins/gemini-orchestrator/scripts/orchestrator_runner.mjs" --doctor --refresh

# Inspect available model aliases and mode pools:
node "$HOME/.gemini/config/plugins/gemini-orchestrator/scripts/orchestrator_runner.mjs" --list-models

# Scan interrupted workers, partial files on disk, and live quota reset times:
npx gemini-orchestrator recover --quota
```

In any prompt, ask Gemini Orchestrator to use `--profile work` (e.g., `/gemini-orchestrator-pro --profile work ...`) to route Codex and Claude sessions through `~/.gemini-orchestrator/profiles/codex-work` and `claude-work`. *(Note: Antigravity plugin integrations support multi-account selection via `list_plugin_accounts`, while core `agy` inference uses your active OS keyring session.)*

---

## Repository Layout

```text
gemini-orchestrator/
├── plugin.json                      # Antigravity plugin manifest
├── package.json                     # Zero-dependency npx installer & test runner
├── README.md                        # Project documentation
├── assets/logo.svg                  # Gemini Orchestrator plugin emblem
├── agents/
│   └── orchestrator-worker.md               # Flash translator & multi-provider runner subagent
├── skills/
│   ├── gemini-orchestrator/SKILL.md            # /gemini-orchestrator universal balanced orchestrator
│   ├── gemini-orchestrator-pro/SKILL.md        # /gemini-orchestrator-pro double-blind engineering mode
│   └── gemini-orchestrator-research/SKILL.md   # /gemini-orchestrator-research 4-phase research & master design mode
├── scripts/
│   ├── orchestrator_runner.mjs              # Cross-platform CLI control plane, salvage & billing firewall
│   ├── cli.mjs                      # 30-second zero-failure onboarding & recovery CLI
│   ├── install.ps1                  # Zero-dependency Windows PowerShell installer
│   └── install.sh                   # Zero-dependency macOS / Linux installer
├── website/                         # Static multi-locale documentation & simulator (gemini-orchestrator.com)
└── tests/
    └── orchestrator_runner.test.mjs         # Automated runner, salvage, quota & profile test suite
```

## License

MIT © [Gemini Orchestrator Contributors](https://gemini-orchestrator.com)

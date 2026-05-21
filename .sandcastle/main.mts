// Parallel Planner with Review — four-phase orchestration loop
//
// This template drives a multi-phase workflow:
//   Phase 1 (Plan):             An opus agent analyzes open issues, builds a
//                               dependency graph, and outputs a <plan> JSON
//                               listing unblocked issues with branch names.
//   Phase 2 (Execute + Review): For each issue, a sandbox is created via
//                               createSandbox(). The implementer runs first
//                               (100 iterations). If it produces commits, a
//                               reviewer runs in the same sandbox on the same
//                               branch (1 iteration). All issue pipelines run
//                               concurrently via Promise.allSettled().
//   Phase 3 (Merge):            A single agent merges all completed branches
//                               into the current branch.
//
// The outer loop repeats up to MAX_ITERATIONS times so that newly unblocked
// issues are picked up after each round of merges.
//
// Usage:
//   npx tsx .sandcastle/main.mts
// Or add to package.json:
//   "scripts": { "sandcastle": "npx tsx .sandcastle/main.mts" }

import * as sandcastle from "@ai-hero/sandcastle";
import { existsSync, readFileSync } from "node:fs";
import { access } from "node:fs/promises";
import { join } from "node:path";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";

/** Load .sandcastle/.env into process.env (Sandcastle only injects keys listed in that file). */
const loadSandcastleDotenv = () => {
  const envPath = join(process.cwd(), ".sandcastle", ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
};

const proxyEnv = (): Record<string, string> => {
  const keys = [
    "HTTPS_PROXY",
    "HTTP_PROXY",
    "ALL_PROXY",
    "NO_PROXY",
    "https_proxy",
    "http_proxy",
    "all_proxy",
    "no_proxy",
  ];
  const out: Record<string, string> = {};
  for (const key of keys) {
    const value = process.env[key];
    if (value) out[key] = value;
  }
  return out;
};

loadSandcastleDotenv();

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

// Maximum number of plan→execute→merge cycles before stopping.
const MAX_ITERATIONS = Number(process.env.SANDCASTLE_MAX_ITERATIONS ?? 10);

/** Comma-separated issue numbers, e.g. SANDCASTLE_ISSUES=14 — skips planner. */
const FORCED_ISSUE_IDS = (process.env.SANDCASTLE_ISSUES ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const SNAPSHOT_PATH = join(process.cwd(), ".sandcastle", "issues-snapshot.json");

const BRANCH_SLUG_BY_ISSUE: Record<string, string> = {
  "13": "home-language-photo-upload-privacy-gate",
  "14": "recognize-menu-ocr-llm",
  "15": "cost-threshold-failure-recovery",
  "16": "post-recognize-data-governance",
};

function slugifyForBranch(issueId: string, title: string): string {
  if (BRANCH_SLUG_BY_ISSUE[issueId]) {
    return BRANCH_SLUG_BY_ISSUE[issueId]!;
  }
  const slug = title
    .replace(/^\[Slice\s*\d+\]\s*/i, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 48);
  return slug || "task";
}

function loadIssuesFromSnapshot(ids: string[]) {
  const snapshot = JSON.parse(
    readFileSync(SNAPSHOT_PATH, "utf8"),
  ) as Array<{ number: number; title: string }>;
  return ids.map((id) => {
    const row = snapshot.find((item) => String(item.number) === id);
    if (!row) {
      throw new Error(
        `Issue #${id} not found in ${SNAPSHOT_PATH}. Run npm run sandcastle:issues.`,
      );
    }
    return {
      id: String(row.number),
      title: row.title,
      branch: `sandcastle/issue-${row.number}-${slugifyForBranch(String(row.number), row.title)}`,
    };
  });
}

const BOOTSTRAP_SCRIPT_PATH = ".sandcastle/bootstrap.sh";
const BOOTSTRAP_PROMPT_PATH = "./.sandcastle/bootstrap-prompt.md";

// Hooks run inside the sandbox before the agent starts each iteration.
// bootstrap.sh defines repository-specific setup.
const AGENT_UID = 1000;
const AGENT_GID = 1000;

const hooks = {
  // Only the worktree checkout (cwd), never the main repo at hostRepoDir.
  host: {
    onWorktreeReady: [
      {
        command: `chown -R ${AGENT_UID}:${AGENT_GID} .`,
      },
    ],
  },
  sandbox: { onSandboxReady: [{ command: "bash .sandcastle/bootstrap.sh" }] },
};

const sandboxProvider = docker({
  // Image was built with AGENT_UID=1000. Host may be root; container runs as 1000.
  // Worktree git metadata is remapped by Sandcastle (ADR-0006) so paths under /root
  // are not required inside the container.
  containerUid: 1000,
  containerGid: 1000,
  // Use host network so Cursor API is reachable under WSL + VPN/fake-ip (198.18.x).
  network: "host",
  mounts: [
    { hostPath: ".sandcastle/auth/gh", sandboxPath: "/home/agent/.config/gh" },
  ],
  env: proxyEnv(),
});

const ensureBootstrapReady = async () => {
  try {
    await access(BOOTSTRAP_SCRIPT_PATH);
    return;
  } catch {
    // Missing bootstrap script: generate it once from repository context.
  }

  await sandcastle.run({
    name: "bootstrap-generator",
    sandbox: sandboxProvider,
    branchStrategy: { type: "merge-to-head" },
    agent: sandcastle.cursor("auto"),
    promptFile: BOOTSTRAP_PROMPT_PATH,
    maxIterations: 1,
  });

  // Validate generated script before entering the formal task loop.
  const sandbox = await sandcastle.createSandbox({
    branch: `sandcastle/bootstrap-validation/${Date.now()}`,
    sandbox: sandboxProvider,
    hooks,
  });
  await sandbox.close();
};

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

await ensureBootstrapReady();

for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
  console.log(`\n=== Iteration ${iteration}/${MAX_ITERATIONS} ===\n`);

  // -------------------------------------------------------------------------
  // Phase 1: Plan (skipped when SANDCASTLE_ISSUES is set)
  // -------------------------------------------------------------------------
  let issues: { id: string; title: string; branch: string }[];

  if (FORCED_ISSUE_IDS.length > 0) {
    issues = loadIssuesFromSnapshot(FORCED_ISSUE_IDS);
    console.log(
      `Using SANDCASTLE_ISSUES (planner skipped). ${issues.length} issue(s):`,
    );
  } else {
    const plan = await sandcastle.run({
      hooks,
      sandbox: sandboxProvider,
      name: "planner",
      maxIterations: 1,
      idleTimeoutSeconds: 1200,
      agent: sandcastle.cursor("auto"),
      promptFile: "./.sandcastle/plan-prompt.md",
    });

    const planMatch = plan.stdout.match(/<plan>([\s\S]*?)<\/plan>/);
    if (!planMatch) {
      throw new Error(
        "Planning agent did not produce a <plan> tag.\n\n" + plan.stdout,
      );
    }

    ({ issues } = JSON.parse(planMatch[1]!) as {
      issues: { id: string; title: string; branch: string }[];
    });
  }

  if (issues.length === 0) {
    // No unblocked work — either everything is done or everything is blocked.
    console.log("No unblocked issues to work on. Exiting.");
    break;
  }

  console.log(
    `Planning complete. ${issues.length} issue(s) to work in parallel:`,
  );
  for (const issue of issues) {
    console.log(`  ${issue.id}: ${issue.title} → ${issue.branch}`);
  }

  // -------------------------------------------------------------------------
  // Phase 2: Execute + Review
  //
  // For each issue, create a sandbox via createSandbox() so the implementer
  // and reviewer share the same sandbox instance per branch. The implementer
  // runs first; if it produces commits, the reviewer runs in the same sandbox.
  //
  // Promise.allSettled means one failing pipeline doesn't cancel the others.
  // -------------------------------------------------------------------------

  const settled = await Promise.allSettled(
    issues.map(async (issue) => {
      const sandbox = await sandcastle.createSandbox({
        branch: issue.branch,
        sandbox: sandboxProvider,
        hooks,
      });

      try {
        // Run the implementer
        const implement = await sandbox.run({
          name: "implementer",
          maxIterations: 100,
          idleTimeoutSeconds: 1800,
          agent: sandcastle.cursor("auto"),
          promptFile: "./.sandcastle/implement-prompt.md",
          promptArgs: {
            TASK_ID: issue.id,
            ISSUE_TITLE: issue.title,
            BRANCH: issue.branch,
          },
        });

        // Only review if the implementer produced commits
        if (implement.commits.length > 0) {
          const review = await sandbox.run({
            name: "reviewer",
            maxIterations: 1,
            agent: sandcastle.cursor("auto"),
            promptFile: "./.sandcastle/review-prompt.md",
            promptArgs: {
              BRANCH: issue.branch,
            },
          });

          // Merge commits from both runs so the merge phase sees all of them.
          // Each sandbox.run() only returns commits from its own run.
          return {
            ...review,
            commits: [...implement.commits, ...review.commits],
          };
        }

        return implement;
      } finally {
        await sandbox.close();
      }
    }),
  );

  // Log any agents that threw (network error, sandbox crash, etc.).
  for (const [i, outcome] of settled.entries()) {
    if (outcome.status === "rejected") {
      console.error(
        `  ✗ ${issues[i]!.id} (${issues[i]!.branch}) failed: ${outcome.reason}`,
      );
    }
  }

  // Only pass branches that actually produced commits to the merge phase.
  // An agent that ran successfully but made no commits has nothing to merge.
  const completedIssues = settled
    .map((outcome, i) => ({ outcome, issue: issues[i]! }))
    .filter(
      (entry) =>
        entry.outcome.status === "fulfilled" &&
        entry.outcome.value.commits.length > 0,
    )
    .map((entry) => entry.issue);

  const completedBranches = completedIssues.map((i) => i.branch);

  console.log(
    `\nExecution complete. ${completedBranches.length} branch(es) with commits:`,
  );
  for (const branch of completedBranches) {
    console.log(`  ${branch}`);
  }

  if (completedBranches.length === 0) {
    // All agents ran but none made commits — nothing to merge this cycle.
    console.log("No commits produced. Nothing to merge.");
    continue;
  }

  // -------------------------------------------------------------------------
  // Phase 3: Merge
  //
  // One agent merges all completed branches into the current branch,
  // resolving any conflicts and running tests to confirm everything works.
  //
  // The {{BRANCHES}} and {{ISSUES}} prompt arguments are lists that the agent
  // uses to know which branches to merge and which issues to close.
  // -------------------------------------------------------------------------
  await sandcastle.run({
    hooks,
    sandbox: sandboxProvider,
    name: "merger",
    maxIterations: 1,
    agent: sandcastle.cursor("auto"),
    promptFile: "./.sandcastle/merge-prompt.md",
    promptArgs: {
      // A markdown list of branch names, one per line.
      BRANCHES: completedBranches.map((b) => `- ${b}`).join("\n"),
      // A markdown list of issue IDs and titles, one per line.
      ISSUES: completedIssues
        .map((i) => `- ${i.id}: ${i.title}`)
        .join("\n"),
    },
  });

  console.log("\nBranches merged.");
}

console.log("\nAll done.");

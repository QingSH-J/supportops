import Link from "next/link";

const workflow = [
  {
    title: "Knowledge ingestion",
    body: "Upload PDFs, Markdown, text, or web content. SupportOps prepares the chunks that later become cited answers.",
  },
  {
    title: "Grounded retrieval",
    body: "Questions are embedded, searched through pgvector, and returned with source scores and document context.",
  },
  {
    title: "Agent decisions",
    body: "When confidence is high, the agent drafts a response. When context is thin, it creates a ticket for review.",
  },
  {
    title: "Traceable operations",
    body: "Every model call, retrieval, tool action, latency value, and cost point is shaped for observability.",
  },
];

const modules = [
  "Auth",
  "Documents",
  "RAG",
  "Agent",
  "Tickets",
  "Human review",
  "Observability",
  "Evals",
];

const releaseNotes = [
  {
    title: "Authentication API ready",
    date: "Current backend",
    copy: "Register, login, JWT issuance, and /auth/me are wired in FastAPI.",
  },
  {
    title: "Frontend workspace created",
    date: "Next.js app",
    copy: "TypeScript, Tailwind CSS, and App Router are ready under apps/web.",
  },
  {
    title: "Next build targets",
    date: "Roadmap",
    copy: "Document upload, retrieval chat, ticket review, traces, and regression evals.",
  },
];

export default function Home() {
  return (
    <main>
      <header className="border-b border-[var(--line)] bg-[var(--background)]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-lg font-semibold">
            SupportOps Agent
          </Link>
          <div className="hidden items-center gap-7 text-sm text-[var(--ink-soft)] md:flex">
            <a href="#workflow">Workflow</a>
            <a href="#modules">Modules</a>
            <a href="#status">Status</a>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link
              href="/login"
              className="hidden text-[var(--ink-soft)] transition hover:text-[var(--foreground)] sm:inline"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-sm bg-[var(--foreground)] px-4 py-2 text-[var(--background)] transition hover:bg-[var(--accent)]"
            >
              Start
            </Link>
          </div>
        </nav>
      </header>

      <section className="border-b border-[var(--line)]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:py-16">
          <div className="flex flex-col justify-between gap-8">
            <div>
              <p className="mb-6 text-sm font-medium uppercase text-[var(--accent)]">
                Production-style AI support
              </p>
              <h1 className="text-balance max-w-4xl text-5xl font-medium leading-[1.04] text-[var(--foreground)] sm:text-6xl lg:text-7xl">
                SupportOps Agent for answers, tickets, and trustworthy traces
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
                Build customer support workflows that retrieve from company
                knowledge, cite sources, draft replies, escalate low-confidence
                cases, and expose the operational data engineers need.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="rounded-sm bg-[var(--foreground)] px-5 py-3 text-center text-sm font-medium text-[var(--background)] transition hover:bg-[var(--accent)]"
              >
                Create account
              </Link>
              <Link
                href="/login"
                className="rounded-sm border border-[var(--line)] px-5 py-3 text-center text-sm font-medium transition hover:border-[var(--foreground)]"
              >
                Log in to workspace
              </Link>
            </div>
          </div>

          <div className="border border-[var(--foreground)] bg-[var(--panel)]">
            <div className="border-b border-[var(--foreground)] px-5 py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Live support thread</p>
                <p className="text-sm text-[var(--ink-soft)]">Confidence 84%</p>
              </div>
            </div>
            <div className="space-y-5 p-5">
              <div className="rounded-sm border border-[var(--line)] bg-[var(--background)] p-4">
                <p className="text-sm text-[var(--ink-soft)]">Customer asks</p>
                <p className="mt-2 text-lg">
                  Can I upload our onboarding guide and get a cited answer?
                </p>
              </div>
              <div className="rounded-sm bg-[var(--foreground)] p-5 text-[var(--background)]">
                <p className="text-sm text-[var(--muted-strong)]">
                  Agent draft
                </p>
                <p className="mt-3 leading-7">
                  Yes. Upload the guide, let SupportOps chunk and embed it, then
                  ask a question. The draft response includes source citations
                  and can be routed to human review before sending.
                </p>
                <div className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
                  <span className="border border-[var(--muted-strong)] px-3 py-2">
                    Citation: guide.md / chunk 12
                  </span>
                  <span className="border border-[var(--muted-strong)] px-3 py-2">
                    Tool: no ticket needed
                  </span>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric label="Latency" value="1.2s" />
                <Metric label="Tokens" value="1,842" />
                <Metric label="Cost" value="$0.004" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="border-b border-[var(--line)]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <h2 className="max-w-xl text-4xl font-medium leading-tight">
              From document upload to reviewed answer, every step has a place.
            </h2>
            <div className="grid gap-px overflow-hidden border border-[var(--line)] bg-[var(--line)] md:grid-cols-2">
              {workflow.map((item) => (
                <article
                  key={item.title}
                  className="min-h-56 bg-[var(--background)] p-6"
                >
                  <h3 className="text-xl font-medium">{item.title}</h3>
                  <p className="mt-5 leading-7 text-[var(--ink-soft)]">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="modules" className="border-b border-[var(--line)]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div>
              <p className="text-sm font-medium uppercase text-[var(--accent)]">
                Core modules
              </p>
              <h2 className="mt-4 max-w-2xl text-4xl font-medium leading-tight">
                The frontend is shaped around the backend domains in the guide.
              </h2>
            </div>
            <div className="grid w-full max-w-2xl grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-4">
              {modules.map((module) => (
                <div
                  key={module}
                  className="bg-[var(--panel)] px-4 py-6 text-center text-sm font-medium"
                >
                  {module}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="status">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
            <h2 className="text-4xl font-medium leading-tight">
              Current project status
            </h2>
            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {releaseNotes.map((note) => (
                <article
                  key={note.title}
                  className="grid gap-4 py-6 md:grid-cols-[1fr_0.35fr_1.4fr]"
                >
                  <h3 className="text-xl font-medium">{note.title}</h3>
                  <p className="text-sm text-[var(--ink-soft)]">{note.date}</p>
                  <p className="leading-7 text-[var(--ink-soft)]">
                    {note.copy}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-[var(--line)] bg-[var(--background)] p-4">
      <p className="text-xs uppercase text-[var(--ink-soft)]">{label}</p>
      <p className="mt-2 text-2xl font-medium">{value}</p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  answerRagStream,
  clearToken,
  getCurrentUser,
  getDocumentChunks,
  listDocuments,
  readToken,
  searchRag,
  uploadDocument,
  type DocumentChunkRecord,
  type DocumentRecord,
  type RagAnswerResponse,
  type RetrievedChunk,
  type User,
} from "@/lib/api";

type DocumentScope = "all" | number;
type DashboardSection = "new-answer" | "documents" | "rag-search" | "review-queue" | "settings";

const sidebarItems = [
  { id: "new-answer", label: "New answer" },
  { id: "documents", label: "Documents" },
  { id: "rag-search", label: "RAG search" },
  { id: "review-queue", label: "Review queue" },
  { id: "settings", label: "Settings" },
] satisfies { id: DashboardSection; label: string }[];

const sectionTargets: Record<DashboardSection, string> = {
  "new-answer": "qa-workspace",
  documents: "documents-section",
  "rag-search": "rag-search-section",
  "review-queue": "review-queue-section",
  settings: "settings-section",
};

const sectionLabels: Record<DashboardSection, string> = {
  "new-answer": "New answer",
  documents: "Documents",
  "rag-search": "RAG search",
  "review-queue": "Review queue",
  settings: "Settings",
};

const reviewItems = [
  ["Ready", "Citations attached", "AI agent orchestration draft"],
  ["Needs review", "Low source coverage", "Refund escalation policy"],
  ["Evaluation", "Regression case", "Chunk quality check"],
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentsError, setDocumentsError] = useState("");
  const [selectedScope, setSelectedScope] = useState<DocumentScope>("all");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [documentChunks, setDocumentChunks] = useState<DocumentChunkRecord[]>([]);
  const [chunksError, setChunksError] = useState("");
  const [isLoadingChunks, setIsLoadingChunks] = useState(false);
  const [question, setQuestion] = useState("");
  const [ragAnswer, setRagAnswer] = useState<RagAnswerResponse | null>(null);
  const [ragError, setRagError] = useState("");
  const [isAnswering, setIsAnswering] = useState(false);
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("new-answer");

  const selectedDocument = useMemo(
    () =>
      typeof selectedScope === "number"
        ? documents.find((document) => document.id === selectedScope) ?? null
        : null,
    [documents, selectedScope],
  );

  const successfulDocuments = documents.filter(
    (document) => document.parse_status === "success",
  );

  const loadChunks = useCallback(async (documentId: number, token: string) => {
    setChunksError("");
    setIsLoadingChunks(true);

    try {
      const chunks = await getDocumentChunks(token, documentId);
      setDocumentChunks(chunks);
    } catch (err) {
      setChunksError(
        err instanceof Error ? err.message : "Unable to load chunks",
      );
    } finally {
      setIsLoadingChunks(false);
    }
  }, []);

  useEffect(() => {
    const token = readToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    async function bootstrapWorkspace(activeToken: string) {
      try {
        const [currentUser, currentDocuments] = await Promise.all([
          getCurrentUser(activeToken),
          listDocuments(activeToken),
        ]);
        setUser(currentUser);
        setDocuments(currentDocuments);
        setDocumentsError("");
      } catch (err) {
        clearToken();
        setError(err instanceof Error ? err.message : "Session expired");
      } finally {
        setIsLoading(false);
      }
    }

    void bootstrapWorkspace(token);
  }, [router]);

  async function refreshDocuments(token: string) {
    try {
      const currentDocuments = await listDocuments(token);
      setDocuments(currentDocuments);
      setDocumentsError("");
      return currentDocuments;
    } catch (err) {
      setDocumentsError(
        err instanceof Error ? err.message : "Unable to load documents",
      );
      return [];
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/");
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setUploadError("");
    setSelectedFile(event.target.files?.[0] ?? null);
  }

  function handleScopeChange(value: string) {
    setRagAnswer(null);
    setRagError("");
    setChunksError("");
    if (value === "all") {
      setDocumentChunks([]);
      setSelectedScope("all");
      return;
    }

    const documentId = Number(value);
    setSelectedScope(documentId);

    const token = readToken();
    if (token) {
      void loadChunks(documentId, token);
    }
  }

  function handleSectionNavigation(section: DashboardSection) {
    setActiveSection(section);

    if (section === "new-answer") {
      setQuestion("");
      setRagAnswer(null);
      setRagError("");
    }

    document.getElementById(sectionTargets[section])?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError("");

    const token = readToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    if (!selectedFile) {
      setUploadError("Choose a PDF before uploading.");
      return;
    }

    if (selectedFile.type && selectedFile.type !== "application/pdf") {
      setUploadError("Only PDF files are supported right now.");
      return;
    }

    setIsUploading(true);
    try {
      const document = await uploadDocument(token, selectedFile);
      setSelectedFile(null);
      await refreshDocuments(token);
      setSelectedScope(document.id);
      await loadChunks(document.id, token);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleAskQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRagError("");
    setRagAnswer(null);

    const token = readToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      setRagError("Ask a question before generating an answer.");
      return;
    }

    setIsAnswering(true);
    try {
      const payload = {
        question: trimmedQuestion,
        top_k: 5,
        document_id: selectedScope === "all" ? null : selectedScope,
      };

      const searchResponse = await searchRag(token, payload);
      setRagAnswer({
        question: trimmedQuestion,
        answer: "",
        citations: searchResponse.chunks,
      });

      await answerRagStream(token, payload, (answer) => {
        setRagAnswer({
          question: trimmedQuestion,
          answer,
          citations: searchResponse.chunks,
        });
      });
    } catch (err) {
      setRagError(
        err instanceof Error ? err.message : "Unable to generate answer",
      );
    } finally {
      setIsAnswering(false);
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-[var(--ink-soft)]">Loading workspace...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="max-w-md border border-[var(--line)] bg-[var(--panel)] p-6">
          <h1 className="text-2xl font-medium">Session check failed</h1>
          <p className="mt-4 text-[var(--ink-soft)]">{error}</p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-sm bg-[var(--foreground)] px-4 py-2 text-sm text-[var(--background)]"
          >
            Log in again
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[var(--background)]">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="text-lg font-semibold">
              SupportOps Agent
            </Link>
            <span className="hidden rounded-sm border border-[var(--line)] px-3 py-1 text-xs text-[var(--ink-soft)] md:inline">
              Local workspace
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-[var(--ink-soft)] sm:inline">
              {user?.email}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-sm border border-[var(--line)] px-4 py-2 transition hover:border-[var(--foreground)]"
            >
              Log out
            </button>
          </div>
        </nav>
      </header>

      <div className="mx-auto grid max-w-[1500px] gap-px border-x border-[var(--line)] bg-[var(--line)] lg:grid-cols-[220px_minmax(0,1fr)_360px]">
        <aside className="bg-[var(--background)] p-5">
          <p className="text-xs font-medium uppercase text-[var(--accent)]">
            Workspace
          </p>
          <nav className="mt-5 space-y-1">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSectionNavigation(item.id)}
                className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm transition ${
                  activeSection === item.id
                    ? "bg-[var(--foreground)] text-[var(--background)]"
                    : "text-[var(--ink-soft)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                <span>{item.label}</span>
                {activeSection === item.id ? <span>Active</span> : null}
              </button>
            ))}
          </nav>

          <div className="mt-8 space-y-3 border-t border-[var(--line)] pt-5">
            <StatusPill label="Auth" value="Connected" />
            <StatusPill label="Documents" value={`${documents.length}`} />
            <StatusPill label="Indexed" value={`${successfulDocuments.length}`} />
          </div>
        </aside>

        <section id="qa-workspace" className="scroll-mt-6 bg-[var(--background)]">
          <div className="border-b border-[var(--line)] px-5 py-6 sm:px-8">
            <p className="text-sm font-medium uppercase text-[var(--accent)]">
              Knowledge Q&A
            </p>
            <div className="mt-3 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
              <div>
                <h1 className="text-4xl font-medium leading-tight">
                  Ask across your support knowledge
                </h1>
                <p className="mt-4 max-w-3xl leading-7 text-[var(--ink-soft)]">
                  Generate cited support drafts from uploaded PDFs. Scope the
                  answer to all documents or a single source before retrieval.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-px border border-[var(--line)] bg-[var(--line)] text-sm">
                <Metric label="Docs" value={documents.length.toString()} />
                <Metric label="Chunks" value={documentChunks.length.toString()} />
                <Metric label="Top K" value="5" />
              </div>
            </div>
          </div>

          <div id="rag-search-section" className="scroll-mt-6 px-5 py-6 sm:px-8">
            <form onSubmit={handleAskQuestion}>
              <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
                <label className="block">
                  <span className="text-sm font-medium">Question</span>
                  <textarea
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    className="mt-3 min-h-44 w-full resize-none rounded-sm border border-[var(--line)] bg-[var(--panel)] p-4 leading-7 outline-none transition focus:border-[var(--foreground)]"
                    placeholder="Ask how to orchestrate AI agents, summarize an uploaded policy, or draft a support answer..."
                  />
                </label>

                <div>
                  <label className="block text-sm font-medium">
                    Document scope
                  </label>
                  <select
                    value={selectedScope}
                    onChange={(event) => handleScopeChange(event.target.value)}
                    className="mt-3 w-full rounded-sm border border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-sm outline-none"
                  >
                    <option value="all">All documents</option>
                    {documents.map((document) => (
                      <option key={document.id} value={document.id}>
                        #{document.id} {document.display_filename}
                      </option>
                    ))}
                  </select>

                  <div className="mt-4 rounded-sm border border-[var(--line)] bg-[var(--panel)] p-4 text-sm leading-6 text-[var(--ink-soft)]">
                    Endpoint: <span className="font-medium">POST /rag/answer/stream</span>
                    <br />
                    {selectedScope === "all"
                      ? "Retrieves from all embedded chunks."
                      : `Restricted to document #${selectedScope}.`}
                  </div>

                  <button
                    type="submit"
                    disabled={isAnswering}
                    className="mt-4 w-full rounded-sm bg-[var(--foreground)] px-4 py-3 text-sm font-medium text-[var(--background)] transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isAnswering ? "Streaming..." : "Generate draft"}
                  </button>
                </div>
              </div>
            </form>

            {ragError ? (
              <p className="mt-5 rounded-sm border border-[var(--accent)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--accent)]">
                {ragError}
              </p>
            ) : null}

            <section className="mt-6 border border-[var(--line)] bg-[var(--panel)] p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-sm font-medium uppercase text-[var(--accent)]">
                    Draft answer
                  </p>
                  <h2 className="mt-2 text-2xl font-medium">
                    {ragAnswer ? "Generated response" : "Ready when you are"}
                  </h2>
                </div>
                {ragAnswer?.answer ? (
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard.writeText(ragAnswer.answer)}
                    className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm transition hover:border-[var(--foreground)]"
                  >
                    Copy answer
                  </button>
                ) : null}
              </div>

              {isAnswering && !ragAnswer?.answer ? (
                <div className="mt-6 space-y-3">
                  <div className="h-3 w-2/3 animate-pulse rounded-sm bg-[var(--muted-strong)]" />
                  <div className="h-3 w-full animate-pulse rounded-sm bg-[var(--muted)]" />
                  <div className="h-3 w-5/6 animate-pulse rounded-sm bg-[var(--muted)]" />
                </div>
              ) : null}

              {!ragAnswer && !isAnswering ? (
                <p className="mt-5 leading-7 text-[var(--ink-soft)]">
                  The answer will render here with cleaner Markdown structure:
                  bullets, paragraphs, bold labels, and chunk citations.
                </p>
              ) : null}

              {ragAnswer?.answer ? (
                <MarkdownAnswer content={ragAnswer.answer} />
              ) : null}
            </section>
          </div>
        </section>

        <aside className="bg-[var(--background)] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase text-[var(--accent)]">
                Evidence
              </p>
              <h2 className="mt-2 text-2xl font-medium">Citations</h2>
            </div>
            {ragAnswer ? (
              <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                {ragAnswer.citations.length} chunks
              </span>
            ) : null}
          </div>

          {!ragAnswer ? (
            <p className="mt-5 leading-7 text-[var(--ink-soft)]">
              Retrieved chunks appear here with source, page, score, and a text
              preview so you can audit the answer quickly.
            </p>
          ) : null}

          {ragAnswer?.citations.length ? (
            <div className="mt-5 space-y-3">
              {ragAnswer.citations.map((chunk) => (
                <CitationItem key={chunk.chunk_id} chunk={chunk} />
              ))}
            </div>
          ) : null}

          {ragAnswer && !ragAnswer.citations.length ? (
            <p className="mt-5 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--ink-soft)]">
              No citations were returned for this answer.
            </p>
          ) : null}
        </aside>
      </div>

      <section id="documents-section" className="mx-auto grid max-w-[1500px] scroll-mt-6 gap-px border-x border-t border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="bg-[var(--background)] p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-medium uppercase text-[var(--accent)]">
                Knowledge base
              </p>
              <h2 className="mt-2 text-3xl font-medium">Documents</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                const token = readToken();
                if (token) {
                  void refreshDocuments(token);
                }
              }}
              className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm transition hover:border-[var(--foreground)]"
            >
              Refresh
            </button>
          </div>

          <form onSubmit={handleUpload} className="mt-6 space-y-4">
            <label className="block rounded-sm border border-dashed border-[var(--line)] bg-[var(--panel)] p-6 text-center text-sm text-[var(--ink-soft)] transition hover:border-[var(--foreground)]">
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
              <span className="block font-medium text-[var(--foreground)]">
                {selectedFile ? selectedFile.name : "Choose a PDF"}
              </span>
              <span className="mt-2 block">
                Upload a source document, then parse, chunk, and embed it for
                RAG.
              </span>
            </label>

            {selectedFile ? (
              <div className="grid gap-2 rounded-sm border border-[var(--line)] bg-[var(--panel)] p-4 text-sm">
                <MetaRow label="Size" value={formatBytes(selectedFile.size)} />
                <MetaRow label="Type" value={selectedFile.type || "unknown"} />
              </div>
            ) : null}

            {uploadError ? (
              <p className="rounded-sm border border-[var(--accent)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--accent)]">
                {uploadError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isUploading}
              className="w-full rounded-sm bg-[var(--foreground)] px-4 py-3 text-sm font-medium text-[var(--background)] transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? "Uploading..." : "Upload document"}
            </button>
          </form>

          {documentsError ? (
            <p className="mt-5 rounded-sm border border-[var(--accent)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--accent)]">
              {documentsError}
            </p>
          ) : null}

          <div className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {documents.length ? (
              documents.map((document) => (
                <button
                  key={document.id}
                  type="button"
                  onClick={() => handleScopeChange(String(document.id))}
                  className="grid w-full gap-3 py-4 text-left transition hover:bg-[var(--muted)] sm:grid-cols-[1fr_auto]"
                >
                  <div>
                    <p className="font-medium">{document.display_filename}</p>
                    <p className="mt-1 text-sm text-[var(--ink-soft)]">
                      #{document.id} · {formatBytes(document.file_size)} ·{" "}
                      {new Date(document.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="self-start rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                    {document.parse_status}
                  </span>
                </button>
              ))
            ) : (
              <p className="py-5 text-[var(--ink-soft)]">
                No documents uploaded yet.
              </p>
            )}
          </div>
        </div>

        <div className="bg-[var(--background)] p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-medium uppercase text-[var(--accent)]">
                Chunk preview
              </p>
              <h2 className="mt-2 text-3xl font-medium">
                {selectedDocument
                  ? selectedDocument.display_filename
                  : "Select a document"}
              </h2>
            </div>
            {selectedDocument ? (
              <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                {documentChunks.length} chunks
              </span>
            ) : null}
          </div>

          {chunksError ? (
            <p className="mt-5 rounded-sm border border-[var(--accent)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--accent)]">
              {chunksError}
            </p>
          ) : null}

          {isLoadingChunks ? (
            <p className="mt-5 text-sm text-[var(--ink-soft)]">
              Loading chunks...
            </p>
          ) : null}

          {!selectedDocument && !isLoadingChunks ? (
            <p className="mt-5 leading-7 text-[var(--ink-soft)]">
              Choose a document from the list to inspect the parsed chunks that
              are available for retrieval.
            </p>
          ) : null}

          {selectedDocument && !isLoadingChunks && !documentChunks.length ? (
            <p className="mt-5 rounded-sm border border-[var(--line)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--ink-soft)]">
              No chunks returned for this document yet.
            </p>
          ) : null}

          {documentChunks.length ? (
            <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {documentChunks.slice(0, 6).map((chunk) => (
                <article key={chunk.id} className="py-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-soft)]">
                    <Tag>Chunk {chunk.chunk_index}</Tag>
                    <Tag>Page {chunk.page_number ?? "unknown"}</Tag>
                    <Tag>{chunk.token_count ?? 0} tokens</Tag>
                  </div>
                  <p className="mt-3 line-clamp-4 leading-7 text-[var(--ink-soft)]">
                    {chunk.content}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section id="review-queue-section" className="mx-auto max-w-[1500px] scroll-mt-6 border border-[var(--line)] bg-[var(--background)] p-5 sm:p-8">
        <h2 className="text-2xl font-medium">Review queue</h2>
        <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {reviewItems.map(([state, meta, title]) => (
            <article
              key={title}
              className="grid gap-3 py-5 md:grid-cols-[0.25fr_0.35fr_1fr]"
            >
              <p className="font-medium">{state}</p>
              <p className="text-sm text-[var(--ink-soft)]">{meta}</p>
              <p className="text-[var(--ink-soft)]">{title}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="settings-section" className="mx-auto max-w-[1500px] scroll-mt-6 border-x border-b border-[var(--line)] bg-[var(--background)] p-5 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[0.5fr_1.5fr]">
          <div>
            <p className="text-sm font-medium uppercase text-[var(--accent)]">
              Settings
            </p>
            <h2 className="mt-2 text-2xl font-medium">Workspace state</h2>
          </div>
          <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
            <Metric label="Active tab" value={sectionLabels[activeSection]} />
            <Metric
              label="Scope"
              value={selectedScope === "all" ? "All docs" : `Doc #${selectedScope}`}
            />
            <Metric label="Auth" value="Connected" />
          </div>
        </div>
      </section>
    </main>
  );
}

function MarkdownAnswer({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);

  return (
    <div className="mt-6 space-y-5 leading-7 text-[var(--ink-soft)]">
      {blocks.map((block, index) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        const isList = lines.every((line) => /^[-*]\s+/.test(line));

        if (isList) {
          return (
            <ul key={index} className="space-y-3 pl-5">
              {lines.map((line) => (
                <li key={line} className="list-disc pl-1">
                  <InlineMarkdown content={line.replace(/^[-*]\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index}>
            <InlineMarkdown content={block} />
          </p>
        );
      })}
    </div>
  );
}

function InlineMarkdown({ content }: { content: string }) {
  const parts = content.split(/(\*\*[^*]+\*\*|【chunk:\d+】|\[chunk:\d+\])/g);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) {
          return null;
        }

        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} className="font-medium text-[var(--foreground)]">
              {part.slice(2, -2)}
            </strong>
          );
        }

        if (/^(【chunk:\d+】|\[chunk:\d+\])$/.test(part)) {
          return (
            <span
              key={index}
              className="mx-1 rounded-sm border border-[var(--line)] px-1.5 py-0.5 text-xs text-[var(--accent)]"
            >
              {part.replace(/[【】]/g, "")}
            </span>
          );
        }

        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function CitationItem({ chunk }: { chunk: RetrievedChunk }) {
  return (
    <article className="rounded-sm border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-soft)]">
        <Tag>Chunk {chunk.chunk_index}</Tag>
        <Tag>Page {chunk.page_number ?? "unknown"}</Tag>
        <Tag>Score {(chunk.score * 100).toFixed(1)}%</Tag>
      </div>
      <p className="mt-3 text-sm font-medium">{chunk.source_title}</p>
      <p className="mt-3 line-clamp-5 text-sm leading-6 text-[var(--ink-soft)]">
        {chunk.content}
      </p>
    </article>
  );
}

function StatusPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-[var(--ink-soft)]">{label}</span>
      <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs">
        {value}
      </span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--panel)] px-4 py-3">
      <p className="text-xs uppercase text-[var(--ink-soft)]">{label}</p>
      <p className="mt-2 text-2xl font-medium">{value}</p>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[var(--ink-soft)]">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-[var(--line)] px-2 py-1">
      {children}
    </span>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }

  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

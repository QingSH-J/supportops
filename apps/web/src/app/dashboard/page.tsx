"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";

import {
  clearToken,
  getDocumentChunks,
  getCurrentUser,
  readToken,
  uploadDocument,
  type DocumentChunkRecord,
  type DocumentRecord,
  type User,
} from "@/lib/api";

const pipeline = [
  {
    name: "Documents",
    status: "Next build",
    body: "Upload, parse, chunk, embed, and store source material.",
  },
  {
    name: "RAG search",
    status: "Planned",
    body: "Retrieve pgvector chunks by workspace and cite the best matches.",
  },
  {
    name: "Agent",
    status: "Planned",
    body: "Decide between answer draft, ticket creation, or human review.",
  },
  {
    name: "Observability",
    status: "Planned",
    body: "Record traces, token cost, latency, failures, and confidence.",
  },
];

const tickets = [
  ["Low confidence", "Needs human review", "Policy answer lacks context"],
  ["Draft ready", "Citations attached", "Refund policy answer"],
  ["Evaluation", "Regression case", "Citation quality check"],
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadedDocument, setUploadedDocument] =
    useState<DocumentRecord | null>(null);
  const [documentChunks, setDocumentChunks] = useState<DocumentChunkRecord[]>(
    [],
  );
  const [chunksError, setChunksError] = useState("");
  const [isLoadingChunks, setIsLoadingChunks] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const token = readToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    getCurrentUser(token)
      .then(setUser)
      .catch((err) => {
        clearToken();
        setError(err instanceof Error ? err.message : "Session expired");
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  function handleLogout() {
    clearToken();
    router.push("/");
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setUploadError("");
    setUploadedDocument(null);
    setDocumentChunks([]);
    setChunksError("");
    setSelectedFile(event.target.files?.[0] ?? null);
  }

  async function loadChunks(documentId: number, token: string) {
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
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError("");
    setUploadedDocument(null);
    setDocumentChunks([]);
    setChunksError("");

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
      setUploadedDocument(document);
      setSelectedFile(null);
      await loadChunks(document.id, token);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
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
      <header className="border-b border-[var(--line)]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-lg font-semibold">
            SupportOps Agent
          </Link>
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

      <section className="border-b border-[var(--line)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-medium uppercase text-[var(--accent)]">
              Workspace
            </p>
            <h1 className="mt-4 text-5xl font-medium leading-tight">
              Welcome, {user?.username}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
              Your auth session is connected. The remaining panels are shaped
              for the product modules in the guide and ready for the next API
              surfaces.
            </p>
          </div>
          <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
            <Metric label="Open tickets" value="3" />
            <Metric label="Draft confidence" value="84%" />
            <Metric label="Regression pass" value="92%" />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[0.75fr_1.25fr]">
        <aside className="space-y-6">
          <div className="border border-[var(--line)] bg-[var(--panel)] p-5">
            <p className="text-sm font-medium uppercase text-[var(--accent)]">
              Ask support
            </p>
            <textarea
              className="mt-5 min-h-40 w-full resize-none rounded-sm border border-[var(--line)] bg-[var(--background)] p-4"
              placeholder="Ask a question grounded in uploaded company knowledge..."
            />
            <button className="mt-4 w-full rounded-sm bg-[var(--foreground)] px-4 py-3 text-sm font-medium text-[var(--background)]">
              Generate draft
            </button>
          </div>
          <div className="border border-[var(--line)] bg-[var(--panel)] p-5">
            <p className="text-sm font-medium uppercase text-[var(--accent)]">
              Document intake
            </p>
            <form onSubmit={handleUpload} className="mt-5 space-y-4">
              <label className="block rounded-sm border border-dashed border-[var(--line)] bg-[var(--background)] p-6 text-center text-sm text-[var(--ink-soft)] transition hover:border-[var(--foreground)]">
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
                  Upload one company knowledge document for the current user.
                </span>
              </label>

              {selectedFile ? (
                <div className="grid gap-2 rounded-sm border border-[var(--line)] bg-[var(--background)] p-4 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[var(--ink-soft)]">Size</span>
                    <span>{formatBytes(selectedFile.size)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[var(--ink-soft)]">Type</span>
                    <span>{selectedFile.type || "unknown"}</span>
                  </div>
                </div>
              ) : null}

              {uploadError ? (
                <p className="rounded-sm border border-[var(--accent)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--accent)]">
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

            {uploadedDocument ? (
              <div className="mt-5 rounded-sm border border-[var(--line)] bg-[var(--background)] p-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {uploadedDocument.display_filename}
                    </p>
                    <p className="mt-1 text-[var(--ink-soft)]">
                      Document #{uploadedDocument.id}
                    </p>
                  </div>
                  <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                    {uploadedDocument.parse_status}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-[var(--ink-soft)]">
                  <p>Stored as {uploadedDocument.store_key}</p>
                  <p>SHA256 {uploadedDocument.sha256_hash.slice(0, 16)}...</p>
                </div>
                <button
                  type="button"
                  disabled={isLoadingChunks}
                  onClick={() => {
                    const token = readToken();
                    if (!token) {
                      router.replace("/login");
                      return;
                    }
                    void loadChunks(uploadedDocument.id, token);
                  }}
                  className="mt-4 w-full rounded-sm border border-[var(--line)] px-3 py-2 text-sm transition hover:border-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoadingChunks ? "Loading chunks..." : "Refresh chunks"}
                </button>
              </div>
            ) : null}
          </div>
        </aside>

        <div className="space-y-8">
          <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-2">
            {pipeline.map((item) => (
              <article key={item.name} className="bg-[var(--panel)] p-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-medium">{item.name}</h2>
                  <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                    {item.status}
                  </span>
                </div>
                <p className="mt-5 leading-7 text-[var(--ink-soft)]">
                  {item.body}
                </p>
              </article>
            ))}
          </div>

          <section className="border border-[var(--line)] bg-[var(--panel)] p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <p className="text-sm font-medium uppercase text-[var(--accent)]">
                  Chunk preview
                </p>
                <h2 className="mt-3 text-2xl font-medium">
                  {uploadedDocument
                    ? uploadedDocument.display_filename
                    : "Upload a PDF to inspect chunks"}
                </h2>
              </div>
              {uploadedDocument ? (
                <span className="rounded-sm border border-[var(--line)] px-2 py-1 text-xs text-[var(--ink-soft)]">
                  {documentChunks.length} chunks
                </span>
              ) : null}
            </div>

            {chunksError ? (
              <p className="mt-5 rounded-sm border border-[var(--accent)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--accent)]">
                {chunksError}
              </p>
            ) : null}

            {isLoadingChunks ? (
              <p className="mt-5 text-sm text-[var(--ink-soft)]">
                Loading chunks...
              </p>
            ) : null}

            {!uploadedDocument && !isLoadingChunks ? (
              <p className="mt-5 leading-7 text-[var(--ink-soft)]">
                This panel will show the parsed chunks returned by the backend,
                including page number, chunk index, token count, and content
                preview.
              </p>
            ) : null}

            {uploadedDocument && !isLoadingChunks && !documentChunks.length ? (
              <p className="mt-5 rounded-sm border border-[var(--line)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--ink-soft)]">
                No chunks returned yet. If the PDF is scanned or image-only, OCR
                may be needed before chunking.
              </p>
            ) : null}

            {documentChunks.length ? (
              <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {documentChunks.slice(0, 6).map((chunk) => (
                  <article key={chunk.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-soft)]">
                      <span className="rounded-sm border border-[var(--line)] px-2 py-1">
                        Chunk {chunk.chunk_index}
                      </span>
                      <span className="rounded-sm border border-[var(--line)] px-2 py-1">
                        Page {chunk.page_number ?? "unknown"}
                      </span>
                      <span className="rounded-sm border border-[var(--line)] px-2 py-1">
                        {chunk.token_count ?? 0} tokens
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-4 leading-7 text-[var(--ink-soft)]">
                      {chunk.content}
                    </p>
                  </article>
                ))}
              </div>
            ) : null}

            {documentChunks.length > 6 ? (
              <p className="mt-4 text-sm text-[var(--ink-soft)]">
                Showing first 6 chunks of {documentChunks.length}.
              </p>
            ) : null}
          </section>

          <section>
            <h2 className="text-2xl font-medium">Review queue</h2>
            <div className="mt-5 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {tickets.map(([state, meta, title]) => (
                <article
                  key={title}
                  className="grid gap-3 py-5 md:grid-cols-[0.35fr_0.45fr_1fr]"
                >
                  <p className="font-medium">{state}</p>
                  <p className="text-sm text-[var(--ink-soft)]">{meta}</p>
                  <p className="text-[var(--ink-soft)]">{title}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--panel)] p-5">
      <p className="text-xs uppercase text-[var(--ink-soft)]">{label}</p>
      <p className="mt-3 text-3xl font-medium">{value}</p>
    </div>
  );
}

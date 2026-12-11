"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import {
  ConfirmAction,
  EmptyState,
  ErrorState,
  StatusTag,
  TableSkeleton,
  formatDuration,
  formatRelativeTime,
} from "@/components/admin/StateViews";
import {
  fetchAdminOverview,
  registerAdminWorker,
  removeAdminWorker,
  rotateAdminWorkerToken,
  setAdminWorkerEnabled,
  type AdminOverview,
} from "@/lib/adminClient";

interface WorkerSetupCredential {
  workerId: string;
  workerToken: string;
  tokenPrefix: string;
  mode: "registered" | "rotated";
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const { token } = useAdmin();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddWorker, setShowAddWorker] = useState(false);
  const [workerIdInput, setWorkerIdInput] = useState("");
  const [memoryLimitMbInput, setMemoryLimitMbInput] = useState("256");
  const [regionInput, setRegionInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [addingWorker, setAddingWorker] = useState(false);
  const [workerFormErr, setWorkerFormErr] = useState<string | null>(null);
  const [workerActionMsg, setWorkerActionMsg] = useState<string | null>(null);
  const [workerActionErr, setWorkerActionErr] = useState<string | null>(null);
  const [busyWorkerId, setBusyWorkerId] = useState<string | null>(null);
  const [workerSetup, setWorkerSetup] = useState<WorkerSetupCredential | null>(
    null,
  );
  const [copiedKey, setCopiedKey] = useState<
    "token" | "env" | "restart" | null
  >(null);

  const load = useCallback(async () => {
    setError(null);
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetchAdminOverview(token);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat ringkasan operasional.",
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetWorkerForm() {
    setWorkerIdInput("");
    setMemoryLimitMbInput("256");
    setRegionInput("");
    setNotesInput("");
    setWorkerFormErr(null);
  }

  async function copySetupText(
    key: "token" | "env" | "restart",
    text: string,
  ) {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors when permission is unavailable
    }
  }

  async function handleAddWorker(e: FormEvent) {
    e.preventDefault();
    setWorkerFormErr(null);
    setWorkerActionMsg(null);
    setWorkerActionErr(null);

    const cleanId = workerIdInput.trim();
    if (!/^[a-zA-Z0-9._-]{2,64}$/.test(cleanId)) {
      setWorkerFormErr(
        "Nama worker harus 2–64 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).",
      );
      return;
    }

    const parsedMb = Number(memoryLimitMbInput);
    if (!Number.isInteger(parsedMb) || parsedMb < 64 || parsedMb > 65536) {
      setWorkerFormErr("Batas memori harus bilangan bulat antara 64 dan 65536 MB.");
      return;
    }

    const cleanRegion = regionInput.trim();
    const cleanNotes = notesInput.trim();

    setAddingWorker(true);
    try {
      if (!token) return;
      const res = await registerAdminWorker(token, {
        workerId: cleanId,
        memoryLimitMb: parsedMb,
        region: cleanRegion || undefined,
        notes: cleanNotes || undefined,
      });
      resetWorkerForm();
      setShowAddWorker(false);
      setWorkerSetup({
        workerId: res.workerId,
        workerToken: res.workerToken,
        tokenPrefix: res.tokenPrefix,
        mode: "registered",
      });
      setCopiedKey(null);
      setWorkerActionMsg(`Worker ${cleanId} berhasil didaftarkan.`);
      await load();
    } catch (err) {
      setWorkerFormErr(
        err instanceof Error ? err.message : "Gagal menambahkan worker VPS.",
      );
    } finally {
      setAddingWorker(false);
    }
  }

  async function handleToggleWorkerEnabled(
    workerId: string,
    nextEnabled: boolean,
  ) {
    setWorkerActionErr(null);
    setWorkerActionMsg(null);
    setBusyWorkerId(workerId);
    try {
      if (!token) return;
      await setAdminWorkerEnabled(token, workerId, nextEnabled);
      setWorkerActionMsg(
        `Worker ${workerId} ${nextEnabled ? "diaktifkan" : "dinonaktifkan"}.`,
      );
      await load();
    } catch (err) {
      setWorkerActionErr(
        err instanceof Error ? err.message : "Gagal memperbarui status worker.",
      );
    } finally {
      setBusyWorkerId(null);
    }
  }

  async function handleRotateWorkerToken(workerId: string) {
    setWorkerActionErr(null);
    setWorkerActionMsg(null);
    setBusyWorkerId(workerId);
    try {
      if (!token) return;
      const res = await rotateAdminWorkerToken(token, workerId);
      setWorkerSetup({
        workerId: res.workerId,
        workerToken: res.workerToken,
        tokenPrefix: res.tokenPrefix,
        mode: "rotated",
      });
      setCopiedKey(null);
      setWorkerActionMsg(`Token worker ${workerId} berhasil dirotasi.`);
      await load();
    } catch (err) {
      setWorkerActionErr(
        err instanceof Error ? err.message : "Gagal merotasi token worker.",
      );
    } finally {
      setBusyWorkerId(null);
    }
  }

  async function handleRemoveWorker(workerId: string) {
    setWorkerActionErr(null);
    setWorkerActionMsg(null);
    setBusyWorkerId(workerId);
    try {
      if (!token) return;
      await removeAdminWorker(token, workerId);
      setWorkerSetup((prev) => (prev?.workerId === workerId ? null : prev));
      setWorkerActionMsg(`Worker ${workerId} dihapus.`);
      await load();
    } catch (err) {
      setWorkerActionErr(
        err instanceof Error ? err.message : "Gagal menghapus worker.",
      );
    } finally {
      setBusyWorkerId(null);
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-head__title">Ringkasan Operasional</h1>
          <p className="page-head__sub">
            Kesehatan worker VPS, antrean perintah, dan status pengguna tanpa data nutrisi pribadi.
          </p>
        </div>
        <button
          type="button"
          className="app-btn app-btn--secondary"
          onClick={() => void load()}
        >
          Muat ulang
        </button>
      </header>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !data ||
        (data.counts.totalUsers === 0 &&
          data.workers.length === 0 &&
          data.recentFailures.length === 0) ? (
        <EmptyState
          title="Belum ada aktivitas operasional"
          description="Worker belum melapor dan belum ada pengguna terdaftar di Convex."
          actionLabel="Buat undangan beta"
          onAction={() => router.push("/admin/undangan")}
        />
      ) : (
        <>
          <section className="figures-strip" aria-label="Metrik operasional">
            <div className="figure-cell">
              <span className="figure-cell__label">Total pengguna</span>
              <span className="figure-cell__value num">
                {data.counts.totalUsers}
              </span>
              <span className="figure-cell__meta num">
                {data.counts.adminUsers} admin terdaftar
              </span>
            </div>
            <div className="figure-cell">
              <span className="figure-cell__label">Aktif hari ini</span>
              <span className="figure-cell__value num">
                {data.counts.activeTodayUsers}
              </span>
              <span className="figure-cell__meta num">
                Tanggal {data.todayLocalDate}
              </span>
            </div>
            <div className="figure-cell">
              <span className="figure-cell__label">Antrean tertunda</span>
              <span className="figure-cell__value num">
                {data.counts.pendingQueue}
              </span>
              <span className="figure-cell__meta num">
                {data.counts.invites.pending} undangan pending
              </span>
            </div>
            <div className="figure-cell">
              <span className="figure-cell__label">Gagal atau dead letter</span>
              <span className="figure-cell__value num">
                {data.counts.deadLetterAndFailed}
              </span>
              <span className="figure-cell__meta num">
                {data.counts.connections.error} koneksi perlu dicek
              </span>
            </div>
          </section>

          <section className="admin-well" aria-labelledby="worker-heading">
            <div className="toolbar">
              <div>
                <h2 id="worker-heading">Heartbeat worker VPS</h2>
                <p className="page-head__sub">
                  Daftarkan node VPS baru dan pantau heartbeat, memori, serta status OAuth.
                </p>
              </div>
              <div className="toolbar__group">
                <button
                  type="button"
                  className="app-btn app-btn--primary"
                  aria-expanded={showAddWorker}
                  onClick={() => {
                    setWorkerActionMsg(null);
                    setWorkerActionErr(null);
                    setWorkerFormErr(null);
                    setShowAddWorker((prev) => !prev);
                  }}
                >
                  {showAddWorker ? "Tutup form" : "Tambah VPS"}
                </button>
                <Link href="/admin/integrasi" className="app-btn app-btn--ghost">
                  Lihat integrasi
                </Link>
              </div>
            </div>

            {showAddWorker && (
              <form
                className="form-grid"
                onSubmit={handleAddWorker}
                aria-label="Tambah VPS worker"
              >
                <div className="field">
                  <label htmlFor="worker-id">Nama worker</label>
                  <input
                    id="worker-id"
                    type="text"
                    className="app-input"
                    placeholder="vps-singapore-01"
                    value={workerIdInput}
                    onChange={(e) => setWorkerIdInput(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="worker-memory-mb">Batas memori (MB)</label>
                  <input
                    id="worker-memory-mb"
                    type="number"
                    min={64}
                    max={65536}
                    className="app-input"
                    value={memoryLimitMbInput}
                    onChange={(e) => setMemoryLimitMbInput(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="worker-region">Region (opsional)</label>
                  <input
                    id="worker-region"
                    type="text"
                    className="app-input"
                    placeholder="ap-southeast-1"
                    value={regionInput}
                    onChange={(e) => setRegionInput(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="worker-notes">Catatan (opsional)</label>
                  <input
                    id="worker-notes"
                    type="text"
                    className="app-input"
                    placeholder="Worker utama SG"
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                  />
                </div>

                <div className="toolbar__group">
                  <button
                    type="submit"
                    className="app-btn app-btn--primary"
                    disabled={addingWorker}
                    aria-busy={addingWorker}
                  >
                    {addingWorker ? "Menyimpan…" : "Simpan VPS"}
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn--ghost"
                    disabled={addingWorker}
                    onClick={() => {
                      resetWorkerForm();
                      setShowAddWorker(false);
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {(workerFormErr || workerActionErr || workerActionMsg) && (
              <p
                className={`help-line ${
                  workerFormErr || workerActionErr
                    ? "help-line--error"
                    : "help-line--success"
                }`}
                role="status"
              >
                {workerFormErr ?? workerActionErr ?? workerActionMsg}
              </p>
            )}

            {workerSetup && (() => {
              const convexSiteUrl =
                process.env.NEXT_PUBLIC_CONVEX_URL?.replace(
                  ".convex.cloud",
                  ".convex.site",
                ) || "https://<deployment>.convex.site";
              const envSnippet = [
                `CONVEX_SITE_URL=${convexSiteUrl}`,
                `BLANCHEALTH_WORKER_ID=${workerSetup.workerId}`,
                `BLANCHEALTH_WORKER_TOKEN=${workerSetup.workerToken}`,
              ].join("\n");
              const restartCmd = "sudo systemctl restart blanchealth-worker";

              return (
                <div
                  className="admin-well"
                  style={{ background: "var(--color-paper)" }}
                  role="region"
                  aria-label="Setup Integrasi VPS"
                >
                  <div className="toolbar">
                    <div>
                      <h3>Setup Integrasi VPS</h3>
                      <p className="help-line">
                        {workerSetup.mode === "registered"
                          ? "Worker baru terdaftar."
                          : "Token worker berhasil dirotasi."}{" "}
                        <strong>BLANCHEALTH_WORKER_TOKEN</strong> hanya
                        ditampilkan sekali — simpan sekarang sebelum menutup
                        panel ini.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="app-btn app-btn--ghost"
                      onClick={() => setWorkerSetup(null)}
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="toolbar">
                    <div>
                      <div className="help-line">BLANCHEALTH_WORKER_ID</div>
                      <code className="mono-cell">{workerSetup.workerId}</code>
                    </div>
                    <div>
                      <div className="help-line">BLANCHEALTH_WORKER_TOKEN</div>
                      <code className="mono-cell">
                        {workerSetup.workerToken}
                      </code>
                    </div>
                    <button
                      type="button"
                      className="app-btn app-btn--secondary"
                      onClick={() =>
                        void copySetupText("token", workerSetup.workerToken)
                      }
                    >
                      {copiedKey === "token" ? "Tersalin" : "Salin Token"}
                    </button>
                  </div>

                  <div>
                    <div className="toolbar">
                      <span className="help-line">
                        Tambahkan ke <code>/etc/blanchealth/blanchealth.env</code>:
                      </span>
                      <button
                        type="button"
                        className="app-btn app-btn--secondary"
                        onClick={() => void copySetupText("env", envSnippet)}
                      >
                        {copiedKey === "env" ? "Tersalin" : "Salin .env"}
                      </button>
                    </div>
                    <pre
                      className="mono-cell"
                      style={{
                        margin: "var(--space-xs) 0 0",
                        padding: "var(--space-sm)",
                        background: "var(--color-paper-2)",
                        border: "var(--rule-hair) solid var(--color-rule)",
                        borderRadius: "var(--radius-well)",
                        overflowX: "auto",
                      }}
                    >
                      {envSnippet}
                    </pre>
                  </div>

                  <div className="toolbar">
                    <div>
                      <div className="help-line">
                        Lalu restart service worker di VPS:
                      </div>
                      <code className="mono-cell">{restartCmd}</code>
                    </div>
                    <button
                      type="button"
                      className="app-btn app-btn--secondary"
                      onClick={() =>
                        void copySetupText("restart", restartCmd)
                      }
                    >
                      {copiedKey === "restart" ? "Tersalin" : "Salin perintah"}
                    </button>
                  </div>
                </div>
              );
            })()}

            {data.workers.length === 0 ? (
              <EmptyState
                headingLevel="h3"
                title="Worker belum mengirim heartbeat"
                description="Tambahkan worker VPS baru atau pastikan proses Rust blanchealth berjalan dan memiliki BLANCHEALTH_WORKER_TOKEN."
                actionLabel="Tambah VPS"
                onAction={() => setShowAddWorker(true)}
              />
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th>Status</th>
                      <th>Token</th>
                      <th>Versi</th>
                      <th>Uptime</th>
                      <th>Antrean</th>
                      <th>Memori vs batas</th>
                      <th>OAuth Google</th>
                      <th>Terakhir terlihat</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.workers.map((w) => {
                      const mb = Math.round(w.memoryBytes / (1024 * 1024));
                      const limitMb = Math.max(
                        1,
                        Math.round(w.memoryLimitBytes / (1024 * 1024)),
                      );
                      const pct =
                        w.memoryLimitBytes > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (w.memoryBytes / w.memoryLimitBytes) * 100,
                              ),
                            )
                          : 0;
                      const metaSub = [w.region, w.notes]
                        .filter(Boolean)
                        .join(" · ");
                      const isBusy = busyWorkerId === w.workerId;
                      return (
                        <tr key={w.workerId}>
                          <td data-label="Worker">
                            <span className="mono-cell">{w.workerId}</span>
                            {metaSub && (
                              <span className="cell-sub">{metaSub}</span>
                            )}
                          </td>
                          <td data-label="Status">
                            {!w.enabled ? (
                              <span className="status-tag status-tag--error">
                                Nonaktif
                              </span>
                            ) : !w.hasHeartbeat ? (
                              <span className="status-tag status-tag--warn">
                                Menunggu heartbeat
                              </span>
                            ) : (
                              <span className="status-tag status-tag--ok">
                                Aktif
                              </span>
                            )}
                          </td>
                          <td data-label="Token">
                            {w.hasToken ? (
                              <span className="status-tag status-tag--ok">
                                Token khusus ({w.tokenPrefix ?? "bhw_"}…)
                              </span>
                            ) : (
                              <span className="status-tag">Token global</span>
                            )}
                          </td>
                          <td data-label="Versi" className="mono-cell">
                            {w.hasHeartbeat ? w.version : "—"}
                          </td>
                          <td data-label="Uptime" className="num">
                            {w.hasHeartbeat ? formatDuration(w.uptimeSec) : "—"}
                          </td>
                          <td data-label="Antrean" className="num">
                            {w.hasHeartbeat ? w.queueDepth : "—"}
                          </td>
                          <td data-label="Memori vs batas">
                            <span className="mem-meter num">
                              <span className="mem-meter__track" aria-hidden="true">
                                <span
                                  className="mem-meter__fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </span>
                              <span>
                                {w.hasHeartbeat ? `${mb} / ${limitMb} MB` : `0 / ${limitMb} MB`}
                              </span>
                            </span>
                          </td>
                          <td data-label="OAuth Google">
                            {w.hasHeartbeat ? (
                              <StatusTag
                                status={
                                  w.hasGoogleHealthClientId
                                    ? "Tersedia"
                                    : "Belum diisi"
                                }
                              />
                            ) : (
                              <span className="cell-sub">Belum ada data</span>
                            )}
                          </td>
                          <td data-label="Terakhir terlihat" className="num">
                            {w.hasHeartbeat
                              ? formatRelativeTime(w.lastSeenAt)
                              : "Belum ada heartbeat"}
                          </td>
                          <td data-label="Aksi">
                            <span className="toolbar__group">
                              <button
                                type="button"
                                className="app-btn app-btn--ghost"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleToggleWorkerEnabled(
                                    w.workerId,
                                    !w.enabled,
                                  )
                                }
                              >
                                {w.enabled ? "Nonaktifkan" : "Aktifkan"}
                              </button>
                              <ConfirmAction
                                label="Rotasi Token"
                                confirmLabel="Yakin rotasi"
                                onConfirm={() =>
                                  handleRotateWorkerToken(w.workerId)
                                }
                              />
                              <ConfirmAction
                                label="Hapus"
                                confirmLabel="Yakin hapus"
                                variant="danger"
                                onConfirm={() =>
                                  handleRemoveWorker(w.workerId)
                                }
                              />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-well" aria-labelledby="failures-heading">
            <div className="toolbar">
              <div>
                <h2 id="failures-heading">Kegagalan dan dead letter terbaru</h2>
                <p className="page-head__sub">
                  Item yang gagal dapat dijalankan ulang dari ledger antrean.
                </p>
              </div>
              <Link href="/admin/antrean" className="app-btn app-btn--secondary">
                Buka Antrean
              </Link>
            </div>

            {data.recentFailures.length === 0 ? (
              <EmptyState
                headingLevel="h3"
                title="Tidak ada kegagalan antrean"
                description="Semua perintah dan event provider selesai tanpa status failed atau dead letter."
              />
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Sumber</th>
                      <th>Jenis</th>
                      <th>Subjek</th>
                      <th>Status</th>
                      <th>Percobaan</th>
                      <th>Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentFailures.map((f) => (
                      <tr key={`${f.source}-${f.id}`}>
                        <td data-label="Sumber" className="mono-cell">{f.source}</td>
                        <td data-label="Jenis" className="mono-cell">{f.kind}</td>
                        <td data-label="Subjek">{f.subject}</td>
                        <td data-label="Status">
                          <StatusTag status={f.status} />
                        </td>
                        <td data-label="Percobaan" className="num">{f.attempts}</td>
                        <td data-label="Waktu" className="num">{formatRelativeTime(f.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

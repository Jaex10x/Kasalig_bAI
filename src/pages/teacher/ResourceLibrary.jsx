import { useId, useRef, useState } from 'react';
import useAuth from '../../context/useAuth';
import { BUILT_IN_MATERIALS, TOPICS, competenciesOf, competencyById, topicById } from '../../data/curriculum';
import { formatDate } from '../../hooks/dashboardHooks';
import useOpenResource, { formatBytes, isUploaded } from '../../hooks/useOpenResource';
import { MAX_RESOURCE_BYTES } from '../../services/learningApi';
import { useClassData } from '../../store/learningStore';
import {
  BookIcon,
  DocIcon,
  LinkIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from '../../components/dashboard/DashIcons';
import { SectionTabs } from '../../components/dashboard/DashWidgets';
import { TEACHER_TABS } from '../../components/dashboard/teacherTabs';

const LINK_TYPES = ['Video', 'PDF', 'Worksheet', 'Link'];
const ICONS = { Video: PlayIcon, PDF: BookIcon, Worksheet: PencilIcon, Link: LinkIcon };
const EMPTY = { title: '', url: '', type: 'Video', topicId: TOPICS[0].id, competencyId: '', note: '' };

const isWebLink = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

const isPdfFile = (file) => file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));

/** "Factoring_Trinomials-v2.pdf" -> "Factoring Trinomials v2". */
const titleFromFile = (name) =>
  name
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);

/**
 * Teachers upload PDFs or link materials to a topic. Students with a gap in that topic see them in
 * their learning path and recommendations, and Kasalig AI reads uploaded PDFs: it recommends the
 * one that fits each student's mistakes (with the pages to read) and builds study guides from it.
 */
export default function ResourceLibrary() {
  const { isPreview } = useAuth();
  const { resources, addResource, deleteResource, uploadResource } = useClassData();
  const { open, opening } = useOpenResource();
  const [mode, setMode] = useState(isPreview ? 'link' : 'upload'); // 'upload' | 'link'
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { tone: 'ok' | 'warn' | 'error', text }
  const [filter, setFilter] = useState('all');
  const [confirming, setConfirming] = useState(null); // id of the resource about to be deleted
  const fileInput = useRef(null);
  const ids = useId();

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const pickFile = (picked) => {
    setResult(null);
    if (!picked) return;
    if (!isPdfFile(picked)) {
      setErrors((e) => ({ ...e, file: 'Only PDF files can be uploaded. Save the document as a PDF first.' }));
      return;
    }
    if (picked.size > MAX_RESOURCE_BYTES) {
      setErrors((e) => ({ ...e, file: `That PDF is ${formatBytes(picked.size)}. The limit is 20 MB.` }));
      return;
    }
    setErrors((e) => ({ ...e, file: undefined }));
    setFile(picked);
    if (!form.title.trim()) set({ title: titleFromFile(picked.name) });
  };

  const clearFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = '';
  };

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setResult(null);
  };

  const submitLink = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Give the resource a title.';
    if (!isWebLink(form.url.trim())) next.url = 'Paste a full web link starting with https://';
    setErrors(next);
    if (Object.keys(next).length) return;
    addResource({ ...form, title: form.title.trim(), url: form.url.trim(), note: form.note.trim() });
    setResult({ tone: 'ok', text: `“${form.title.trim()}” was added to ${topicById(form.topicId)?.name}.` });
    setForm({ ...EMPTY, topicId: form.topicId, type: form.type });
  };

  const submitUpload = async () => {
    const next = {};
    if (!file) next.file = 'Choose a PDF to upload.';
    if (!form.title.trim()) next.title = 'Give the resource a title.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setResult(null);
    try {
      const saved = await uploadResource(file, {
        title: form.title.trim(),
        topicId: form.topicId,
        competencyId: form.competencyId,
        note: form.note.trim(),
      });
      const topic = topicById(saved.topicId)?.name ?? 'this topic';
      const pages = saved.file?.pages ?? 0;
      setResult(
        saved.file?.readable
          ? {
              tone: 'ok',
              text: `“${saved.title}” is in the library. Kasalig AI read its ${pages} page${pages === 1 ? '' : 's'} and will recommend it to students with a gap in ${topic}, pointing them to the pages that match their mistakes.`,
            }
          : {
              tone: 'warn',
              text: `“${saved.title}” is in the library, and students with a gap in ${topic} will see it. It has no selectable text (it looks like a scanned document), so Kasalig AI cannot read it to pick pages for them. Upload a text-based PDF for that.`,
            }
      );
      setForm({ ...EMPTY, topicId: form.topicId, type: form.type });
      clearFile();
    } catch (err) {
      setResult({ tone: 'error', text: err?.message ?? 'The upload failed. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'upload') submitUpload();
    else submitLink();
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    pickFile(e.dataTransfer.files?.[0]);
  };

  const shown = TOPICS.filter((t) => filter === 'all' || t.id === filter);
  const uploadedCount = resources.filter(isUploaded).length;

  return (
    <section className="kd-stage kd-page">
      <header className="kd-page-head">
        <div>
          <p className="kd-eyebrow">Resource library</p>
          <h1>Learning materials</h1>
          <p>
            Upload PDFs or link videos and worksheets to a topic. Kasalig recommends them to every student with a gap in that
            topic, and Kasalig AI reads your PDFs to point each student to the pages that match their mistakes.
          </p>
        </div>
      </header>
      <SectionTabs tabs={TEACHER_TABS.assessments} label="Assessments" />

      <article className="kd-card">
        <header className="kd-card-head">
          <div>
            <h2>Add a resource</h2>
            <p>
              {mode === 'upload'
                ? 'Upload a handout, module or worksheet as a PDF (up to 20 MB). Text-based PDFs work best: Kasalig AI reads them.'
                : 'Paste a link to a video, Google Drive file, DepEd Commons page or any other web material.'}
            </p>
          </div>
          <div className="kd-segment" role="group" aria-label="How to add the resource">
            <button type="button" aria-pressed={mode === 'upload'} onClick={() => switchMode('upload')} disabled={busy}>
              Upload a PDF
            </button>
            <button type="button" aria-pressed={mode === 'link'} onClick={() => switchMode('link')} disabled={busy}>
              Paste a link
            </button>
          </div>
        </header>

        <form className="kd-form-grid" onSubmit={submit} noValidate aria-busy={busy}>
          {mode === 'upload' && (
            <div className="kd-field kd-field-wide">
              <span id={`${ids}-file-label`}>PDF file</span>
              {isPreview ? (
                <p className="kd-upload-off">
                  Uploading needs the Kasalig bAI server, so it is off in preview mode. Use <b>Paste a link</b> instead.
                </p>
              ) : file ? (
                <div className="kd-upload-file">
                  <span className="kd-material-icon" aria-hidden="true">
                    <DocIcon size={18} />
                  </span>
                  <span>
                    <strong>{file.name}</strong>
                    <small>{formatBytes(file.size)} · PDF</small>
                  </span>
                  <button type="button" className="kd-icon-btn kd-icon-btn-sm" onClick={clearFile} disabled={busy} aria-label={`Remove ${file.name}`}>
                    <XIcon size={16} />
                  </button>
                </div>
              ) : (
                <label
                  className={`kd-upload-drop ${dragging ? 'is-drag' : ''} ${errors.file ? 'is-invalid' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                >
                  <input
                    ref={fileInput}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="kd-sr-only"
                    aria-labelledby={`${ids}-file-label`}
                    aria-describedby={errors.file ? `${ids}-file-error` : undefined}
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                  <span className="kd-upload-icon" aria-hidden="true">
                    <UploadIcon size={24} />
                  </span>
                  <strong>Drop a PDF here or click to choose one</strong>
                  <small>PDF only · up to 20 MB</small>
                </label>
              )}
              {errors.file && (
                <small id={`${ids}-file-error`} className="kd-field-error">
                  {errors.file}
                </small>
              )}
            </div>
          )}

          <label className="kd-field kd-field-wide">
            <span>Title</span>
            <input
              className="kd-input"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              aria-invalid={Boolean(errors.title)}
              placeholder="e.g. Factoring trinomials – worked examples"
              disabled={busy}
            />
            {errors.title && <small className="kd-field-error">{errors.title}</small>}
          </label>

          {mode === 'link' && (
            <>
              <label className="kd-field kd-field-wide">
                <span>Link</span>
                <input
                  className="kd-input"
                  type="url"
                  value={form.url}
                  onChange={(e) => set({ url: e.target.value })}
                  aria-invalid={Boolean(errors.url)}
                  placeholder="https://"
                />
                {errors.url && <small className="kd-field-error">{errors.url}</small>}
              </label>
              <label className="kd-field">
                <span>Type</span>
                <select className="kd-select" value={form.type} onChange={(e) => set({ type: e.target.value })}>
                  {LINK_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className="kd-field">
            <span>Topic</span>
            <select className="kd-select" value={form.topicId} onChange={(e) => set({ topicId: e.target.value, competencyId: '' })} disabled={busy}>
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="kd-field">
            <span>Competency (optional)</span>
            <select className="kd-select" value={form.competencyId} onChange={(e) => set({ competencyId: e.target.value })} disabled={busy}>
              <option value="">Whole topic</option>
              {competenciesOf(form.topicId).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
          <label className="kd-field kd-field-wide">
            <span>Note for students (optional)</span>
            <input
              className="kd-input"
              value={form.note}
              onChange={(e) => set({ note: e.target.value })}
              placeholder={mode === 'upload' ? 'e.g. Read pages 3–6, then try the exercises at the end.' : 'e.g. Watch up to 6:30, then try the practice set.'}
              disabled={busy}
            />
          </label>

          <div className="kd-field-wide kd-upload-actions">
            {mode === 'upload' ? (
              <button type="submit" className="kd-btn kd-btn-dark" disabled={busy || isPreview}>
                <UploadIcon size={18} /> {busy ? 'Uploading and reading the PDF…' : 'Upload to library'}
              </button>
            ) : (
              <button type="submit" className="kd-btn kd-btn-dark">
                <PlusIcon size={18} /> Add to library
              </button>
            )}
            {busy && <span className="kd-ai-dot" aria-hidden="true" />}
          </div>

          <div className="kd-field-wide" aria-live="polite">
            {result && <p className={`kd-form-status is-${result.tone}`} role={result.tone === 'error' ? 'alert' : 'status'}>{result.text}</p>}
          </div>
        </form>
      </article>

      <div className="kd-toolbar">
        <select className="kd-select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show topic">
          <option value="all">All topics</option>
          {TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <span className="kd-muted kd-small">
          {resources.length} of your resources{uploadedCount ? ` (${uploadedCount} uploaded PDF${uploadedCount === 1 ? '' : 's'})` : ''} · built-in
          materials shown in grey
        </span>
      </div>

      <div className="kd-library">
        {shown.map((t) => {
          const mine = resources.filter((r) => r.topicId === t.id);
          return (
            <article key={t.id} className="kd-card kd-library-topic" style={{ '--c': t.color, '--t': t.tint }}>
              <h2>{t.name}</h2>
              <ul className="kd-res-list">
                {mine.map((r) => {
                  const uploaded = isUploaded(r);
                  const Icon = uploaded ? DocIcon : ICONS[r.type] ?? LinkIcon;
                  const details = (
                    <>
                      <span className="kd-material-icon" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span>
                        <strong>{opening === r.id ? `Opening ${r.title}…` : r.title}</strong>
                        <small>
                          {uploaded
                            ? `PDF · ${r.file.pages} page${r.file.pages === 1 ? '' : 's'} · ${formatBytes(r.file.size)}`
                            : r.type}
                          {r.competencyId ? ` · ${competencyById(r.competencyId)?.code}` : ''} · added {formatDate(r.addedAt)}
                          {r.note ? ` · ${r.note}` : ''}
                        </small>
                        {uploaded &&
                          (r.file.readable ? (
                            <span className="kd-res-badge is-ai">
                              <SparkleIcon size={11} /> Kasalig AI can read this
                            </span>
                          ) : (
                            <span className="kd-res-badge is-warn">Scanned PDF · AI cannot read it</span>
                          ))}
                      </span>
                    </>
                  );
                  return (
                    <li key={r.id} className="kd-res-row">
                      {uploaded ? (
                        <button type="button" className="kd-res-item is-link" onClick={() => open(r)} disabled={opening === r.id}>
                          {details}
                          <span className="kd-sr-only"> (opens the PDF in a new tab)</span>
                        </button>
                      ) : (
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="kd-res-item is-link">
                          {details}
                        </a>
                      )}
                      {confirming === r.id ? (
                        <span className="kd-res-confirm" role="group" aria-label={`Delete ${r.title}?`}>
                          <button
                            type="button"
                            className="kd-btn kd-btn-sm kd-btn-danger"
                            onClick={() => {
                              deleteResource(r.id);
                              setConfirming(null);
                            }}
                          >
                            Delete
                          </button>
                          <button type="button" className="kd-link-btn kd-small" onClick={() => setConfirming(null)}>
                            Keep
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="kd-icon-btn kd-icon-btn-sm"
                          aria-label={`Remove ${r.title}`}
                          onClick={() => (uploaded ? setConfirming(r.id) : deleteResource(r.id))}
                        >
                          <TrashIcon size={16} />
                        </button>
                      )}
                    </li>
                  );
                })}
                {(BUILT_IN_MATERIALS[t.id] ?? []).map((m) => {
                  const Icon = ICONS[m.type] ?? BookIcon;
                  return (
                    <li key={m.title}>
                      <span className="kd-res-item is-builtin">
                        <span className="kd-material-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span>
                          <strong>{m.title}</strong>
                          <small>{m.type} · built-in</small>
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}

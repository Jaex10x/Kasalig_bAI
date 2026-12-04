import { useCallback, useState } from 'react';
import useAuth from '../context/useAuth';
import { LEARNING_ENDPOINTS } from '../services/learningApi';
import { reportError } from '../store/learningStore';

/** Whether a resource is a PDF uploaded to the library (opened with the login token). */
export const isUploaded = (resource) => Boolean(resource?.file);

/** Whether a student can open a resource at all: an uploaded file or a web link. */
export const canOpen = (resource) => Boolean(resource && (resource.file || resource.url));

/** "2.4 MB", "830 KB". */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "PDF · 12 pages · 2.4 MB" for an uploaded file, else the type. */
export function resourceMeta(resource) {
  if (!resource) return '';
  const f = resource.file;
  if (!f) return resource.type ?? '';
  return [resource.type ?? 'PDF', f.pages ? `${f.pages} page${f.pages === 1 ? '' : 's'}` : null, formatBytes(f.size)]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Opens a resource in a new tab. A link opens directly; an uploaded PDF is fetched with the
 * login token (the API never serves files without it) and shown from a temporary blob URL.
 *
 * returns { open(resource), opening: id of the PDF being fetched, or null }
 */
export default function useOpenResource() {
  const { authBlob, isPreview } = useAuth();
  const [opening, setOpening] = useState(null);

  const open = useCallback(
    async (resource) => {
      if (!resource) return;
      if (!resource.file) {
        if (resource.url) window.open(resource.url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (isPreview) {
        reportError('Uploaded PDFs open from the Kasalig bAI server, which preview mode does not use.');
        return;
      }
      // Open the tab now, while the click still counts, so the browser does not block it.
      const tab = window.open('', '_blank');
      setOpening(resource.id);
      try {
        const blob = await authBlob(LEARNING_ENDPOINTS.resourceFile(resource.id));
        const pdf = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        const url = URL.createObjectURL(pdf);
        if (tab && !tab.closed) {
          tab.opener = null;
          tab.location.href = url;
        } else {
          // Pop-ups blocked: download it instead.
          const a = document.createElement('a');
          a.href = url;
          a.download = resource.file.name || `${resource.title}.pdf`;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch (err) {
        tab?.close();
        reportError(`Could not open “${resource.title}”: ${err?.message ?? 'the server did not answer.'}`);
      } finally {
        setOpening(null);
      }
    },
    [authBlob, isPreview]
  );

  return { open, opening };
}

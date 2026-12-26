import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileWarning,
  Loader2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { FindingEvidence } from '@/types/api';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface DocumentViewerProps {
  blob: Blob | null;
  contentType: string;
  loading: boolean;
  error: string | null;
  page: number;
  onPageChange: (page: number) => void;
  highlights: FindingEvidence[];
  selectedEvidenceIndex: number | null;
  onSelectEvidence?: (idx: number) => void;
}

export function DocumentViewer({
  blob,
  contentType,
  loading,
  error,
  page,
  onPageChange,
  highlights,
  selectedEvidenceIndex,
  onSelectEvidence,
}: DocumentViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  const isPdf = contentType.includes('pdf');

  // Load PDF or ObjectURL when blob changes
  useEffect(() => {
    setRenderError(null);
    if (!blob) {
      setPdfDoc(null);
      setImageUrl(null);
      setNumPages(1);
      return;
    }

    if (isPdf) {
      let cancelled = false;
      blob
        .arrayBuffer()
        .then((buf) => pdfjsLib.getDocument({ data: buf }).promise)
        .then((doc) => {
          if (cancelled) return;
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          if (page > doc.numPages) onPageChange(1);
        })
        .catch(() => {
          if (!cancelled) setRenderError('Unable to parse PDF file.');
        });
      return () => {
        cancelled = true;
      };
    } else {
      const url = URL.createObjectURL(blob);
      setImageUrl(url);
      setPdfDoc(null);
      setNumPages(1);
      return () => URL.revokeObjectURL(url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blob, isPdf]);

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!isPdf || !pdfDoc || !canvasRef.current) return;
    let renderTask: pdfjsLib.RenderTask | null = null;
    let cancelled = false;

    const safePage = Math.max(1, Math.min(page, pdfDoc.numPages));
    pdfDoc.getPage(safePage).then((pdfPage) => {
      if (cancelled || !canvasRef.current) return;
      const baseViewport = pdfPage.getViewport({ scale: 1 });
      setNaturalSize({ w: baseViewport.width, h: baseViewport.height });

      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      renderTask = pdfPage.render({ canvasContext: ctx, viewport });
      renderTask.promise.catch(() => {
        // Ignore cancel errors during fast zoom/page swaps
      });
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [isPdf, pdfDoc, page, scale]);

  const pageHighlights = highlights
    .map((ev, index) => ({ ev, index }))
    .filter(({ ev }) => {
      if (!ev.box || ev.box.length !== 4) return false;
      if (isPdf && ev.page && ev.page !== page) return false;
      return true;
    });

  return (
    <div
      tabIndex={0}
      aria-label="Document preview viewer"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' && isPdf && page > 1) {
          e.preventDefault();
          onPageChange(page - 1);
        } else if (e.key === 'ArrowRight' && isPdf && page < numPages) {
          e.preventDefault();
          onPageChange(page + 1);
        } else if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))));
        } else if (e.key === '-') {
          e.preventDefault();
          setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))));
        } else if (e.key === '0') {
          e.preventDefault();
          setScale(1.1);
        }
      }}
      className="flex h-full min-h-[540px] flex-col overflow-hidden rounded-2xl border border-line-subtle bg-bg-secondary/65 focus:outline-none focus:ring-2 focus:ring-accent-primary/40"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle bg-bg-surface px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!isPdf || page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:text-ink-primary disabled:opacity-35"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-mono text-xs text-ink-primary tabular-nums">
            Page {page} / {numPages}
          </span>
          <button
            type="button"
            disabled={!isPdf || page >= numPages}
            onClick={() => onPageChange(Math.min(numPages, page + 1))}
            className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:text-ink-primary disabled:opacity-35"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))}
            className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:text-ink-primary"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-12 text-center font-mono text-xs text-ink-primary tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))))}
            className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:text-ink-primary"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1.1)}
            className="ml-1 rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:text-ink-primary"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div className="relative flex flex-1 items-start justify-center overflow-auto bg-[#060910] p-6">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-24 text-ink-muted">
            <Loader2 className="h-7 w-7 animate-spin text-accent-primary" />
            <p className="text-xs">Streaming document binary from Core API…</p>
          </div>
        ) : error || renderError ? (
          <div className="flex flex-col items-center gap-3 py-24 text-center">
            <FileWarning className="h-9 w-9 text-accent-warn" />
            <p className="max-w-sm text-sm font-medium text-ink-primary">Preview unavailable</p>
            <p className="max-w-sm text-xs text-ink-muted">{error || renderError}</p>
          </div>
        ) : !blob ? (
          <div className="py-24 text-center text-xs text-ink-muted">
            Select a document above to inspect its pages and highlighted evidence.
          </div>
        ) : (
          <div className="relative inline-block shadow-2xl">
            {isPdf ? (
              <canvas ref={canvasRef} className="block rounded-md bg-white" />
            ) : (
              imageUrl && (
                <img
                  src={imageUrl}
                  alt="Document preview"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setNaturalSize({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
                  }}
                  style={{ width: `${Math.round(naturalSize.w * scale * 0.7)}px`, maxWidth: 'none' }}
                  className="block rounded-md bg-white"
                />
              )
            )}

            {/* Bounding-box Evidence Overlays */}
            {pageHighlights.map(({ ev, index }) => {
              const [x, y, w, h] = ev.box!;
              const isSelected = selectedEvidenceIndex === index;
              // Coordinates from OCR may be pixel coordinates relative to naturalSize
              const leftPct = (x / naturalSize.w) * 100;
              const topPct = (y / naturalSize.h) * 100;
              const widthPct = (w / naturalSize.w) * 100;
              const heightPct = (h / naturalSize.h) * 100;
              if (leftPct < 0 || topPct < 0 || leftPct > 100 || topPct > 100) return null;

              return (
                <button
                  key={`${ev.field}-${index}`}
                  type="button"
                  onClick={() => onSelectEvidence?.(index)}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${Math.max(widthPct, 2)}%`,
                    height: `${Math.max(heightPct, 1.5)}%`,
                  }}
                  title={`${ev.field ?? 'Evidence'}: ${ev.value ?? ''}`}
                  className={`absolute rounded border-2 transition ${
                    isSelected
                      ? 'border-accent-secondary bg-accent-secondary/25 shadow-teal'
                      : 'border-accent-primary/80 bg-accent-primary/15 hover:bg-accent-primary/25'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

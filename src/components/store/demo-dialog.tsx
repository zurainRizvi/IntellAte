"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Maximize2, Minimize2, X } from "lucide-react";
import { ScaledFrame } from "./scaled-frame";

/** Opens a live demo in a phone-sized dialog. Controlled by `open`. */
export function DemoDialog({
  open,
  onClose,
  title,
  src,
  slug,
  orderable,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  src: string;
  slug: string;
  orderable: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [max, setMax] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handle = () => {
      setMax(false);
      onClose();
    };
    d.addEventListener("close", handle);
    return () => d.removeEventListener("close", handle);
  }, [onClose]);

  return (
    <dialog ref={ref} className={`preview-dialog${max ? " is-max" : ""}`} aria-label={`${title} live demo`}>
      <div className="preview-dialog-chrome">
        <p className="preview-dialog-title">{title}</p>
        <div className="preview-dialog-actions">
          <button type="button" className="preview-icon-btn" onClick={() => setMax((v) => !v)} aria-label={max ? "Exit full screen" : "Full screen"}>
            {max ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          {src.startsWith("http") && (
            <a href={src} target="_blank" rel="noopener noreferrer" className="preview-dialog-link">
              New tab <ExternalLink size={11} aria-hidden="true" />
            </a>
          )}
          <Link href={`/invitations/${slug}`} className="preview-dialog-link">
            Details
          </Link>
          {orderable && (
            <Link href={`/order/${slug}`} className="preview-dialog-link">
              Make it yours
            </Link>
          )}
          <button type="button" className="preview-icon-btn" onClick={() => ref.current?.close()} aria-label="Close demo">
            <X size={16} />
          </button>
        </div>
      </div>
      <div className={`preview-stage${max ? " is-max" : ""}`}>
        <div className={`preview-phone${max ? " is-max" : ""}`}>
          {open &&
            (max ? (
              <iframe title={`${title} live demo`} src={src} className="preview-iframe" allow="autoplay; fullscreen" />
            ) : (
              <ScaledFrame title={`${title} live demo`} src={src} />
            ))}
        </div>
      </div>
    </dialog>
  );
}

import { useEffect, useRef } from 'react';
import type QuillType from 'quill';
import 'quill/dist/quill.snow.css';

type Props = {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

const TOOLBAR = [
  [{ header: [2, 3, false] }],
  ['bold', 'italic', 'underline', 'strike'],
  ['blockquote'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link'],
  ['clean'],
];

export default function RichTextEditor({ id, value, onChange, placeholder }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const quillRef = useRef<QuillType | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const lastHtmlRef = useRef(normalizeHtml(value || ''));

  onChangeRef.current = onChange;
  valueRef.current = value;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || quillRef.current) return;

    let cancelled = false;

    (async () => {
      const { default: Quill } = await import('quill');
      if (cancelled || !containerRef.current || quillRef.current) return;

      const editor = document.createElement('div');
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(editor);

      const quill = new Quill(editor, {
        theme: 'snow',
        placeholder,
        modules: {
          toolbar: TOOLBAR,
          clipboard: { matchVisual: false },
        },
      });

      const initial = valueRef.current || '';
      if (initial.trim()) {
        pasteHtml(quill, initial);
      }
      lastHtmlRef.current = normalizeHtml(quill.getSemanticHTML());
      quillRef.current = quill;

      quill.on('text-change', () => {
        const normalized = normalizeHtml(quill.getSemanticHTML());
        lastHtmlRef.current = normalized;
        onChangeRef.current(normalized);
      });
    })();

    return () => {
      cancelled = true;
      quillRef.current = null;
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external value changes (e.g. switching article / reset form)
  useEffect(() => {
    const quill = quillRef.current;
    if (!quill) return;
    const incoming = normalizeHtml(value || '');
    const current = normalizeHtml(quill.getSemanticHTML());
    if (incoming === current) {
      lastHtmlRef.current = incoming;
      return;
    }

    if (incoming) {
      pasteHtml(quill, incoming);
    } else {
      quill.setContents([], 'silent');
    }
    lastHtmlRef.current = normalizeHtml(quill.getSemanticHTML());
  }, [value]);

  return (
    <div className="cms-quill" id={id}>
      <div ref={containerRef} />
    </div>
  );
}

function pasteHtml(quill: QuillType, value: string) {
  const html = /<[a-z][\s\S]*>/i.test(value) ? value : plainTextToHtml(value);
  const delta = quill.clipboard.convert({ html });
  quill.setContents(delta, 'silent');
}

function plainTextToHtml(content: string): string {
  return content
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function normalizeHtml(html: string): string {
  const trimmed = (html || '').trim();
  if (!trimmed || trimmed === '<p></p>' || trimmed === '<p><br></p>') return '';
  return trimmed;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

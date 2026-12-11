import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PenLine,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { calculateReadingStats, isSafeHttpUrl, sanitizeEditorialHtml } from '../lib/sanitize';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  editorKey: string;
}

type EditorMode = 'write' | 'preview' | 'html';

export function RichTextEditor({ value, onChange, editorKey }: RichTextEditorProps) {
  const editableRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [mode, setMode] = useState<EditorMode>('write');
  const [activePopover, setActivePopover] = useState<'none' | 'link' | 'image'>('none');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [popoverError, setPopoverError] = useState<string | null>(null);

  // Sync external value into contentEditable only when switching articles or returning to write mode
  useEffect(() => {
    if (mode === 'write' && editableRef.current) {
      if (editableRef.current.innerHTML !== value) {
        editableRef.current.innerHTML = value;
      }
    }
  }, [editorKey, mode]);

  const { wordCount, readingTimeMinutes } = calculateReadingStats(value);

  const captureSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editableRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    } else if (editableRef.current) {
      editableRef.current.focus();
    }
  };

  const emitChange = () => {
    if (!editableRef.current) return;
    onChange(editableRef.current.innerHTML);
  };

  const runCommand = (command: string, commandValue?: string) => {
    if (mode !== 'write') return;
    editableRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const openLinkPopover = () => {
    captureSelection();
    const sel = window.getSelection();
    setLinkText(sel ? sel.toString() : '');
    setLinkUrl('');
    setPopoverError(null);
    setActivePopover((prev) => (prev === 'link' ? 'none' : 'link'));
  };

  const openImagePopover = () => {
    captureSelection();
    setImageUrl('');
    setImageAlt('');
    setImageCaption('');
    setPopoverError(null);
    setActivePopover((prev) => (prev === 'image' ? 'none' : 'image'));
  };

  const handleInsertLink = () => {
    const url = linkUrl.trim();
    if (!isSafeHttpUrl(url)) {
      setPopoverError('Please enter a valid URL starting with https:// or http://.');
      return;
    }
    restoreSelection();
    const label = linkText.trim() || url;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = label;
    document.execCommand('insertHTML', false, anchor.outerHTML);
    emitChange();
    setActivePopover('none');
    setPopoverError(null);
  };

  const handleInsertImage = () => {
    const url = imageUrl.trim();
    if (!isSafeHttpUrl(url)) {
      setPopoverError('Please enter a valid image URL starting with https:// or http://.');
      return;
    }
    restoreSelection();
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = url;
    img.alt = imageAlt.trim() || 'Historical archival illustration';
    img.referrerPolicy = 'no-referrer';
    figure.appendChild(img);
    if (imageCaption.trim()) {
      const figcaption = document.createElement('figcaption');
      figcaption.textContent = imageCaption.trim();
      figure.appendChild(figcaption);
    }
    document.execCommand('insertHTML', false, `${figure.outerHTML}<p><br></p>`);
    emitChange();
    setActivePopover('none');
    setPopoverError(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData('text/html');
    const textData = e.clipboardData.getData('text/plain');
    if (htmlData) {
      const cleaned = sanitizeEditorialHtml(htmlData);
      document.execCommand('insertHTML', false, cleaned);
    } else if (textData) {
      const paragraphs = textData
        .split(/\n{2,}/)
        .map((chunk) => {
          const p = document.createElement('p');
          p.textContent = chunk.trim();
          return p.outerHTML;
        })
        .join('');
      document.execCommand('insertHTML', false, paragraphs);
    }
    emitChange();
  };

  const toolbarBtn =
    'p-2 text-[#3E3C39] hover:text-[#141413] hover:bg-[#EBE8E2] transition-colors cursor-pointer disabled:opacity-40';

  return (
    <div className="border border-[#E5E2DC] bg-white">
      {/* Toolbar Header */}
      <div className="border-b border-[#E5E2DC] bg-[#F6F5F2] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            title="Paragraph"
            disabled={mode !== 'write'}
            onClick={() => runCommand('formatBlock', 'P')}
            className={`${toolbarBtn} text-xs font-semibold px-2.5`}
          >
            P
          </button>
          <button
            type="button"
            title="Section Heading (H2)"
            disabled={mode !== 'write'}
            onClick={() => runCommand('formatBlock', 'H2')}
            className={toolbarBtn}
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Subheading (H3)"
            disabled={mode !== 'write'}
            onClick={() => runCommand('formatBlock', 'H3')}
            className={toolbarBtn}
          >
            <Heading3 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-[#D8D4CC] mx-1.5" aria-hidden="true" />

          <button
            type="button"
            title="Bold"
            disabled={mode !== 'write'}
            onClick={() => runCommand('bold')}
            className={toolbarBtn}
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Italic"
            disabled={mode !== 'write'}
            onClick={() => runCommand('italic')}
            className={toolbarBtn}
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Underline"
            disabled={mode !== 'write'}
            onClick={() => runCommand('underline')}
            className={toolbarBtn}
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Strikethrough"
            disabled={mode !== 'write'}
            onClick={() => runCommand('strikeThrough')}
            className={toolbarBtn}
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-[#D8D4CC] mx-1.5" aria-hidden="true" />

          <button
            type="button"
            title="Editorial Pull Quote"
            disabled={mode !== 'write'}
            onClick={() => runCommand('formatBlock', 'BLOCKQUOTE')}
            className={toolbarBtn}
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Bulleted List"
            disabled={mode !== 'write'}
            onClick={() => runCommand('insertUnorderedList')}
            className={toolbarBtn}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Numbered List"
            disabled={mode !== 'write'}
            onClick={() => runCommand('insertOrderedList')}
            className={toolbarBtn}
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Section Divider"
            disabled={mode !== 'write'}
            onClick={() => runCommand('insertHorizontalRule')}
            className={toolbarBtn}
          >
            <Minus className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-[#D8D4CC] mx-1.5" aria-hidden="true" />

          <button
            type="button"
            title="Insert Hyperlink"
            disabled={mode !== 'write'}
            onClick={openLinkPopover}
            className={`${toolbarBtn} ${activePopover === 'link' ? 'bg-[#EBE8E2] text-[#7C1D24]' : ''}`}
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Insert Captioned Figure"
            disabled={mode !== 'write'}
            onClick={openImagePopover}
            className={`${toolbarBtn} ${activePopover === 'image' ? 'bg-[#EBE8E2] text-[#7C1D24]' : ''}`}
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-[#D8D4CC] mx-1.5" aria-hidden="true" />

          <button
            type="button"
            title="Undo"
            disabled={mode !== 'write'}
            onClick={() => runCommand('undo')}
            className={toolbarBtn}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Redo"
            disabled={mode !== 'write'}
            onClick={() => runCommand('redo')}
            className={toolbarBtn}
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Clear Formatting"
            disabled={mode !== 'write'}
            onClick={() => runCommand('removeFormat')}
            className={toolbarBtn}
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center border border-[#D8D4CC] bg-white">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'write' ? 'bg-[#141413] text-white' : 'text-[#5C5A56] hover:text-[#141413]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'preview' ? 'bg-[#141413] text-white' : 'text-[#5C5A56] hover:text-[#141413]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('html')}
            className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'html' ? 'bg-[#141413] text-white' : 'text-[#5C5A56] hover:text-[#141413]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>HTML</span>
          </button>
        </div>
      </div>

      {/* Inline Link Insertion Drawer */}
      {activePopover === 'link' && mode === 'write' && (
        <div className="border-b border-[#E5E2DC] bg-[#FCFCFB] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#141413]">Insert Source Hyperlink</p>
            <button
              type="button"
              onClick={() => setActivePopover('none')}
              className="text-[#5C5A56] hover:text-[#141413] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://archive.org/..."
              className="px-3 py-2 text-xs border border-[#E5E2DC] bg-white focus:border-[#7C1D24] focus:outline-none"
            />
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Link label (optional)"
              className="px-3 py-2 text-xs border border-[#E5E2DC] bg-white focus:border-[#7C1D24] focus:outline-none"
            />
          </div>
          {popoverError && <p className="text-xs text-[#7C1D24]">{popoverError}</p>}
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] transition-colors cursor-pointer"
          >
            Insert Link
          </button>
        </div>
      )}

      {/* Inline Image / Archival Figure Insertion Drawer */}
      {activePopover === 'image' && mode === 'write' && (
        <div className="border-b border-[#E5E2DC] bg-[#FCFCFB] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#141413]">Insert Archival Figure</p>
            <button
              type="button"
              onClick={() => setActivePopover('none')}
              className="text-[#5C5A56] hover:text-[#141413] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="HTTPS image URL"
              className="px-3 py-2 text-xs border border-[#E5E2DC] bg-white focus:border-[#7C1D24] focus:outline-none"
            />
            <input
              type="text"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              placeholder="Descriptive alt text (for SEO)"
              className="px-3 py-2 text-xs border border-[#E5E2DC] bg-white focus:border-[#7C1D24] focus:outline-none"
            />
            <input
              type="text"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              placeholder="Figure caption (optional)"
              className="px-3 py-2 text-xs border border-[#E5E2DC] bg-white focus:border-[#7C1D24] focus:outline-none"
            />
          </div>
          {popoverError && <p className="text-xs text-[#7C1D24]">{popoverError}</p>}
          <button
            type="button"
            onClick={handleInsertImage}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] transition-colors cursor-pointer"
          >
            Insert Figure
          </button>
        </div>
      )}

      {/* Editor Canvas / Preview / Raw HTML */}
      {mode === 'write' && (
        <div
          ref={editableRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          onPaste={handlePaste}
          data-placeholder="Begin writing your historical investigation here. Use H2/H3 for archival chapters, pull quotes for primary-source excerpts, and links for citations..."
          className="editor-canvas min-h-[380px] max-h-[680px] overflow-y-auto px-6 py-6 font-[family-name:var(--font-serif)] text-[17px] leading-[1.8] text-[#141413] focus:outline-none"
        />
      )}

      {mode === 'preview' && (
        <div className="min-h-[380px] max-h-[680px] overflow-y-auto px-6 sm:px-10 py-8 bg-[#FCFCFB]">
          {value.trim() ? (
            <div
              className="editorial-prose max-w-[660px] mx-auto"
              dangerouslySetInnerHTML={{ __html: sanitizeEditorialHtml(value) }}
            />
          ) : (
            <p className="text-sm italic text-[#8C8982] text-center py-16">
              Nothing written yet to preview.
            </p>
          )}
        </div>
      )}

      {mode === 'html' && (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          aria-label="Raw HTML editor"
          className="w-full min-h-[380px] px-5 py-4 font-mono text-xs leading-relaxed text-[#141413] bg-[#FCFCFB] focus:outline-none resize-y"
        />
      )}

      {/* Editor Status Footer */}
      <div className="border-t border-[#E5E2DC] bg-[#F6F5F2] px-4 py-2 flex items-center justify-between text-xs text-[#5C5A56] tabular-nums">
        <span>HTML is automatically sanitized before publishing</span>
        <span>
          {wordCount.toLocaleString()} words · {readingTimeMinutes} min read
        </span>
      </div>
    </div>
  );
}

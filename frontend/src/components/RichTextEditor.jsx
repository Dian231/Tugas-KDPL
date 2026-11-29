import React, { useEffect, useRef } from 'react';
import './RichTextEditor.css';

export default function RichTextEditor({ value, onChange, placeholder = 'Tulis isi artikel esports Anda di sini…' }) {
  const editorRef = useRef(null);
  const isInternalChange = useRef(false);

  // Sync external value (e.g., when loading an article for editing) without resetting cursor
  useEffect(() => {
    if (!editorRef.current) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    if (editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    isInternalChange.current = true;
    onChange(editorRef.current.innerHTML);
  };

  const exec = (command, arg = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const handleHeadingChange = (e) => {
    const tag = e.target.value;
    if (!tag) return;
    exec('formatBlock', tag);
  };

  const handleInsertLink = () => {
    const url = window.prompt('Masukkan URL tautan (contoh: https://esportwiki.com):', 'https://');
    if (!url || !url.trim()) return;
    const cleanUrl = url.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      alert('URL harus diawali dengan http:// atau https://');
      return;
    }
    exec('createLink', cleanUrl);
  };

  return (
    <div className="rte-wrapper">
      <div className="rte-toolbar" role="toolbar" aria-label="Editor format tulisan">
        <select
          className="rte-select"
          onChange={handleHeadingChange}
          defaultValue="p"
          title="Pilih Heading atau Paragraf"
        >
          <option value="p">Paragraf</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <span className="rte-divider" />

        <button type="button" className="rte-btn" onClick={() => exec('bold')} title="Tebal (Bold)">
          <strong>B</strong>
        </button>
        <button type="button" className="rte-btn" onClick={() => exec('italic')} title="Miring (Italic)">
          <em>I</em>
        </button>
        <button type="button" className="rte-btn" onClick={() => exec('underline')} title="Garis Bawah (Underline)">
          <u>U</u>
        </button>

        <span className="rte-divider" />

        <button type="button" className="rte-btn" onClick={() => exec('insertUnorderedList')} title="Bullet List">
          • List
        </button>
        <button type="button" className="rte-btn" onClick={() => exec('insertOrderedList')} title="Numbered List">
          1. List
        </button>
        <button type="button" className="rte-btn" onClick={() => exec('formatBlock', 'blockquote')} title="Kutipan (Blockquote)">
          “ Quote
        </button>

        <span className="rte-divider" />

        <button type="button" className="rte-btn" onClick={handleInsertLink} title="Sisipkan Hyperlink">
          🔗 Link
        </button>
        <button type="button" className="rte-btn" onClick={() => exec('removeFormat')} title="Hapus Format Tulisan">
          Tx
        </button>
      </div>

      <div
        ref={editorRef}
        className="rte-editable"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
      />
    </div>
  );
}

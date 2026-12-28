import { useRef, useState } from 'react';

const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const acceptedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp']);

export default function ImageDropzone({
  label,
  hint,
  chooseLabel,
  dropLabel,
  busyLabel,
  removeLabel,
  preview,
  previewShape = 'square',
  disabled = false,
  onFile,
  onRemove,
  onError,
}) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const blocked = disabled || busy;

  async function process(file) {
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!acceptedTypes.has(file.type) && !acceptedExtensions.has(extension)) {
      onError();
      return;
    }
    setBusy(true);
    try {
      await onFile(file);
    } catch {
      onError();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`image-upload${dragging ? ' is-dragging' : ''}${preview ? ' has-preview' : ''}`}>
      <input
        ref={input}
        className="image-upload-input"
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          process(file);
        }}
      />
      <button
        type="button"
        className="image-upload-target"
        disabled={blocked}
        aria-label={`${label}. ${hint}`}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!blocked) setDragging(true);
        }}
        onDragLeave={(event) => {
          const nextTarget = event.relatedTarget;
          if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragging(false);
          if (!blocked) process(event.dataTransfer.files?.[0]);
        }}
      >
        {preview ? (
          <img className={`image-upload-preview ${previewShape}`} src={preview} alt="" />
        ) : (
          <span className="image-upload-icon" aria-hidden="true">↑</span>
        )}
        <span className="image-upload-copy">
          <strong>{busy ? busyLabel : dragging ? dropLabel : label}</strong>
          <span>{hint}</span>
          <span className="image-upload-action">{chooseLabel}</span>
        </span>
      </button>
      {preview && onRemove && (
        <button type="button" className="image-upload-remove" disabled={blocked} onClick={onRemove}>
          {removeLabel}
        </button>
      )}
    </div>
  );
}

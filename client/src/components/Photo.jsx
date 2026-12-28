import ImageDropzone from './ImageDropzone.jsx';

// 브라우저에서 320px JPEG로 줄여 문서에 함께 저장 (공개 URL이 생기지 않음)
async function shrink(file) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 320 });
  canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export default function Photo({
  label,
  value,
  set,
  remove,
  hint,
  chooseLabel,
  dropLabel,
  busyLabel,
  onError,
}) {
  return (
    <ImageDropzone
      label={label}
      hint={hint}
      chooseLabel={chooseLabel}
      dropLabel={dropLabel}
      busyLabel={busyLabel}
      removeLabel={remove}
      preview={value}
      previewShape="circle"
      onFile={async (file) => set(await shrink(file))}
      onRemove={() => set('')}
      onError={onError}
    />
  );
}

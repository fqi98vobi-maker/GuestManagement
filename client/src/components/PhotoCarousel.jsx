import { useEffect, useState } from 'react';

export default function PhotoCarousel({ photos, previousLabel, nextLabel, slideLabel, illustrationLabel, showCaption = false }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  const [failedPhotos, setFailedPhotos] = useState(() => new Set());
  const availablePhotos = photos.filter((photo) => !failedPhotos.has(photo.src));

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (availablePhotos.length < 2 || paused || reducedMotion || !visible) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % availablePhotos.length), 5000);
    return () => clearInterval(timer);
  }, [availablePhotos.length, paused, reducedMotion, visible]);

  useEffect(() => {
    if (index >= availablePhotos.length) setIndex(0);
  }, [index, availablePhotos.length]);

  if (!photos.length) return null;
  const activePhoto = availablePhotos[index] || { src: '/stay-visuals/stay.svg', alt: photos[0].alt };
  const move = (amount) => {
    if (availablePhotos.length) setIndex((current) => (current + amount + availablePhotos.length) % availablePhotos.length);
  };
  const reportFailure = () => {
    if (activePhoto.src === '/stay-visuals/stay.svg') return;
    console.error(`Guesthouse photo failed to load: ${activePhoto.src}`);
    setFailedPhotos((current) => new Set(current).add(activePhoto.src));
  };
  const pauseOnFocus = () => setPaused(true);
  const resumeOnBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
  };

  return (
    <div
      className="photo-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={pauseOnFocus}
      onBlurCapture={resumeOnBlur}
    >
      <img key={activePhoto.src} src={activePhoto.src} alt={activePhoto.alt} onError={reportFailure} />
      {activePhoto.src.startsWith('/stay-visuals/') && illustrationLabel && (
        <span className="photo-carousel-illustration">{illustrationLabel}</span>
      )}
      {showCaption && (activePhoto.title || activePhoto.description) && (
        <div className="photo-carousel-caption">
          {activePhoto.title && <h4>{activePhoto.title}</h4>}
          {activePhoto.description && <p>{activePhoto.description}</p>}
        </div>
      )}
      {availablePhotos.length > 1 && (
        <>
          <button type="button" className="photo-carousel-control previous" aria-label={previousLabel} onClick={() => move(-1)}>
            <span aria-hidden="true">‹</span>
          </button>
          <span className="photo-carousel-count" aria-label={`${slideLabel} ${index + 1} / ${availablePhotos.length}`}>
            {index + 1} / {availablePhotos.length}
          </span>
          <button type="button" className="photo-carousel-control next" aria-label={nextLabel} onClick={() => move(1)}>
            <span aria-hidden="true">›</span>
          </button>
        </>
      )}
    </div>
  );
}

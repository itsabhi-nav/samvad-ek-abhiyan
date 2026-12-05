"use client";

import { useRef, useState } from "react";

export default function StoryGallery({ photos, lang }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(0);
  const hindi = lang === "hi";
  const caption = (photo) => photo.caption?.[lang] || photo.caption?.[lang === "hi" ? "en" : "hi"] || "";
  const photoName = (i) => `${hindi ? "तस्वीर" : "Photo"} ${i + 1}`;
  function open(i) { setSelected(i); dialog.current?.showModal(); }
  function step(amount) { setSelected((i) => (i + amount + photos.length) % photos.length); }
  function onKeyDown(event) {
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
  }
  const current = photos[selected];
  return <section className="story-photo-gallery" id="story-gallery" aria-labelledby="story-gallery-title">
    <div className="story-photo-heading"><div><span className="story-photo-kicker">{hindi ? "तस्वीरों में" : "In pictures"}</span><h2 id="story-gallery-title">{hindi ? "फोटो गैलरी" : "Photo gallery"}</h2></div><span className="story-photo-count">{String(photos.length).padStart(2, "0")}</span></div>
    <div className="story-photo-grid">{photos.map((photo, i) => <figure key={`${photo.src}-${i}`}>
      <button type="button" className="story-photo-button" onClick={() => open(i)} aria-label={`${hindi ? "बड़ा देखें" : "Enlarge"}: ${caption(photo) || photoName(i)}`}>
        <img src={photo.src} alt="" loading="lazy" /><span aria-hidden="true">↗</span>
      </button>
      {caption(photo) && <figcaption>{caption(photo)}</figcaption>}
    </figure>)}</div>
    <dialog ref={dialog} className="story-photo-dialog" aria-label={hindi ? "फोटो गैलरी" : "Photo gallery"} onKeyDown={onKeyDown} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="story-photo-viewer">
        <div className="story-photo-viewer-top"><span>{selected + 1} / {photos.length}</span><button type="button" onClick={() => dialog.current?.close()} aria-label={hindi ? "बंद करें" : "Close"}>×</button></div>
        {current && <img src={current.src} alt={caption(current) || photoName(selected)} />}
        <div className="story-photo-viewer-bottom"><p>{current && caption(current)}</p>{photos.length > 1 && <div><button type="button" onClick={() => step(-1)} aria-label={hindi ? "पिछली तस्वीर" : "Previous photo"}>←</button><button type="button" onClick={() => step(1)} aria-label={hindi ? "अगली तस्वीर" : "Next photo"}>→</button></div>}</div>
      </div>
    </dialog>
  </section>;
}

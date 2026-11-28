"use client";

import { useState } from "react";
import { ArrowUpRight, WhatsAppIcon } from "@/components/Icons";

export default function AdPlacementPicker({ content, phone }) {
  const [selectedSlot, setSelectedSlot] = useState(content.placements[0].slot);
  const selected = content.placements.find((placement) => placement.slot === selectedSlot);
  const message = `${content.waMessage}\n${content.selectedMessage}: ${selected.t}`;
  const whatsapp = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const genericWhatsapp = `https://wa.me/${phone}?text=${encodeURIComponent(content.waMessage)}`;

  return (
    <>
      <div className="ad-picker">
        <fieldset className="ad-picker-options">
          <legend>{content.pickerLabel}</legend>
          {content.placements.map((placement) => (
            <label className="ad-option" key={placement.slot}>
              <input
                type="radio"
                name="ad-placement"
                value={placement.slot}
                checked={selectedSlot === placement.slot}
                onChange={() => setSelectedSlot(placement.slot)}
              />
              <span className="ad-option-number num">{placement.n}</span>
              <span className="ad-option-copy">
                <span className="ad-option-title">{placement.t}</span>
                <span className="ad-option-description">{placement.x}</span>
              </span>
              <span className="ad-option-check" aria-hidden="true" />
            </label>
          ))}
        </fieldset>

        <div className="ad-preview">
          <div className="ad-preview-top">
            <span>{content.previewLabel}</span>
            <span className="num">{selected.n} / 05</span>
          </div>
          <div className="ad-preview-stage" aria-hidden="true">
            <div className={`ad-preview-page ad-preview-page--${selected.slot}`}>
              <div className="ad-preview-masthead">SAMVAD <span>EK ABHIYAAN</span></div>
              <div className="ad-preview-lines" />
              <div className="ad-preview-block">
                <span>{content.previewAdLabel}</span>
              </div>
              <div className="ad-preview-page-number">01</div>
            </div>
          </div>
          <div className="ad-preview-details" aria-live="polite">
            <span className="ad-preview-kicker">{content.selectedLabel}</span>
            <h3>{selected.t}</h3>
            <p>{selected.x}</p>
          </div>
          <p className="ad-preview-disclaimer">{content.previewDisclaimer}</p>
          <a className="btn btn--primary ad-preview-cta" href={whatsapp} target="_blank" rel="noopener">
            <WhatsAppIcon />{content.pickerCta}<ArrowUpRight />
          </a>
          <p className="ad-preview-note">{content.pickerNote}</p>
        </div>
      </div>
      <noscript>
        <style>{`.ad-picker { display: none; }`}</style>
        <div className="ad-picker-fallback">
          <ul>{content.placements.map((placement) => <li key={placement.slot}><strong>{placement.t}</strong>: {placement.x}</li>)}</ul>
          <a className="btn btn--primary" href={genericWhatsapp} target="_blank" rel="noopener"><WhatsAppIcon />{content.ctaWhatsapp}</a>
        </div>
      </noscript>
    </>
  );
}

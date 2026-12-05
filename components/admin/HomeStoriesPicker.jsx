"use client";

import { useState } from "react";

export default function HomeStoriesPicker({ stories, csrf }) {
  const [selected, setSelected] = useState(() => stories.filter((story) => story.featured).map((story) => story.id));
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const visible = stories.filter((story) => !query || `${story.title} ${story.hindiTitle}`.toLocaleLowerCase().includes(query));

  function toggle(id) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 5 ? [...current, id] : current);
  }

  return (
    <form action="/api/admin/home-stories" method="post" className="admin-form home-stories-form">
      <input type="hidden" name="_csrf" value={csrf} />
      {selected.map((id) => <input key={id} type="hidden" name="story" value={id} />)}
      <div className="home-stories-toolbar">
        <label className="home-stories-search">Find a story
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title…" />
        </label>
        <p className="home-stories-count" role="status" aria-live="polite"><strong>{selected.length}</strong> / 5 selected</p>
      </div>
      {selected.length >= 5 && <p className="admin-note">Maximum 5 selected. Unselect one to choose another.</p>}
      <div className="home-stories-list">
        {visible.map((story) => {
          const checked = selected.includes(story.id);
          return (
            <label className={`home-story-option${checked ? " is-selected" : ""}`} key={story.id}>
              <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 5} onChange={() => toggle(story.id)} />
              {story.image ? <img src={story.image} alt="" loading="lazy" /> : <span className="home-story-placeholder" aria-hidden="true">▤</span>}
              <span className="home-story-option__text"><strong>{story.title}</strong>{story.hindiTitle && story.hindiTitle !== story.title && <span>{story.hindiTitle}</span>}{story.date && <small>{story.date}</small>}</span>
            </label>
          );
        })}
        {!visible.length && <p className="admin-empty">{stories.length ? "No stories match your search." : "No published stories yet. Publish a story first."}</p>}
      </div>
      <div className="admin-actions admin-form__actions"><button type="submit" className="admin-btn admin-btn--primary">Save homepage stories</button></div>
    </form>
  );
}

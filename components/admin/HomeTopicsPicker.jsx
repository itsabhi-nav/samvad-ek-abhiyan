"use client";

import { useState } from "react";

export default function HomeTopicsPicker({ topics, csrf }) {
  const [selected, setSelected] = useState(() => topics.filter((topic) => topic.selected).map((topic) => topic.id));
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const visible = topics.filter((topic) => !query || `${topic.title} ${topic.hindiTitle}`.toLocaleLowerCase().includes(query));
  function toggle(id) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 6 ? [...current, id] : current);
  }
  return (
    <form action="/api/admin/home-topics" method="post" className="admin-form home-stories-form">
      <input type="hidden" name="_csrf" value={csrf} />
      {selected.map((id) => <input key={id} type="hidden" name="topic" value={id} />)}
      <div className="home-stories-toolbar">
        <label className="home-stories-search">Find a topic<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name…" /></label>
        <p className="home-stories-count" role="status" aria-live="polite"><strong>{selected.length}</strong> / 6 selected</p>
      </div>
      {selected.length >= 6 && <p className="admin-note">Maximum 6 selected. Unselect one to choose another.</p>}
      <div className="home-stories-list">
        {visible.map((topic) => {
          const checked = selected.includes(topic.id);
          return <label className={`home-story-option${checked ? " is-selected" : ""}`} key={topic.id}>
            <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 6} onChange={() => toggle(topic.id)} />
            {topic.image ? <img src={topic.image} alt="" loading="lazy" /> : <span className="home-story-placeholder" aria-hidden="true">▤</span>}
            <span className="home-story-option__text"><strong>{topic.title}</strong>{topic.hindiTitle && topic.hindiTitle !== topic.title && <span>{topic.hindiTitle}</span>}</span>
          </label>;
        })}
        {!visible.length && <p className="admin-empty">{topics.length ? "No topics match your search." : "No published story categories yet."}</p>}
      </div>
      <div className="admin-actions admin-form__actions"><button type="submit" className="admin-btn admin-btn--primary">Save homepage topics</button></div>
    </form>
  );
}

"use client";

import { useState } from "react";

export default function HomeTopicsPicker({ topics, initialSelectedIds, csrf }) {
  const [selected, setSelected] = useState(() => initialSelectedIds);
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const visible = topics.filter((topic) => !query || `${topic.title} ${topic.hindiTitle}`.toLocaleLowerCase().includes(query));
  const byId = new Map(topics.map(topic => [topic.id, topic]));
  function toggle(id) {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 6 ? [...current, id] : current);
  }
  function move(index, delta) {
    setSelected(current => {
      const next = index + delta;
      if (next < 0 || next >= current.length) return current;
      const copy = [...current]; [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
  }
  return (
    <form action="/api/admin/home-topics" method="post" className="admin-form home-stories-form">
      <input type="hidden" name="_csrf" value={csrf} />
      {selected.map(id => <input key={id} type="hidden" name="topic" value={id} />)}
      <section className="home-topics-order" aria-labelledby="topic-order-heading">
        <div className="home-topics-order__head"><div><h2 id="topic-order-heading">Homepage order</h2><p>Use Up and Down to arrange the selected topics. The first topic appears first on the website.</p></div><span>{selected.length} / 6 selected</span></div>
        {selected.length ? <ol className="home-topics-order__list">{selected.map((id, index) => {
          const topic = byId.get(id);
          if (!topic) return null;
          return <li className="home-topics-order__item" key={id}><span className="home-topics-order__number" aria-hidden="true">{index + 1}</span><span className="home-topics-order__title"><strong>{topic.title}</strong>{topic.hindiTitle && topic.hindiTitle !== topic.title ? <small>{topic.hindiTitle}</small> : null}</span><div className="home-topics-order__buttons"><button type="button" className="admin-btn" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${topic.title} up`}>↑ Up</button><button type="button" className="admin-btn" onClick={() => move(index, 1)} disabled={index === selected.length - 1} aria-label={`Move ${topic.title} down`}>↓ Down</button></div></li>;
        })}</ol> : <p className="admin-muted">No topics selected. The homepage Topics section will be hidden.</p>}
      </section>
      <div className="home-stories-toolbar"><label className="home-stories-search">Choose topics<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name…" /></label><p className="home-stories-count" role="status" aria-live="polite"><strong>{selected.length}</strong> / 6 selected</p></div>
      {selected.length >= 6 && <p className="admin-note">Maximum 6 selected. Unselect one to choose another.</p>}
      <div className="home-stories-list">{visible.map(topic => {
        const checked = selected.includes(topic.id);
        return <label className={`home-story-option${checked ? " is-selected" : ""}`} key={topic.id}>
          <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 6} onChange={() => toggle(topic.id)} />
          {topic.image ? <img src={topic.image} alt="" loading="lazy" /> : <span className="home-story-placeholder" aria-hidden="true">▤</span>}
          <span className="home-story-option__text"><strong>{topic.title}</strong>{topic.hindiTitle && topic.hindiTitle !== topic.title && <span>{topic.hindiTitle}</span>}</span>
        </label>;
      })}{!visible.length && <p className="admin-empty">{topics.length ? "No topics match your search." : "No published story categories yet."}</p>}</div>
      <div className="admin-actions admin-form__actions"><button type="submit" className="admin-btn admin-btn--primary">Save homepage topics</button></div>
    </form>
  );
}

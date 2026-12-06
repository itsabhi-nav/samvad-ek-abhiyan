"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";

const GROUPS = [
  {
    title: "Content",
    keys: ["stories", "story_categories", "people", "initiatives", "initiative_categories", "issues"],
    custom: [{ href: "/admin/home-stories", label: "Homepage stories", after: "stories" }, { href: "/admin/home-topics", label: "Homepage topics", after: "story_categories" }, { href: "/admin/site-images", label: "Website photos" }, { href: "/admin/pages", label: "Website text" }],
  },
  {
    title: "Pathshaala",
    keys: ["pathshaala_categories", "pathshaala_videos"],
  },
  {
    title: "Media & audience",
    keys: ["media", "subscribers", "enquiries"],
    custom: [{ href: "/admin/newsletter", label: "Newsletter history", after: "subscribers" }],
  },
  {
    title: "System",
    keys: ["audit"],
    custom: [{ href: "/admin/site", label: "Site details" }],
  },
];

export default function AdminNav({ entities, csrf, username, isOwner }) {
  const pathname = usePathname() || "/admin";
  const byKey = new Map(entities.map((e) => [e.key, e]));
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);
  const current = pathname === "/admin" ? "Dashboard" : pathname === "/admin/users" ? "Admin accounts" :
    GROUPS.flatMap((group) => [
      ...group.keys.map((key) => ({ href: `/admin/${key}`, label: byKey.get(key)?.label })),
      ...(group.custom || []),
    ]).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label || "Admin";

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <nav className="admin-nav" aria-label="Admin">
      <div className="admin-nav__top">
        <Link className="admin-nav__brand" href="/admin" onClick={() => setMenuOpen(false)}>
          Samvad Admin
          <small><span className="admin-nav__desktop-subtitle">Content & operations</span><span className="admin-nav__mobile-subtitle">{current}</span></small>
        </Link>
        <button ref={toggleRef} className="admin-nav__toggle" type="button" aria-expanded={menuOpen}
          aria-controls="admin-navigation-links" onClick={() => setMenuOpen((open) => !open)}>
          <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span> {menuOpen ? "Close" : "Menu"}
        </button>
      </div>

      <div id="admin-navigation-links" className={`admin-nav__links${menuOpen ? " is-open" : ""}`} onClick={(event) => {
        if (event.target.closest("a")) setMenuOpen(false);
      }}>
      <Link className="admin-nav__dashboard" href="/admin" aria-current={pathname === "/admin" ? "page" : undefined}>
        Dashboard
      </Link>

      {GROUPS.map((group) => (
        <div className="admin-nav__section" key={group.title}>
          <div className="admin-nav__group">{group.title}</div>
          {group.title === "System" && isOwner ? <Link href="/admin/users" aria-current={pathname === "/admin/users" ? "page" : undefined}>Admin accounts</Link> : null}
          {group.keys.map((key) => {
            const item = byKey.get(key);
            if (!item) return null;
            const href = `/admin/${key}`;
            return (
              <Fragment key={key}>
                <Link href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
                  {item.label}
                </Link>
                {(group.custom || []).filter((custom) => custom.after === key).map((custom) => (
                  <Link key={custom.href} href={custom.href} aria-current={pathname === custom.href ? "page" : undefined}>
                    {custom.label}
                  </Link>
                ))}
              </Fragment>
            );
          })}
          {(group.custom || []).filter((item) => !item.after).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ))}

      <div className="admin-nav__foot">
        <span>
          Signed in as <strong>{username}</strong>
        </span>
        <Link href="/" target="_blank" rel="noopener noreferrer">
          View site ↗
        </Link>
        <form action="/api/admin/logout" method="post">
          <input type="hidden" name="_csrf" value={csrf} />
          <button type="submit">Log out</button>
        </form>
      </div>
      </div>
    </nav>
  );
}

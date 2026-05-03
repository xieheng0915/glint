# Frontend Design References

This folder keeps design references for the Glint frontend. It is meant for
wireframes, exported mockups, screenshots, and implementation notes that
Frontend agents can use while building desktop-first pages.

## Source Of Truth

Figma file:

- TBD

If the main design source lives in Figma, keep the editable source there and
place the share link above. Commit only the exports and notes that help
implementation.

## Folder Structure

```txt
frontend/design/
├── wireframes/  # Low-fidelity layouts and rough page structure
├── mockups/     # Polished page mockups or screenshots
├── exports/     # Figma exports used by implementation
└── notes/       # Page states, interaction notes, and review comments
```

## Naming

Use stable, route-oriented names when possible:

- `home-feed.desktop.png`
- `post-detail.desktop.png`
- `user-profile.desktop.png`
- `post-new.desktop.png`
- `drafts.desktop.png`
- `profile-settings.desktop.png`

For page states, append the state name:

- `post-new.empty.desktop.png`
- `post-new.generating.desktop.png`
- `home-feed.loading.desktop.png`
- `home-feed.error.desktop.png`

## MVP Design Scope

Desktop-first pages:

- `/`
- `/posts/[slug]`
- `/users/[username]`
- `/login`
- `/register`
- `/posts/new`
- `/posts/[slug]/edit`
- `/drafts`
- `/settings/profile`
- `/categories/[slug]`
- `/tags/[slug]`

Deferred:

- Mobile web layouts
- iOS layouts
- Android layouts
- Search page

Backend-owned admin surface:

- `/admin/`

## Agent-Owned Screens

The user will provide the core visual direction for homepage, post detail, and
post creation. The Frontend Agent may create first-pass designs for supporting
pages when no mockup is available.

Profile page constraints:

- Desktop-first
- Tailwind
- Must include avatar, username, bio, follower count, following count, post
  count, published post list, and follow button
- Must match homepage and post detail visual direction
- Must not require new API fields without updating `docs/api-contract.md`

Settings page constraints:

- Desktop-first
- Tailwind
- Must include avatar, username, bio, and email display/update behavior
- Must match homepage and post detail visual direction
- Must not require new API fields without updating `docs/api-contract.md`

Admin portal constraints:

- Backend Agent owns `/admin/`
- Agent may decide the first-pass admin portal configuration
- Primary color and overall tone must match the homepage direction
- Use Django Admin with Unfold for MVP, not a custom frontend admin app

## Notes For Frontend Agents

- Treat `docs/api-contract.md` as the data contract.
- Treat this folder as visual and interaction reference.
- Tailwind is the MVP design system.
- Do not infer new API fields from mockups. Update the contract first.
- Generated content history is part of MVP and should have a visible review and
  delete flow in the writing surface.
- Mobile web, iOS, and Android layouts are intentionally deferred.

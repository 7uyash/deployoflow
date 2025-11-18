# DeployoFlow Wireframes (Text Outline)

## Visual Language
- Dark first palette: primary #3A7BFF, secondary #6BEAFF, accent #56F59A.
- Typography: Inter for UI, JetBrains Mono for logs/code.
- Styling: VS Code-inspired surfaces, neon accents, rounded cards.

## Global Layout
- Left rail (icon buttons) + secondary sidebar (projects list with status pills).
- Top bar: Docker status dot, provider badge, quick Deploy button, activity drawer toggle.
- Main canvas uses card grid with modular panels.

## Dashboard
1. Project Snapshot Card: name, path, Dockerfile detected, env badges.
2. Build Panel: Build action, tag selector, compact log preview, status chip.
3. Registry Panel: Registry dropdown, credential chip (keychain stored), push CTA, progress bar.
4. Deploy Panel: Render/Railway/Fly.io cards with deploy state, last updated timestamp, action button.

## Project Detail Tabs
1. Overview: tiles for Dockerfile, .env, build args, quick deploy presets.
2. Build: left column options (cache toggle, build args), right column full log terminal, bottom run/stop buttons.
3. Deploy: inline wizard (Select provider -> Configure -> Review -> Launch) with stepper header, config preview panel.
4. Logs: filter chips (Build/Push/Deploy/System), searchable list, streaming tail control.
5. Settings: subsections for Docker path, keychain references, network proxy.

## Credentials Modal
- Stepper layout: Provider selection -> Auth inputs -> Confirmation.
- Inputs show placeholders, toggle for "Store in system keychain" (default on).
- Validation status area for API feedback.

## Deployment Wizard Details
- Step header uses accent highlight for active step.
- Config preview is read-only JetBrains Mono panel with optional advanced editor slide-over.
- Review screen summarizes image, registry, env vars, secrets references.

## Logs & Notifications
- Log timeline with timestamp, source badge, severity color.
- Toast stack bottom-right with accent borders.
- Activity drawer slide-out capturing recent events.

## Future Hooks
- Placeholder cards for AWS/SSH providers (disabled state).
- Git integration area hidden until module is ready.

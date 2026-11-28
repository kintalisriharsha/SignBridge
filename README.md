# SignBridge

SignBridge is a responsive two-way communication assistant between Indian Sign Language (ISL) users and hearing people, built with React, TypeScript, Vite, Tailwind CSS, Three.js, and `@pixiv/three-vrm `.

## 3D Avatar Model

The 3D human avatar is located at `public/models/avatar.vrm` (VRM 1.0) and rendered via `src/components/VrmAvatarStage.tsx` using `GLTFLoader` and `VRMLoaderPlugin`.

## Running locally

Requires Node.js 18+ and npm:

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## Implemented screens and states

- **Main workspace**: Top navigation bar (`History`, `SignBridge` logo, `English` language selector, `Settings`), centered mode toggle (`I'm signing` / `I'm speaking`), 65/35 desktop layout with stylized 3D-shaded human signing avatar and `Conversation` transcript panel, plus the 72px circular capture button.
- **First-time welcome modal**: Selectable role cards (`I use sign language` and `I speak`), `Remember my choice` checkbox, and `Continue` button.
- **Listening state**: Pulsing concentric ring around the capture button with `Watching your signs…` status text.
- **Camera guide**: Camera preview overlay with left/right hand-outline placement guides and `Move closer so both hands are visible`.
- **Error banner**: Calm amber notice (`Couldn't see your hands. Try better light.`) with `Try again` and `Dismiss` actions.

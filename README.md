# VIVOTO (del.it) — React Web Application

A React + TypeScript + Vite web application rewritten from the original VIVOTO (`del.it`) Android video & photo inpainting editor.

## Features

- **Home Studio (`MainHomeView`)**: Upload your own video or photo, or launch directly with a built-in sample clip/image, plus browse recent projects in **MY PROJECT**.
- **Account Session (`LoginModal`)**: Demo sign-in (`jsh-me@returnable.co.kr` / `jsh-me`) persisted via `localStorage`.
- **Photo Inpainting Editor (`PhotoEditorView`)**: Paint object masks over photos with adjustable brush size, Undo/Redo, Reset Draw, automatic binary mask generation, and client-side patch diffusion inpainting.
- **Video Timeline & Frame Mask Editor (`VideoEditorView`)**: Video playback, fullscreen synced modal (`FullscreenVideoModal`), extracted frame thumbnail timeline, cut markers with Cut Undo/Redo, frame capture masking, object removal (`DEL_OBJ`), and Super-Resolution preview enhancement (`SUPER_RESOL`).
- **Project Storage & Detail Viewers (`StorageGalleryView`, `PhotoDetailView`, `VideoDetailView`)**: Filterable gallery, result/original/binary-mask inspection tabs, and direct file download.

## Development

```bash
npm install
npm run dev
```

Runs on port `3000` (`http://0.0.0.0:3000`).

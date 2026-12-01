// The backend is picked at build time (vite.config.js): `@backend` is api.mock.js by default,
// api.firebase.js with `--mode firebase`. Screens import only this file.
export * from '@backend';

# Project Revival

/skill:migrate-external-project Source: code archive. Migrate the attached project into Lovable.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/df9d8cd7-6eb8-430f-b26c-0eeb2d6174d0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Video relay setup

Direct WebRTC connections can fail when either participant is behind a restrictive NAT or firewall. The session room requests short-lived Cloudflare TURN credentials from the authenticated server function and keeps the TURN key on the server.

To enable relay connections, create a TURN key in Cloudflare Realtime and add its key ID and secret to Lovable Cloud Secrets as `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. Do not use `VITE_` variables for TURN secrets. After setting the secrets, redeploy the app. See [Cloudflare's TURN credential guide](https://developers.cloudflare.com/realtime/turn/generate-credentials/).

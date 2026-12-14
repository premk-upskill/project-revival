<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Architecture rules
- Auth: Lovable Cloud email/password; signed-in pages live under `src/routes/_authenticated/` (client-only gate redirects to /login). Why: session is in localStorage.
- Profiles are created by a DB trigger on signup; credits/ratings/email are protected from client updates by a trigger. Why: wallet integrity.
- Roles live only in `public.user_roles` checked via `has_role()`. Why: prevents privilege escalation.
- Signup requires email confirmation; callbacks use the public app address and validate the resulting user. Why: new members must confirm email before sign-in.
- Teaching evidence is private; AI calls run only in authenticated server functions and review outcomes are server-written. Why: users cannot approve themselves or expose certificates.
- AI verification means corroborated evidence review, not identity or issuer authentication; unverified teaching remains allowed. Why: AI cannot guarantee credentials or competence.

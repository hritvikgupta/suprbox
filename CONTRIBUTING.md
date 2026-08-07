# Contributing to Suprbox

Thanks for taking the time. Bug reports and pull requests are welcome.

## Getting set up

```bash
npm install
cp .env.example .env      # DATABASE_URL + S3 credentials
npm run db:push
npm run dev
```

## Where to contribute

Storage backends and document parsers are good first contributions. Anything
touching access control is not — see below.

Rules worth preserving, in order of importance:

- **Rules, approvals and audit are the security boundary.** Any change there
  needs a test. A regression is silent and only surfaces when it matters.
- **Log denials, not just grants.** An agent probing for documents it should
  not have is the signal you most want, and it only exists if misses are
  recorded too.
- **Agents authenticate as themselves.** Never let an agent borrow a human
  session; keys are issued, scoped and revoked per agent.
- **Approval is a persisted state.** A pending request keeps its context in the
  system rather than becoming a message somewhere else.
- **No bypass paths.** Every read goes through the same gate, including
  internal callers.


## Pull requests

- Branch off `main`, keep the change focused.
- Explain *why* in the description; the diff already shows the what.
- Include a test for behaviour changes.
- Note any schema change and commit the migration alongside it.

## Reporting bugs

Open an issue with the version, what you expected, what happened, and the
smallest reproduction you can manage. Redact keys and connection strings.

## Security

Do not open a public issue for a vulnerability. Email
[hritvik2920@gmail.com](mailto:hritvik2920@gmail.com) and allow a reasonable
window for a fix before disclosure.

## License

By contributing, you agree your contributions are licensed under the
[GNU AGPL-3.0](LICENSE).

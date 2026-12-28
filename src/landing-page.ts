import { AppInfo } from './app.service';

/** Page at `/`: opening the address of the API in a browser shows that it is up. */
export function renderLandingPage(info: AppInfo): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${info.displayName}</title>
  <style>
    body {
      min-height: 100vh;
      margin: 0;
      display: grid;
      place-items: center;
      background: #0f1115;
      color: #e4e6eb;
      font: 13px/1.7 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
    }
    main { width: min(380px, 100% - 4rem); }
    h1 { margin: 1.75rem 0 0.4rem; font-size: 1.5rem; font-weight: 500; }
    .status, .description, dt { color: #9ca3af; }
    .status::before {
      content: '';
      display: inline-block;
      width: 8px;
      height: 8px;
      margin-right: 8px;
      border-radius: 50%;
      background: #4ade80;
      box-shadow: 0 0 10px rgb(74 222 128 / 50%);
    }
    dl { margin: 2rem 0 1.75rem; border-bottom: 1px solid #1f2128; }
    dl div {
      display: flex;
      justify-content: space-between;
      padding: 0.5rem 0;
      border-top: 1px solid #1f2128;
    }
    dd { margin: 0; }
    a { color: #9ece6a; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <main>
    <div class="status">online</div>
    <h1>${info.displayName}</h1>
    <div class="description">${info.description}</div>
    <dl>
      <div><dt>version</dt><dd>${info.version}</dd></div>
      <div><dt>environment</dt><dd>${info.environment}</dd></div>
      <div><dt>uptime</dt><dd>${formatUptime(info.uptimeSeconds)}</dd></div>
    </dl>
    <a href="/api/info">/api/info →</a>
  </main>
</body>
</html>`;
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return minutes > 0 ? `${minutes}m` : `${seconds}s`;
}

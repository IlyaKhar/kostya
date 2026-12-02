export function renderStatusPage(code: number, title: string, text: string) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${code} — Здоровое тело</title>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>${text}</p>
  </main>
</body>
</html>`;
}

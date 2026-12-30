// vite build のあとに呼ぶ。変換のいらない作品を dist に写して、公開するサイト全体をそろえる
import { cpSync } from 'node:fs';
for (const p of ['index.html', 'style.css', 'js', 'life', 'sodate/look']) cpSync(p, 'dist/' + p, { recursive: true });

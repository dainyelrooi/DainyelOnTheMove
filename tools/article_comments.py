"""Public story identities only; no CMS drafts or future guide copy."""
import json
import re
from html import escape


def prepare(root, model):
    rows = [dict(id=row['url'].strip('/'), title=row['title'], url=row['url'])
            for row in model['stories'] if row['complete']]
    rows += [dict(id=row['url'].strip('/'), title=row['title'], url=row['url'])
             for row in model['journal'] if row['status'] == 'published']
    assert all(re.fullmatch(r'[a-z0-9-]{1,80}', row['id']) for row in rows)
    (root/'assets/article-comment-parents.js').write_text(
        '// Generated from approved public journeys by Compose-Site.py.\nexport const staticCommentArticles='
        + json.dumps(rows, ensure_ascii=False).replace('<', '\\u003c') + ';\n', encoding='utf-8')
    return {row['id']+'.html': row for row in rows}


def add_comments(html, filename, articles):
    if filename not in articles and filename != 'entry.html':
        return html
    # Insert after editor annotation: comments are not editable website content.
    if filename in articles:
        row = articles[filename]
        section = '<section class="wrap article-comments" data-editor-static data-article-comments="'+escape(row['id'], quote=True)+'" aria-label="Story comments"></section>'
        marker = re.search(r'<section\b[^>]*class="[^"]*\bjournal-next\b', html)
        if marker:
            html = html[:marker.start()] + section + html[marker.start():]
        else:
            html = html.replace('</main>', section+'</main>', 1)
    return html.replace('</head>', '<link rel="stylesheet" href="/assets/article-comments.css"/><script type="module" src="/assets/article-comments.js"></script></head>', 1)

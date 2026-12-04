"""Build a reviewable snapshot using only the suspect firm's website field."""
import concurrent.futures
import datetime
import html
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
BASE = 'https://www.fca.org.uk'
def fetch(url):
    return subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-time', '40', url], text=True)

def read_warning(path):
    markup = fetch(BASE + path)
    for section in re.split(r'<h2\b', markup)[1:]:
        if not re.match(r'[^>]*>\s*(Unauthorised|Clone) firm details\s*</h2>', section, re.I):
            continue
        field = re.search(r'<strong>Website:</strong>(.*?)</p>', section, re.S | re.I)
        if field:
            value = html.unescape(re.sub('<[^>]+>', '', field[1])).strip().lower()
            # Only a single standalone hostname. A path could belong to a shared host.
            match = re.fullmatch(r'(?:https?://)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})/?', value)
            if match:
                return match[1], BASE + path

pages = [fetch(BASE + '/news-warnings-glossary?page=' + str(page)) for page in range(4)]
paths = sorted(set(re.findall(r'<a href="(/news/warnings/[\w-]+)">[^<]+\((?:new|updated)\)</a>', ''.join(pages))))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    records = dict(sorted(record for record in pool.map(read_warning, paths) if record))
if len(records) < 10:
    raise RuntimeError('Unexpectedly few records. Check the FCA markup.')
payload = {'date': str(datetime.date.today()), 'domains': records}
(ROOT / 'extension/warnings.js').write_text('globalThis.warningSnapshot = ' + json.dumps(payload, indent=2) + ';\n')
print(len(records), 'domains. Review the diff for shared hosts before publishing.')

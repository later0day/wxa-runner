#!/usr/bin/env python3
"""Download CSV backups and extract only code packages and the selected app's page index."""
import argparse
import concurrent.futures
import csv
import hashlib
import json
import pathlib
import subprocess
import tarfile
import threading
import time

parser = argparse.ArgumentParser()
parser.add_argument('csv')
parser.add_argument('--root', required=True)
parser.add_argument('--ca-file')
parser.add_argument('--jobs', type=int, default=4)
args = parser.parse_args()
root = pathlib.Path(args.root).resolve()
root.mkdir(parents=True, exist_ok=True)
with open(args.csv, encoding='utf-8-sig', newline='') as stream:
    rows = list(csv.DictReader(stream))
lock = threading.Lock()
results = []


def prepare(row):
    appid = row['appid']
    if len(appid) != 18 or not appid.startswith('wx') or any(c not in '0123456789abcdef' for c in appid[2:]):
        raise ValueError('Invalid appid')
    directory = root / appid
    directory.mkdir(exist_ok=True)
    metadata = directory / 'archive.json'
    if metadata.exists():
        return json.loads(metadata.read_text())
    archive = directory / 'full.tar.gz'
    existing = root.parent / appid / 'full.tar.gz'
    if not archive.exists() and existing.exists():
        archive.symlink_to(existing)
    if not archive.exists():
        partial = directory / 'full.tar.gz.partial'
        command = ['curl', '--fail', '--location', '--silent', '--show-error', '--retry', '3',
                   '--connect-timeout', '20', '--max-time', '1800', '--continue-at', '-', '--output', str(partial)]
        if args.ca_file:
            command += ['--cacert', args.ca_file]
        subprocess.run(command + [row['完整包下载地址']], check=True, capture_output=True)
        partial.rename(archive)
    extracted = directory / 'packages'
    extracted.mkdir(exist_ok=True)
    packages = []
    page_indexes = []
    with tarfile.open(archive, 'r:gz') as stream:
        for member in stream:
            if not member.isfile():
                continue
            original = pathlib.PurePosixPath(member.name)
            if '..' in original.parts:
                raise ValueError('Unsafe archive path')
            if member.name.endswith('.wxapkg') and '/appbrand/pkg/' in member.name:
                relative = member.name.split('/appbrand/pkg/', 1)[1]
                if pathlib.PurePosixPath(relative).is_absolute() or '\\' in relative or '\0' in relative:
                    raise ValueError('Unsafe package path')
                destination = extracted / relative
                destination.parent.mkdir(parents=True, exist_ok=True)
                data = stream.extractfile(member).read()
                if destination.exists() and destination.read_bytes() != data:
                    raise ValueError('Conflicting package: ' + relative)
                destination.write_bytes(data)
                packages.append({'name': relative, 'bytes': member.size})
            elif '/appbrand/pagesidx/' in member.name and original.name == f"{appid}_{row['当前版本']}.idx":
                data = stream.extractfile(member).read()
                destination = extracted / original.name
                destination.write_bytes(data)
                page_indexes.append(original.name)
    digest = hashlib.file_digest(archive.open('rb'), 'sha256').hexdigest()
    result = {'name': row['小程序'], 'appid': appid, 'version': row['当前版本'],
              'archiveBytes': archive.stat().st_size, 'archiveSHA256': digest,
              'packages': packages, 'pageIndexes': page_indexes, 'directory': str(extracted)}
    metadata.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    return result


def worker(row):
    started = time.time()
    try:
        result = prepare(row)
    except Exception as error:
        result = {'name': row['小程序'], 'appid': row['appid'], 'error': str(error)}
    with lock:
        results.append(result)
        (root / 'preparation.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps({'name': result['name'], 'appid': result['appid'], 'packages': len(result.get('packages', [])),
                          'error': result.get('error'), 'seconds': round(time.time() - started)}, ensure_ascii=False), flush=True)


with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
    list(pool.map(worker, rows))
if any(result.get('error') for result in results):
    raise SystemExit(1)

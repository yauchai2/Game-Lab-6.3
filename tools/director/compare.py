"""Compare two release matrices without averaging over opposing regressions."""
import argparse
import json
from pathlib import Path

def rows(folder):
    meta=json.loads((folder/'report.json').read_text())
    if meta['preset']!='release' or meta['game_dirty'] or meta['fps']!=30:
        raise ValueError('Expected a clean 30 Hz release matrix')
    records={}
    for file in folder.glob('c*-l*.jsonl'):
        for line in file.read_text().splitlines():
            row=json.loads(line)
            key=tuple(row[k] for k in ('chapter','l','role','stance','seed'))
            if key in records or row['stage'] not in ('victory','lose'):
                raise ValueError(f'Invalid match {key}')
            records[key]=row
    if len(records)!=30000 or len(records)!=meta['total']['n']:
        raise ValueError('Incomplete release sample')
    return records

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('before',type=Path)
    parser.add_argument('after',type=Path)
    args=parser.parse_args()
    before,after=rows(args.before),rows(args.after)
    if before.keys()!=after.keys():
        raise ValueError('Mismatched samples')
    changed=[key for key in before if before[key]!=after[key]]
    flipped=sum(before[key]['stage']!=after[key]['stage'] for key in changed)
    print(json.dumps(dict(paired=len(before),changed=len(changed),flipped=flipped,examples=changed[:10])))
    return int(bool(changed))

if __name__=='__main__':
    raise SystemExit(main())

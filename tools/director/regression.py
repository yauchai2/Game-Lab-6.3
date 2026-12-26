"""Run independent FARBOUND checks in disposable browser contexts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import argparse
import json
import os
from pathlib import Path
import subprocess
import time

ROOT = Path(__file__).resolve().parents[2]


class TestServer(ThreadingHTTPServer):
    # Chromium may open six sockets per origin. Older Python defaults to five.
    request_queue_size = 32


SUITES = {
    'art': 'art-readability art-pair art-route art-home art-school',
    'story': 'hold-run duet couch-pad camp-pair seat meet postroad site-layout letters post-relay return-seal picnic travel-kits finds-growth courtyard riverside miniature overlook turnaround chart framing clearview resonance harmony borrow-school shared-route guide/routes',
    'core': 'city voyage expedition route pointer menu adventure8 migration8 journeys9 journey11',
    'field': 'title chase online contact desktop-flow flow traversal evolution field-ui passage field pad controller-journey rotation arena-motion',
    'history': 'relic pace first intro adventure',
    'opening': 'ten-minute pilot',
    'pursuit': 'pursuit pursuit-resume pursuit-combat pursuit-forge pursuit-bridge pursuit-echo pursuit-input pursuit-rehearsal',
    'continuity': 'arrival arena vocation lifecycle shore-recovery item-art item-model path skill-practice spell-stage touch migration campaign-loot',
    'safety': 'clock ferry-clock save-safety archive battle-archive town-arrival bag-random',
    'play': 'bridge technique crossing practice chronicle fork terrain keepsake challenge recovery15 ward choices sight takeover',
}

def main():
    p = argparse.ArgumentParser()
    p.add_argument('output', type=Path)
    p.add_argument('suites', choices=SUITES, nargs='+')
    p.add_argument('--timeout', type=int, default=240)
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    env = {k:v for k,v in os.environ.items() if k not in ('URL','SRC','OLD','PW','NODE_OPTIONS')}
    if {'play', 'field', 'pursuit'}.intersection(args.suites):
        # Passage and practice exercise the built title page. No pre-existing service or fixed port.
        from tempfile import TemporaryDirectory
        from contextlib import ExitStack
        with ExitStack() as stack:
            site=Path(stack.enter_context(TemporaryDirectory()))/'play'
            subprocess.run(['python3','-B','citadel/web.py','--out',site],cwd=ROOT,check=True)
            http=stack.enter_context(TestServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(site))))
            Thread(target=http.serve_forever,daemon=True).start()
            stack.callback(http.shutdown)
            return checks(args,env,'http://127.0.0.1:%s/'%http.server_port)
    return checks(args,env,None)

def checks(args,env,url):
    results={}
    for suite in args.suites:
        for case in SUITES[suite].split():
            if case in results:
                continue
            start = time.monotonic()
            log_path=args.output / (case+'.log')
            log_path.parent.mkdir(parents=True,exist_ok=True)
            with log_path.open('w') as log:
                try:
                    status = subprocess.run(['node',case+'-check.cjs'],cwd=ROOT/'citadel',
                        env=dict(env,URL=url) if case in ('title','chase','online','controller-journey','passage','practice','pursuit-bridge','pursuit-echo','pursuit-resume','pursuit-input') else env,stdout=log,stderr=subprocess.STDOUT,timeout=args.timeout).returncode
                except subprocess.TimeoutExpired:
                    status = 'timeout'
            results[case] = dict(status=status,seconds=round(time.monotonic()-start,2))
            print(case,results[case],flush=True)
            (args.output/'results.json').write_text(json.dumps(results,indent=2)+'\n')
    return int(any(row['status'] != 0 for row in results.values()))

if __name__ == '__main__':
    raise SystemExit(main())

"""Self-contained local Beta builds. Never upload, open a firewall, or write the Play channel."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import stat
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from verify import APP, VERSION, verify_dist

sys.path.insert(0, str(APP))
import build
import web

START = """FARBOUND  ·  {version}
五境郵路

開始冒險
打開 FARBOUND-Atlas.html 查看城鎮和五章地圖。城內按 M 俯瞰群島，Z 放大廣場。\n選好目的地按 Enter 跟隨金色光點，按方向鍵接手。P 回廣場，Shift + M 直接打開冒險地圖。
在城內按 Enter 出發。城門旁的史萊姆看守地圖。
按住空白鍵向前跑，移動鍵改方向。戰鬥中輕按一次翻滾。
WASD 移動，左鍵或 J 連擊，右鍵施法。K 蓄力，L 格擋。B 背包，Esc 選單。
清場後按 1 至 4 預覽，Enter 拾取。放進背包的戰利品只跟這趟旅程同行。
打完一章回城，讀家書、裝上永久信物。M 看旅圖。五章後可選五境大航路。
在旅人小屋的「同路挑戰」複製旅程碼。F18 碼可在旅圖預覽大航路，或在遊戲裡重跑同一路線。
同路挑戰使用獨立存檔和基礎旅裝。大航路先比通過的區數，再比送信數，最後比用時。

同屏
按 O 選隊友。兩人可以共用一副鍵盤，也可使用手掣。
隊友用方向鍵移動，逗號攻擊，句號翻滾或按住跑，斜線出招。
在城內，隊友也可以走過琴鍵、用攻擊鍵搖鈴。清場後用方向鍵挑選，攻擊鍵確認借招。隊長照常選自己的物品。
倒地時請另一位走近救援。雙方接連打中同一個敵人可以合擊。

進度
只有隊長儲存隊伍的冒險。重開後先由一人接續，按 O 可重新結伴。
瀏覽器按網站、檔案位置和使用者分開儲存。請避免無痕視窗。
換電腦、瀏覽器或檔案前，回到城裡，從設定的「存檔與旅程」匯出備份。
本版本使用 Beta 存檔。正式版無法讀取新版本的存檔。
""".format(version=VERSION)

DESKTOP = """解壓後，使用支援 WebGL 2 的桌面瀏覽器打開 FARBOUND.html。
無需上網即可玩單人與同屏。FARBOUND-Codex.html 是離線圖鑑。
如需同一網絡掃碼加入，請使用另一份區網包。

"""
LAN = """區網版只供信任的私人網絡使用。無需上傳存檔或註冊帳戶。
隊長的電腦需要 Node.js 20 以上版本。隊友用瀏覽器即可，不需安裝工具。
1. 在隊長電腦完整解壓。兩部裝置連上同一個允許裝置互通的私人網絡。
2. 在這個資料夾開啟終端機，輸入 node lan.cjs --lan 並保留該視窗。
   也可使用隨附的 Mac 或 Windows 啟動檔。在 Mac 如無法直接打開，請使用上述指令。
3. 隊長用瀏覽器開啟終端機顯示的第一個網址。在城內按 O 選角色，選兩部裝置，再建立房間。
4. 由隊友掃碼並確認。如掃碼無法使用，隊友開啟隊長畫面上的網址，輸入六位房號。
   如有多個網絡，可選終端機列出的另一個區網網址，後面加上 join.html。
5. 按 Ctrl + C 結束服務。請勿設定公網轉發，請勿在公共 Wi-Fi 開放房間。
此模式會讓私人區網內的其他裝置下載遊戲。房號有效三分鐘，只可用一次。
隊長在遊戲中分享戰場畫面，隊友傳送操作。區網模式使用未加密的 HTTP 和 WebSocket。
只玩本機可改用 node lan.cjs，不加 --lan，然後在同一部電腦開啟兩個視窗。

"""


def manual(root):
    """Bundle only files from the current source tree and installed locked dependencies."""
    packed=build.lossless(build.artwork().values())
    build.release('index.html',root/'FARBOUND.html',beta=True,packed=packed)
    build.codex(root/'FARBOUND-Codex.html',packed=packed)
    build.atlas(root/'FARBOUND-Atlas.html',packed=packed)
    out=root/'FARBOUND-Recipes.md'
    subprocess.run(['node',str(APP/'reference.cjs'),str(out)],cwd=APP,check=True)
    text=out.read_text().replace('[返回玩法手冊](Wanderers.md)','[玩法手冊](Readme.txt)')
    out.write_text(text.replace('Wanderers-Codex.html','FARBOUND-Codex.html').replace('Wanderers.html','FARBOUND.html'))
    (root/'Readme.txt').write_text(DESKTOP+START,encoding='utf-8-sig')
    (root/'Licenses.txt').write_text(build.licenses())


def modules(root):
    """Never archive node_modules wholesale or include developers' package settings."""
    lock=json.loads((APP/'package-lock.json').read_text())['packages']
    for name in ['ws','qrcode-generator']:
        where='node_modules/'+name
        package=APP/where
        version=json.loads((package/'package.json').read_text())['version']
        if version!=lock[where]['version']:
            raise ValueError('Run npm ci --prefix citadel for '+name)
        files=([Path('index.js'),Path('LICENSE')]+[f.relative_to(package) for f in sorted((package/'lib').glob('*.js'))]
               if name=='ws' else [Path('qrcode.js')])
        for f in files+[Path('package.json')]:
            out=root/where/f
            out.parent.mkdir(parents=True,exist_ok=True)
            if (package/f).resolve()!=package/f:
                raise ValueError('Unexpected link in local dependency')
            shutil.copyfile(package/f,out)
    mit=(APP/'node_modules/ws/LICENSE').read_text()
    (root/'node_modules/qrcode-generator/LICENSE').write_text(
        'Copyright (c) 2009 Kazuhiko Arase\n\n'+mit[mit.index('Permission is hereby granted'):])
    shutil.copyfile(APP/'lan.cjs',root/'lan.cjs')
    (root/'Start-LAN.command').write_text(
        '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec node ./lan.cjs --lan\n')
    (root/'Start-LAN.command').chmod(0o755)
    (root/'Start-LAN.cmd').write_bytes(b'@echo off\r\npushd "%~dp0" || exit /b 1\r\nnode lan.cjs --lan\r\npopd\r\npause\r\n')
    (root/'Readme.txt').write_text(LAN+START,encoding='utf-8-sig')


def archive(root):
    files=sorted(f for f in root.rglob('*') if f.is_file())
    digest=''.join(sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(root).as_posix()+'\n' for f in files)
    manifest=root/'SHA256SUMS.txt'
    manifest.write_text(digest)
    dest=root.with_suffix('.zip')
    with ZipFile(dest,'x',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for f in files+[manifest]:
            p=ZipInfo(f.relative_to(root.parent).as_posix())
            p.create_system=3
            mode=0o755 if f.suffix=='.command' else 0o644
            p.external_attr=(stat.S_IFREG|mode)<<16
            z.writestr(p,f.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=7)
    with ZipFile(dest) as z:
        if z.testzip() is not None:
            raise IOError('ZIP integrity check failed')
    print(dest.name,dest.stat().st_size,sha256(dest.read_bytes()).hexdigest(),flush=True)


def site(root):
    web.write_site(root,channel='beta')
    verify_dist(root)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    opts=p.add_mutually_exclusive_group(required=True)
    opts.add_argument('--out',type=Path)
    opts.add_argument('--test',action='store_true')
    opts.add_argument('--lan',action='store_true',help='Start a room on the trusted local network')
    args=p.parse_args()
    if args.out:
        root=args.out.resolve()
        root.mkdir(parents=True,exist_ok=False)
        solo,room=root/'FARBOUND-Desktop',root/'FARBOUND-LAN'
        solo.mkdir()
        manual(solo)
        archive(solo)
        site(room/'site')
        modules(room)
        shutil.copyfile(solo/'FARBOUND-Atlas.html',room/'FARBOUND-Atlas.html')
        archive(room)
        return
    with TemporaryDirectory(prefix='farbound-') as tmp:
        scene=Path(tmp)/'site'
        site(scene)
        if args.test:
            env=dict(os.environ,LIGHT='1',NEXT_ROOM='1',QR='1')
            subprocess.run(['node','ferry-check.cjs','--lan',str(scene)],cwd=APP,env=env,check=True)
        else:
            try:
                subprocess.run(['node','lan.cjs',str(scene),'--lan'],cwd=APP,check=True)
            except KeyboardInterrupt:
                pass


if __name__=='__main__':
    main()

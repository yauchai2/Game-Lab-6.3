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
在封面點騎士或史萊姆試試看。按 F 讓史萊姆跳起。按 Enter 或點空白處出發。
在城中按 Enter 前往第一章。用 WASD 移動，F 互動。按住空白鍵就能向前跑，途中可轉向。
戰鬥時輕按空白鍵翻滾，按住則翻滾後繼續跑。左鍵或 J 連擊，右鍵施法，K 蓄力，L 格擋。
打完一區，按 1 至 4 預覽，K 試招，Enter 拾取。B 看背包，Esc 返回或開選單。
四選一的裝備只用一趟。首領留下的永久品可帶回城，按 I 在噴泉整備。
通過第一章，回城按 B →「編排旅裝」→「配搭」，記住流派、位置和預鑲。每種架式可存三套。
想試新配搭，在城內按 Shift + H。單人解鎖鑲嵌後，展開「共鳴」選「借裝試招」。Esc 結束試招。

認路
城內按 M 俯瞰群島，Z 放大廣場。點選目的地，按 Enter 跟著金色光點走，移動鍵可中途接手。
在城裡按 P 回廣場。打開群島圖後按 C 選「冒險」，也可以從城裡按 Shift + M 直接看章節。
標準手掣用左搖桿移動，按下左搖桿看旅圖。圖中 X 放大，Y 選「冒險」，A 出發，B 返回。
戰鬥用 X 主攻，A 翻滾和奔跑，LT 格擋，RT 施法，右搖桿瞄準。
打開隨附的 FARBOUND-Atlas.html 可離線查看城鎮和五章地圖。

家書
回城找小郵差重讀家書，點選缺少的郵戳可查看路線。前四章各有一份野餐邀請，在外島尋找禮物。
第二至五章的最後一區，完成委託後留意首領第二階段。翻滾穿過信封可截斷該次施法。

走完五章
一般大航路或無盡回程中送達委託，下一區可翻滾取信。同行共用一封。遇到逆風郵鯨，留意牠自己的信。
想帶著同一個背包穿越五境，到章節圖選「五境大航路」。
城中按 J 進旅人小屋。從「同路挑戰」複製 F18 碼，可在隨附的旅圖預覽大航路，或在遊戲裡重跑同一路線。
同路挑戰使用獨立存檔和基礎旅裝。大航路先比通過的區數，再比送信數，最後比用時。

同屏
按 O 選隊友，或在廣場對著夥伴按右鍵，選「邀請同行」。兩人可共用鍵盤或接手掣。
隊友用方向鍵移動，逗號攻擊，句號翻滾或按住跑，斜線出招。
只接一支手掣時由隊友使用。兩支手掣可各管一人。戰鬥中斷線會暫停，接回後可繼續。
在城內，隊友也可以走過琴鍵、用攻擊鍵搖鈴。清場後用方向鍵挑選，攻擊鍵確認借招。隊長照常選自己的物品。
可留最近兩招，連借同招會強化。倒地時請另一位走近救援。雙方接連打中同一個敵人可以合擊。

進度
只有隊長儲存隊伍的冒險。重開後先由一人接續，按 O 可重新結伴。
瀏覽器按網站、檔案位置和使用者分開儲存。請避免無痕視窗。
按 H 後選「更多設定」→「存檔與旅程」。換裝置或更換檔案前，先在城內或清場後匯出備份。
戰鬥中可選「匯出戰況」。若只顯示「備份出發點」，該檔會從本區出發前繼續。
在相同檔位選「載入」並確認，回城後按 Enter 接續。配搭合計超過上限時可以選擇優先保留哪一邊。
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
5. 隊友用 WASD 移動，J 攻擊，空白鍵翻滾，K 出招。也可用畫面上的搖桿和按鈕。
6. 按 Ctrl + C 結束服務。請勿設定公網轉發，請勿在公共 Wi-Fi 開放房間。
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

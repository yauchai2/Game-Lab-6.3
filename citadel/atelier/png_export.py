"""Keep render data, colour management and alpha, skip authoring metadata."""
from pathlib import Path
import zlib

def strip_stamps(file):
    data = Path(file).read_bytes()
    assert data.startswith(b'\x89PNG\r\n\x1a\n')
    packed=bytearray(data[:8])
    offset=8
    while offset<len(data):
        length=int.from_bytes(data[offset:offset+4],'big')
        kind=data[offset+4:offset+8]
        end=offset+12+length
        assert end<=len(data) and zlib.crc32(data[offset+4:end-4])==int.from_bytes(data[end-4:end],'big')
        if kind not in (b'tEXt',b'zTXt',b'iTXt',b'eXIf'):
            packed.extend(data[offset:end])
        offset=end
    assert kind==b'IEND'
    if packed!=data:Path(file).write_bytes(packed)


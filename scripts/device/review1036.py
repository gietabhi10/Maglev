import subprocess, time, re, xml.etree.ElementTree as ET
from urllib.parse import quote
from pathlib import Path
pkg='com.maglev.pr'
def adb(*args):
    return subprocess.check_output(['adb',*map(str,args)],timeout=25)
def sh(*args):
    return adb('shell',*args).decode().strip()
def snap(name):
    time.sleep(1)
    Path('shots/'+name+'.png').write_bytes(adb('exec-out','screencap','-p'))
def ui():
    if 'dumped' not in sh('uiautomator','dump','/sdcard/screen.xml'): return []
    root=ET.fromstring(adb('exec-out','cat','/sdcard/screen.xml'))
    return [n.attrib for n in root.iter('node')]
def tap(n):
    x,y,u,v=map(int,re.findall(r'\d+',n['bounds']))
    sh('input','tap',(x+u)//2,(y+v)//2)
    time.sleep(.7)
def label(n):
    return n['content-desc'] or n['text']
def find(text,scroll=False,last=False):
    for i in range(5):
        nodes=ui()
        found=[n for n in nodes if label(n)==text or label(n).startswith(text+',')]
        if found: return found[-1 if last else 0]
        if scroll: sh('input swipe 550 1700 550 560 450')
        time.sleep(1)
    raise Exception((text,[label(n) for n in nodes if label(n)]))
def route(path):
    print(sh('am','start','-W','-a','android.intent.action.VIEW','-d','maglev://'+path,'-p',pkg))
    time.sleep(3)
def browse(url):
    route('browser?url='+quote(url,safe=''))
    snap('arrived')
    find('Username')
def privacy():
    route('settings/browser-privacy')
def test():
    sh('settings put global animator_duration_scale 0')
    sh('monkey','-p',pkg,'1')
    time.sleep(6)
    sh('input tap 540 2150')
    time.sleep(3)
    snap('home')
    browse('https://httpbingo.org/basic-auth/demo/demo')
    snap('prompt')
    tap(find('Save sign-in',last=True))
    snap('switch')
    fields=[n for n in ui() if 'EditText' in n['class']]
    assert len(fields)==2
    for field in fields:
        tap(field)
        sh('input text demo')
        time.sleep(.6)
    if 'mInputShown=true' in sh('dumpsys input_method'): sh('input keyevent BACK')
    snap('save')
    tap(find('Sign in',last=True))
    time.sleep(5)
    snap('result')
    privacy()
    snap('privacy')
    tap(find('Saved sign-ins',True))
    snap('list')
    tap(find('https://httpbingo.org'))
    snap('edit')
    tap(find('Cancel'))
    tap(find('Close'))
    sh('input swipe 500 600 500 1900 400')
    tap(find('Private browsing',last=True))
    snap('private-setting')
    browse('https://the-internet.herokuapp.com/basic_auth')
    snap('private')
    tap(find('Cancel'))
    route('settings/browser-more')
    tap(find('Use https when possible',True,True))
    browse('http://httpbingo.org/basic-auth/demo/demo')
    snap('http')
try: test()
finally:
    snap('last')
    Path('shots/last.xml').write_bytes(adb('exec-out','cat','/sdcard/screen.xml'))

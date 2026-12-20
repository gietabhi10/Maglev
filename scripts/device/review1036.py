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
        if any("isn't responding" in label(n) for n in nodes):
            tap(next(n for n in nodes if label(n)=='Wait'))
            continue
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
    time.sleep(12)
    sh('input tap 540 2150')
    time.sleep(3)
    snap('home')
    for setting,title,url,name in [
        ('browser-more','Use https when possible','http://httpbingo.org/basic-auth/demo/demo','http'),
        ('browser-privacy','Private browsing','https://the-internet.herokuapp.com/basic_auth','private')]:
        try:
            sh('am force-stop '+pkg)
            route('settings/'+setting)
            snap(name+'-before')
            toggle=find(title,True,True)
            print(toggle)
            y=list(map(int,re.findall(r'\d+',toggle['bounds'])))
            sh('input tap 931 '+str((y[1]+y[3])//2))
            time.sleep(2)
            snap(name+'-setting')
            browse(url)
            snap(name)
            print([label(n) for n in ui() if label(n)])
        except Exception as e:
            print('Problem',e)
            snap(name+'-error')
    assert all(Path('shots/'+name+'.png').exists() for name in ['http','private'])
try: test()
finally:
    snap('last')
    Path('shots/last.xml').write_bytes(adb('exec-out','cat','/sdcard/screen.xml'))

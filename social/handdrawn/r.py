import os,sys,subprocess,http.server,threading,base64
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('PORT',8155))),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
def run(times,cb):
    with sync_playwright() as p:
        b=p.chromium.launch();g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://127.0.0.1:'+os.environ.get('PORT','8155')+'/'+os.environ.get('PAGE','index.html'));g.evaluate('ready')
        for t in times:cb(t,base64.b64decode(g.evaluate("t=>{draw(t);return document.getElementById('c').toDataURL('image/jpeg',.95).split(',')[1]}",t)))
if sys.argv[1]=='test':
    from PIL import Image;import io
    ts=[float(x) for x in sys.argv[2:]];S=Image.new('RGB',(5*400,((len(ts)+4)//5)*712));n=[0]
    def cb(t,d):S.paste(Image.open(io.BytesIO(d)).resize((400,711)),((n[0]%5)*400,(n[0]//5)*712));n[0]+=1
    run(ts,cb);S.save('/home/claude/mem/t.png')
else:
    a,z=int(sys.argv[2]),int(sys.argv[3]);out=open(sys.argv[1],'wb')
    run([.9+i/25 for i in range(a,z)],lambda t,d:out.write(d));out.close()

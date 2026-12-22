"""Render a 60 s, 24 fps film from game assets. Usage: python film/render.py --preview, or python film/render.py"""
import argparse,base64,io,os,shutil,subprocess,tempfile,time,wave,re
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
FF=shutil.which('ffmpeg') or r'D:\ComfyUIV9.5\ComfyUI-V9.5\python\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe'
FPS=24
SAMPLES=[2.2,4,5.05,5.43,6.34,7.42,8.67,9.79,10.56,11.65,12.24,13.56,14.57,15.34,16.26,17.59,18.53,19.31,20.09,20.51,21.23,21.96,22.74,23.56,24.13,25.84,26.32,27.14,28.34,28.82,29.394,30.66,31.776,32.68,34.29,34.85,35.64,36.76,38.37,39.79,41.37,42.59,44.28,44.81,45.61,46.29,46.69,47.49,47.97,48.2,48.53,49.22,49.788,50.04,50.46,50.89,51.24,52.48,52.83,53.25,53.53,54.04,55.125,57.77]
def uri(path,mime):return 'data:image/'+mime+';base64,'+base64.b64encode((ROOT/'art'/path).read_bytes()).decode()
def sheet(out,indices,cols=4,width=416):
    h=width*9//16; board=Image.new('RGB',(cols*width,((len(indices)+cols-1)//cols)*h),'#16222a');draw=ImageDraw.Draw(board)
    for i,n in enumerate(indices):
        x,y=i%cols*width,i//cols*h
        with Image.open(out/f'{n:05}.jpg') as im:board.paste(im.resize((width,h),Image.Resampling.LANCZOS),(x,y))
        draw.rectangle((x,y+h-19,x+53,y+h),fill='#111315');draw.text((x+4,y+h-17),f'{n/FPS:.2f}',fill='white')
    board.save(out/f'sheet{indices[0]}.jpg',quality=94)
def sound(page,out):
    game=(ROOT/'game'/'sound.js').read_text(encoding='utf-8').split('function transport(action)')[0]
    game=re.sub(r'const unit = .*?;', 'const unit = .3125;',game).replace('const t = ctx.currentTime + .006,','const t = cueTime,')
    page.add_script_tag(content=game+(HERE/'score.js').read_text(encoding='utf-8'))
    count=page.evaluate('score()'); print('PCM',count,flush=True)
    with wave.open(str(out/'score.wav'),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(48000)
        for i in range(0,count,262144):f.writeframesraw(base64.b64decode(page.evaluate('i=>waveChunk(i)',i)))
def encode(out,share=False):
    path=ROOT/('冬至饺子铺-宣传片分享版.mp4' if share else '冬至饺子铺-游戏宣传片.mp4')
    rate=['-crf','22','-preset','medium','-maxrate','7800k','-bufsize','13000k'] if share else ['-crf','17','-preset','medium']
    subprocess.run([FF,'-y','-hide_banner','-loglevel','error','-stats','-stats_period','6','-framerate',str(FPS),'-i',str(out/'%05d.jpg'),'-i',str(out/'score.wav'),'-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264',*rate,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=冬至饺子铺 · 游戏宣传片','-t','60',str(path)],check=True)
    if (out/'poster.jpg').exists():shutil.copyfile(out/'poster.jpg',ROOT/'冬至饺子铺-宣传片封面.jpg')
    print(path,path.stat().st_size)
def main():
    p=argparse.ArgumentParser();p.add_argument('--preview',action='store_true');p.add_argument('--cache',type=Path);p.add_argument('--shots',nargs='*',type=float);p.add_argument('--only',choices=['video','sound','encode','share']);p.add_argument('--from-frame',type=int,default=0);p.add_argument('--until-frame',type=int,default=1439)
    a=p.parse_args();out=a.cache or Path(tempfile.mkdtemp(prefix='dzfilm-'));out.mkdir(exist_ok=True,parents=True);print(out,flush=True)
    if a.only in ('encode','share'):return encode(out,a.only=='share')
    width=960 if a.preview else 1920
    ids=sorted(set(round(t*24) for t in (a.shots or SAMPLES))) if a.preview else list(range(a.from_frame,a.until_frame+1))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--disable-background-timer-throttling','--force_high_performance_gpu'])
        page=browser.new_page(viewport={'width':width,'height':width*9//16});page.on('pageerror',lambda e:print('PageError',e,flush=True));page.on('console',lambda m:print('Console',m.text[:400],flush=True) if m.type=='error' else None)
        page.goto((HERE/'studio.html').as_uri());start=time.monotonic()
        if a.only!='sound':
            print(page.evaluate('a=>setup(a)',[uri('winter.webp','webp'),uri('lantern.svg','svg+xml')]),flush=True)
            last=-1
            for j,n in enumerate(ids):
                jpg=page.evaluate('([prev,n])=>{for(let k=prev+1;k<n;++k)frame(k,true);return frame(n)}',[last,n]);last=n
                (out/f'{n:05}.jpg').write_bytes(base64.b64decode(jpg))
                if j%96==0 or j==len(ids)-1:print(f'{j+1} / {len(ids)} frames {time.monotonic()-start:.1f}s',flush=True)
                if a.preview and (j+1)%16==0:sheet(out,ids[j-15:j+1])
            if last>1360:(out/'poster.jpg').write_bytes(base64.b64decode(page.evaluate('poster()')))
            if a.preview and len(ids)%16:sheet(out,ids[-(len(ids)%16):])
        if not a.preview and a.only!='video':sound(page,out)
        browser.close()
    if not a.preview and not a.only:encode(out)
if __name__=='__main__':main()

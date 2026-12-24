# Claude artifact paketi. Önce: npx vite build --config araclar/artifact/vite.config.mjs, sonra: python -X utf8 araclar/artifact/hazirla.py
# Sonuç tmp/y altındadır. Artifact'in kuralları: gömülü (data:) veriye fetch yok, .bin herkese açık bağlantıda verilmez,
# bir çağrıda en çok 256 dosya. Sesler ada göre sıralanıp numaralanır; ses eklenince numaralar kayar, hepsi yeniden yüklenir.
import os,shutil,json,base64
A='tmp/artifact';Y='tmp/y';shutil.rmtree(Y,ignore_errors=True);os.makedirs(Y+'/s')
js=open(A+'/oyun.js',encoding='utf-8').read()
for i,f in enumerate(sorted(os.listdir(A+'/ses')),1):
    assert js.count('ses/'+f)==1,f
    js=js.replace('ses/'+f,f's/{i}.mp3');shutil.copy(f'{A}/ses/{f}',f'{Y}/s/{i}.mp3')
open(Y+'/oyun.js','w',encoding='utf-8',newline='').write(js)
for f in os.listdir(A):
    if f=='index.html' or f.endswith('.jpg'):shutil.copy(f'{A}/{f}',f'{Y}/{f}')
d=json.load(open(A+'/volumes.json',encoding='utf-8'));json.dump({'veri':d['buffers'][0].pop('uri').split(',',1)[1]},open(Y+'/kitap.json','w'))
for i,im in enumerate(d['images'],1):
    open(f'{Y}/kitap-{i}.jpg','wb').write(base64.b64decode(im['uri'].split(',',1)[1]));im['uri']=f'kitap-{i}.jpg'
json.dump(d,open(Y+'/volumes.json','w',encoding='utf-8'),ensure_ascii=False);print(sum(len(f) for _,_,f in os.walk(Y)),'dosya')

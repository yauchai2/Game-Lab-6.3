// Generate the reference right from the data used by the game. No DOM required.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const realm=vm.createContext({})
const source=name=>fs.readFileSync(path.join(__dirname,['rules','gems','stars','craft'].includes(name)?'common':'',name+'.js'),'utf8')
const definitions=['../items','rules','gems','guild','vocations','relics','voyage','stars','trail','craft','patterns','workshop','resonance','schools']
const init='const db=Object.fromEntries(catalog.items.map(i=>[i.id,i]));'
const script=[source(definitions.shift()),init,...definitions.map(source),
 `resetBag(undefined,false)
 ;({Schools,Resonance,db,books,cuts,paths,workshopCatalogue,jobs,guild,ownerOf,usableRule,sky,trails,boons,cutDescription,statLine,stats,equipmentText,make,mask,costOf,costRules})`].join('\n;\n')
const {Schools,Resonance,db,books,cuts,paths,workshopCatalogue,jobs,guild,ownerOf,usableRule,sky,trails,boons,cutDescription,statLine,stats,equipmentText,make,mask,costOf,costRules}=vm.runInContext(script,realm)
const lines=[]
function table(head,rows){
 const row=values=>'| '+values.map(value=>String(value).replaceAll('|','／')).join(' | ')+' |'
 lines.push(row(head),row(head.map(()=>'---')),...rows.map(row),'')
}
const title=id=>id+' '+db[id].name
const name=id=>db[id].name
const list=s=>s.split(' ').map(name).join('、')
const ruleCount=books.reduce((n,b)=>n+b.rules.length,0)
const headings={G:'技能',S:'共邊輔助',W:'武器',A:'防具',R:'飾物',H:'家書信物',C:'補給',M:'素材'}
const add=(...s)=>lines.push(...s,'')
const owners=ks=>ks.length===jobs.length?'全職業':ks.map(k=>guild[k].name).join('、')
add('# FARBOUND 五境圖鑑','',
 '[返回玩法手冊](Wanderers.md)　｜　[互動圖鑑](Wanderers-Codex.html)　｜　[開啟FARBOUND](Wanderers.html)','',
 '共 '+Object.keys(db).length+' 款物品、'+ruleCount+' 條合成與改造規則、25 條職業路線及 '+Object.keys(paths).length+' 種共邊效果。這份圖鑑由遊戲規則產生。實際數值會隨位置、階級、天賦及祝福變化。')
add('## 冒險公會','','在主城按 Y 到公會換職，選定武器方向後可直接進入試裝工坊。各職業分開保存五章的進度。背包擴充、天賦和信件全隊共用。')
table(['職業','專屬機制','三個起始技能方向','職業招式 Q、E、F'],jobs.map(k=>{const g=guild[k];return [g.name,g.trait+'　'+g.talent,g.signature.map(name).join('、'),g.utility.join('、')]}))
add('奧義共需五格能量。每次技能首次造成傷害、蓄力主攻命中或翻滾閃出預警圈時獲得一格，精準格擋可得兩格。按 R、右搖桿或點頭像施放。鑲上天河後，奧義和職業效果會由四段隕石取代。')
table(['職業','奧義','效果'],jobs.map(k=>[guild[k].name,guild[k].finisher,guild[k].technique]))
add('各流派均可借用基礎武器。放進背包後，該方向最強的一件提供完整主攻加成。其他同職武器提供 35% 主攻加成，共邊效果完整保留。')
table(['職業','方向','可主手裝備','手動攻擊特色'],jobs.flatMap(k=>guild[k].kit.map(b=>[guild[k].name,b.name,b.items.map(title).join('、'),b.desc])))
add('## 五境旅程','',
 '主線依次有 4、6、8、8、10 區。清場後取走一件戰利品，留到當趟冒險結束。首次通關可把永久收藏與信物帶回城。第二章起可以重走已完成章節的四區短途。第五章後可在旅圖選十二區遠征或五境大航路。','',
 '城內按 J 可讀家書及查看未完成的郵戳，按 M 開旅圖。每件信物佔一個飾品名額，帶進背包再靠近武器或技能。')
add('## 旅裝與回信','',
 '清場後，選 1 至 4 看變化。按 K 試招，再決定要拾取哪一件。按 Enter 收下。只要還沒出發到下一區，就能撤回選擇。','',
 '第一章後，到旅裝店打開配搭。每一種武器可記住三套，含流派、位置和預鑲。寶石和裝備出發時都要放得下。回城強化後，舊配搭會使用收藏中的最新強化。','',
 '城裡的小郵差會收起每一張郵戳。點選缺少的郵戳就能查看路線，從旅圖出發。第一至第四章完成後，各有一座外島準備了野餐禮物。','',
 '第二至第五章的最終戰區，完成當地委託後，首領第二階段會有一次回信機會。翻滾穿過信封打斷這一招。隊友也能回信。','',
 '一般大航路和無盡回程中，送達後可在下一區翻滾取信。同行共用一封。逆風郵鯨有自己的回信規則。')
add('## 職業路線','', '每個職業有五條路線。表中列出與招式相配的寶石，效果依手上的武器與實際配置而定。')
add('指定的質變寶石要鑲好，輔助寶石則放進背包。兩者齊備後，每三次主攻命中觸發一次共鳴。','')
table(['職業','路線','觸發與變化','質變','輔助','共鳴'],jobs.flatMap(k=>Schools.list[k].map(([n,e,t,s],i)=>[guild[k].name,n,e,title(t),title(s),Resonance.book[k][i].join(' · ')])))
add('## 質變寶石與配方（'+Object.keys(cuts).length+'）','',
 '兩顆單效輔助寶石共邊，再消耗 2 份魔晶砂。完成後將成品拖到合適的技能、武器、防具或飾物上。散放的質變寶石佔一格，鑲入後不另佔格。')
table(['質變','兩件原料','可鑲嵌位置','改變的動作'],Object.entries(cuts).map(([id,c])=>[title(id),name(c[6])+' ＋ '+name(c[7]),cutDescription(id),c[2]]))
add('## 共邊流派（'+Object.keys(paths).length+'）','',
 '每種流派需要一件對應的上陣技能和一件列出的裝備，兩者共用至少一條格邊。同一流派只啟動一次。')
table(['流派','技能標籤','裝備任選一件','戰鬥條件與效果'],Object.values(paths).map(([n,t,e,d])=>[n,t,list(e),d]))
add('## 工房試配路線','',
 '按 T 選「試配」可借用整套配置。兩招若已融合會在手法列註明名稱，括號內是已鑲的質變。下表以左上角定位，A1 是背包左上第一格。角度是從圖鑑原方向順時針旋轉的度數。')
const coord=(x,y)=>String.fromCharCode(65+x)+(y+1)
const placement=([id,x,y,gem,r])=>coord(x,y)+' '+name(id)+(r?' ↻'+90*r+'°':'')+(gem?'（'+name(gem)+'）':'')
table(['職業與方向','流派','首兩招','其他拼圖','備用拼圖','試戰手法'],Object.entries(workshopCatalogue()).map(([id,v])=>[
 guild[v.role].name+' · '+guild[v.role].kit[v.stance].name,'['+paths[v.key][0]+'](Wanderers-Codex.html#path/'+id+')',v.list.slice(0,2).map(placement).join(' ＋ '),v.list.slice(2).map(placement).join('、'),name(v.reserve),v.hint
]))
for(const b of books.slice(0,4)){
 const intro={
  skill:'兩個技能共邊，花 1 份虹晶簇建立連結。兩塊拼圖會留在棋盤上。分開後連結暫停，重新共邊即生效。拆開時退還虹晶簇。',
  gear:'兩件裝備共邊，先取下質變寶石。指定配方繼承原料中較高的階級。下表列出一階成品數值。成品會優先放回棋盤，放不下時改用暫存。',
  support:'兩顆單效輔助共邊，另花 2 份魔晶砂。成品只佔一格，兩個效果分別檢查相鄰技能的標籤，同名效果不重複。',
  material:'素材存放在合成表，不佔格。魔晶砂每波一份，虹晶簇每三波一份，露草在奇數波取得，金線軸在第 2、6、10 波及其後每四波取得。'
 }
 add('## '+b.title+'配方（'+b.rules.length+'）','',intro[b.type])
 const special={level:'兩件同款同級裝備',sew:'防具 ＋ 金線軸 × 1',infuse:'技能 ＋ 魔晶砂 × 3',brew:'露草 × 2'}
 table(['成品／操作','適用職業','原料','效果'],b.rules.map(r=>[r.name,owners(jobs.filter(k=>usableRule(r,k))),special[r.key]||name(r.a)+' ＋ '+name(r.b),r.effect]))
}
add('## 旅團天賦與試煉','',
 '每開通一片背包擴充區，永久增加五格。主城廣場噴泉可為你指路，五封信換一張擴充券，擴充已足夠時改得三點天賦點。不花擴充券或天賦點也可以完成對應試煉開通。再挑戰只會更新最佳時間。')
table(['區域','新增格子','試煉開放','規則','時限'],Object.entries(trails).map(([k,t])=>[sky[k][0],sky[k][4],t.lock?'通過第 '+t.lock+' 波':'開局',t.name+' · '+t.rule,t.time+' 秒']))
table(['進階天賦','先點亮','效果'],Object.values(sky).filter(t=>t[5]).map(t=>[t[0],sky[t[5]][0],t[4]]))
add('## 首領祝福','', '擊敗途中首領後，從抽出的祝福中選一項。效果持續至這局冒險結束。')
table(['祝福','效果'],Object.values(boons).map(([n,,e])=>[n,e]))
add('## 基礎物品','',
 '佔格圖以斜線換行，■ 佔格，· 為其他物品可以使用的空格。這裡列出一般掉落的初始朝向。開局部分物品採用戰場參考圖的方向和格形，例如斜放的晨曦長劍、三格雷弧和方形飛翼靴。素材直接進入材料庫。')
for(const [group,h] of Object.entries(headings)){
 const ids=Object.keys(db).filter(id=>group===id[0]).sort()
 add('### '+h+'（'+ids.length+'）')
 const header=['物品','適用職業','格形','標籤','一階效果']
 if(group==='G')header.push('基礎冷卻')
 table(header,ids.map(id=>{
  const i=make(id),d=db[id]
  const row=[title(id),owners(ownerOf(id)),group==='M'?'材料庫':mask(i).join('/').replaceAll('1','■').replaceAll('0','·'),d.tags.join('、'),group==='H'?d.effect:equipmentText(i)||d.effect||'']
  if(group==='G')row.push(d.stats.c+' 秒')
  return row
 }))
}
const out=lines.join('\n')
if(/undefined|NaN/.test(out))throw Error('Incomplete catalogue')
fs.writeFileSync(process.argv[2]||path.join(__dirname,'../Wanderers-Recipes.md'),out)
console.log('Generated',Object.keys(db).length,'items and',ruleCount,'rules')

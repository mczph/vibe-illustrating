// Original parameter sets. This registry also supplies the studio and swatch generator.
const collection=[
 ['草图与线稿',[
  ['pencil','石墨铅笔','轻铺结构、试线',6],
  ['blue','蓝铅草稿','松散小稿，搭配浅蓝色',9,{hardness:.58,flow:.23,jitter:.24,grain:.55,pressure:[.22,.84,.68,.27]}],
  ['ink','压感墨线','粗细连续的外轮廓',10],
  ['gpen','弹性 G 笔','加强转折，尖锋收尾',14,{hardness:1,flow:.94,spacing:.065,pressure:[.05,.42,.92,1,.5,.19,.01]}],
  ['fineliner','针管笔','等宽描线与小配件',4,{hardness:1,flow:1,spacing:.09}],
  ['lash','睫毛笔','睫根落重，向外提锋',15,{hardness:.98,flow:.93,pressure:[1,.87,.48,.2,.06,.01],spacing:.06}],
  ['nib','斜切笔','装饰线与扁笔转折',22,{tip:'chisel',follow:false,angle:-.67,aspect:.32,spacing:.04,pressure:[.3,.96,1,.78,.12]}]
 ]],
 ['铺色与材质',[
  ['flat','硬边平涂','不透明底色',42],
  ['marker','扁头马克笔','均匀的半透明色带',42,{tip:'chisel',aspect:.7,angle:.28,spacing:.1,flow:.32,hardness:.88}],
  ['skin','肤色柔笔','腮红、关节与颧骨转面',75],
  ['air','柔边喷枪','大面积色温与环境光',100],
  ['silk','缎面笔','衣料受光转折',50],
  ['fold','褶皱暗部','一头清晰，向拉力方向散开',56,{pressure:[.04,.72,1,.83,.35,.06],hardness:[.96,.81,.44,.1,0],flow:[.64,.51,.25,.09],aspect:.58}],
  ['gouache','水粉排笔','块面铺色与干湿过渡',50,{tip:'comb',aspect:.85,grain:.22,spacing:.074,flow:.82,pressure:[.65,1,.94,.81,.6]}],
  ['chalk','粉彩颗粒','纸感、岩石和布面细纹',43,{tip:'dust',grain:.38,jitter:.38,flow:.8,spacing:.08,pressure:[.38,.95,.85,.56]}],
  ['dry','干刷','画出断续的边缘',32]
 ]],
 ['发丝与混色',[
  ['hair','单根发丝','飞发和透光细线',9],
  ['bundle','发束排线','随走向成束分叉的细发',38,{tip:'comb',pressure:[.07,.91,1,.7,.32,.01],flow:.66,hardness:.84,aspect:.97,spacing:.045}],
  ['sheen','发带亮面','连续而有留白的反光',52,{tip:'comb',hardness:.35,flow:.27,pressure:[.05,.52,1,.45,.08],aspect:.64,spacing:.09}],
  ['wash','湿色罩染','低流量，叠出柔和过渡',74,{hardness:.36,flow:.096,mix:.44,aspect:.87,pressure:[.54,.9,1,.63]}],
  ['blend','本色混合','将前景色与当前图层混合',40],
  ['drag','拖色笔','从已着色区域起笔，顺势拉开颜色',56,{hardness:.26,flow:.38,mix:1,carry:.88,spacing:.075}],
  ['eraser','橡皮','移除当前层笔迹',32],
  ['lift','柔边提色','逐步擦淡边缘和高光',72,{hardness:.08,flow:.15,mode:'destination-out'}]
 ]],
 ['气氛与点缀',[
  ['glow','柔光','滤色叠亮',68],
  ['spark','四芒星','金属反光与眼中星点',32,{tip:'spark',aspect:.68,spacing:1.7,scatter:1.4,sizeJitter:.58,angle:1.57,follow:false,spin:.06}],
  ['petal','花瓣','随风飘落的花瓣',37,{tip:'petal',spacing:1.16,scatter:2.5,spin:.92,sizeJitter:.61,grain:.19,tone:.11}],
  ['leaf','叶簇','远景枝叶层次',48,{tip:'leaf',spacing:.38,scatter:1.32,spin:.69,sizeJitter:.62,grain:.23,tone:.22}],
  ['bokeh','散景光斑','景深与低对比光圈',58,{hardness:.74,flow:.4,grain:.6,spacing:1.08,scatter:2.26,sizeJitter:.7,mode:'screen'}],
  ['dust','星尘','带明暗与尺寸变化的微粒',47,{tip:'dust',spacing:.58,scatter:1.6,grain:.35,sizeJitter:.52,flow:.93,mode:'screen'}]
 ]]
]
const entries=collection.flatMap(([,group])=>group)
const catalog=Object.fromEntries(entries.map(([id,name,usage,size])=>[id,{name,usage,size}]))
const extra=Object.fromEntries(entries.filter(row=>row[4]).map(([id,,,,brush])=>[id,brush]))
module.exports={collection,catalog,extra}

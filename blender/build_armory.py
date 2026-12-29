"""Original fictional Blackout District view-models; authored in Blender 4.3.
Run: blender --background --python build_armory.py -- [output_dir]
All dimensions are game units; the models are visual-only.
"""
import bpy, bmesh, math, colorsys, pathlib, sys, json, struct
from mathutils import Vector, Matrix
OUT=pathlib.Path(sys.argv[sys.argv.index("--")+1] if "--" in sys.argv and len(sys.argv)>sys.argv.index("--")+1 else ".").resolve()
CLI=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
ONLY=CLI[2] if len(CLI)==3 and CLI[1]=="--only" else None
if len(CLI)>1 and not ONLY:
 raise ValueError("Usage: build_armory.py -- <output_dir> [--only <weapon>]")
(OUT/"glb").mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene

def mat(name, color, metal=.0, rough=.4, emission=0):
 m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*color,1)
 p.inputs["Metallic"].default_value=metal;p.inputs["Roughness"].default_value=rough
 if emission:
  p.inputs["Emission Color"].default_value=(*color,1);p.inputs["Emission Strength"].default_value=emission
 m.diffuse_color=(*color,1)
 return m
graphite=mat("Carbon graphite",(.105,.133,.169),.48,.34)
titanium=mat("Dove titanium",(.39,.47,.54),.57,.36)
ink=mat("Obsidian elastomer",(.038,.049,.063),.13,.55)
chrome=mat("Ceramic steel",(.57,.64,.72),.57,.27)
orange=mat("Industrial ceramic",(.69,.233,.05),.24,.43)
C={
 "pistol":("Kite",.47,(.34,1,.66),(.17,.235,.19)),
 "ar":("Vanguard",.91,(.66,.86,.99),(.28,.332,.39)),
 "laser":("Solaris",.95,(.34,1,.98),(.09,.237,.25)),
 "scatter":("Breacher",1.01,(1,.48,.17),(.32,.19,.127)),
 "smg":("Volt",.67,(.56,1,.26),(.205,.29,.15)),
 "rail":("Longsight",1.16,(.74,.30,1),(.227,.179,.298)),
}
parts=[]
def game(v):
 x,y,z=v;return (x,-z,y)
def bev(o, width):
 if width > .0031:
  b=o.modifiers.new("Foundry edge accents","BEVEL");b.width=width;b.segments=1
  b.limit_method='ANGLE'
  w=o.modifiers.new("Weighted planar normals","WEIGHTED_NORMAL");w.keep_sharp=True
  bpy.context.view_layer.objects.active=o
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
 return o
def finish(o,n,m,width):
 o.name=n;o.data.materials.append(m);parts.append(o);return bev(o,width)
def profile(n,f,w,m,b=.008,x=0):
 # f points are (distance forward, height) pairs.
 vs=[(x+s*w/2,k,y) for s in (-1,1) for k,y in f];k=len(f)
 faces=[tuple(range(k)),tuple(reversed(range(k,k*2)))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(vs,[],faces);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 o=bpy.data.objects.new(n,mesh);S.collection.objects.link(o)
 return finish(o,n,m,b)
def bar(n,f,h,w,d,t,m,x=0,b=.004):
 return profile(n,[(f-d/2,h-t/2),(f+d/2,h-t/2),(f+d/2,h+t/2),(f-d/2,h+t/2)],w,m,b,x)
def disk(n,f,h,x,r,d,m,axis='f', N=10):
 rotation=(math.pi/2,0,0) if axis=='f' else (0,math.pi/2,0)
 bpy.ops.mesh.primitive_cylinder_add(vertices=N, radius=r, depth=d, location=(x,f,h),rotation=rotation)
 o=bpy.context.object
 return finish(o,n,m,min(.005,d*.12))
def engrave(f,h,text,m,side):
 curve=bpy.data.curves.new("Marking","FONT");curve.body=text;curve.size=.022
 curve.align_y='CENTER';curve.materials.append(m)
 o=bpy.data.objects.new("Serial "+text,curve);S.collection.objects.link(o);o.location=(side,f,h)
 # Tangents along forward and up, normal toward outer side. Text stamped on +X only.
 o.rotation_euler=(math.pi/2,0,math.pi/2)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH')
 parts.append(o)
def cant(o,angle):
 center=sum((Vector(v.co) for v in o.data.vertices),Vector())/len(o.data.vertices)
 o.data.transform(Matrix.Translation(-center));o.location=center;o.rotation_euler.x=angle

def grip(scale=1):
 profile("Ergonomic game silhouette",[(-.099,.015),(.065,.005),(.046,-.11),(-.009,-.288*scale),(-.155,-.276*scale),(-.168,-.235*scale)],.133*scale,ink,.012)
 for i in range(4):
  h=-.083-i*.047*scale
  for sign in (-1,1):
   b=bar("Grip knurl",-.054-i*.010,h,.010,.084,.012,graphite,sign*.065*scale,b=.002)
   cant(b,-.14)
def tail(f=.19, offset=0):
 profile("Folding stylized shoulder piece",[(-f,.108+offset),(-.046,.119+offset),(.021,.082+offset),(-.043,.005+offset),(-f+.014,-.034+offset),(-f-.023,-.018+offset)],.128,titanium)
 bar("Shoulder cushion",-f-.015,.037+offset,.166,.051,.158,ink,b=.008)
def receiver(length,m,front=.59):
 e=length*front
 profile("Receiver outer plate",[(-.119,.019),(-.107,.139),(-.036,.190),(e*.68,.190),(e,.136),(e-.011,.014),(e*.59,-.027),(-.067,-.034)],.211,m,.013)
 profile("Inset lower plate",[(-.115,.027),(e,.027),(e-.025,-.043),(.32*e,-.056),(-.091,-.032)],.177,graphite)
def toprail(start,end, stripe):
 bar("Rail base",(start+end)/2,.193,.092,end-start,.031,graphite,b=.003)
 for i in range(5):
  f=start+(end-start)*(i+.46)/5
  bar("Inset joint",f,.213,.109,(end-start)*.13,.017,titanium,b=.002)
 bar("Acquisition stud",end,.238,.048,.063,.040,ink,b=.005)
 bar("Signal pip",end,.262,.022,.037,.012,stripe,b=.001)
def vents(low,high,n,y,plate,glint):
 for side in (-1,1):
  for i in range(n):
   f=low+(high-low)*i/max(1,n-1)
   o=bar("Recessed gill",f,y,.018,.027,.068,ink,side*plate,b=.003);cant(o,.31)
   o=bar("Coolant status",f-.002,y+.009,.008,.009,.045,glint,side*(plate+.011),b=.001);cant(o,.31)
def bolts(fwd,heights,wide=.109):
 for side in (-1,1):
  for f,h in zip(fwd,heights):
   disk("Panel rivet",f,h,side*wide,.009,.012,chrome,"x",8)
def muzzle(f,h,r=.049,scale=1):
 disk("Dark cowl coupling",f-.034*scale,h,0,r*.75,.069*scale,ink)
 disk("Faceted end plate",f,h,0,r,.071*scale,graphite)
 disk("Silhouette rim",f+.037*scale,h,0,r*.85,.012*scale,chrome)
 disk("Dark end face",f+.045*scale,h,0,r*.61,.009*scale,ink)

V={
 "pistol2":("Moth","pistol",1), "pistol3":("Zipline","pistol",2), "pistol4":("Watchman","pistol",3), "pistol5":("Nightjar","pistol",4),
 "scar":("Iron Scar","ar",1), "ar3":("Threadline","ar",2), "ar4":("Watchtower","ar",3),
 "smg2":("Spark-7","smg",1), "smg3":("Bulwark","smg",2), "smg4":("Quicksilver","smg",3), "smg5":("Vitalsign","smg",4),
 "scatter2":("Double Echo","scatter",1), "scatter3":("Downpour","scatter",2), "scatter4":("Tailwind","scatter",3), "scatter5":("Singlepoint","scatter",4),
 "rail2":("Afterimage","rail",1), "rail3":("Monolith","rail",2),
 "gl":("Bouncehouse","gl",1), "gl2":("Cloudburst","gl",2), "rpg":("Lamplight","rpg",3), "rpg2":("Aftershock","rpg",4)
}
for i,(key,(title,family,n)) in enumerate(V.items()):
 color=colorsys.hsv_to_rgb((i*.117+.045)%1,.68,1)
 C[key]=(title,C.get(family,(None,1.06))[1],color,tuple(.12+c*.24 for c in color))

# Each skin has a dominant enamel plus a contrasting luminous identity.
PALETTE={
 "pistol":(.045,.58,.38),"ar":(.075,.30,.83),"laser":(.03,.66,.64),
 "scatter":(.94,.22,.042),"smg":(.48,.73,.044),"rail":(.39,.09,.70),
 "pistol2":(.88,.47,.06),"pistol3":(.82,.10,.42),"pistol4":(.34,.50,.72),"pistol5":(.23,.08,.55),
 "scar":(.82,.075,.085),"ar3":(.075,.67,.71),"ar4":(.89,.61,.09),
 "smg2":(.16,.69,.93),"smg3":(.87,.47,.045),"smg4":(.60,.10,.69),"smg5":(.075,.72,.35),
 "scatter2":(.77,.055,.16),"scatter3":(.18,.44,.89),"scatter4":(.085,.72,.67),"scatter5":(.84,.54,.08),
 "rail2":(.76,.14,.63),"rail3":(.46,.16,.92),"gl":(.89,.35,.055),"gl2":(.08,.58,.90),
 "rpg":(.91,.58,.08),"rpg2":(.85,.085,.29)
}

def shape(key):
 title,L,col,coat=C[key]
 _,kind,n=V.get(key,(title,key,0))
 pigment=PALETTE[key]
 m=mat(title+" enamel",pigment,.16,.39,.085)
 bright=mat(title+" satin color",tuple(min(1,c*.78+.16) for c in pigment),.25,.30,.09)
 shadow=mat(title+" deep enamel",tuple(c*.32+.025 for c in pigment),.22,.44)
 def shoulder(f,y1,y2,length):
  for x in (-.114,.114):
   profile("Swept inset",[(f,y1),(f+length*.21,y2),(f+length,y2-.013),(f+length*.79,y1)],.021,bright,.003,x)

 a=mat(title+" energized inlay",col,.23,.23,2.5)
 if kind=="pistol":
  grip(.91)
  profile("Kite frame",[(-.094,.044),(-.062,.150),(.222,.154),(.327,.112),(.316,.023),(.187,-.021),(-.056,-.027)],.162,m,.011)
  profile("Kite faceted cap",[(-.085,.131),(-.067,.186),(.252,.186),(.318,.148),(.317,.124),(.06,.123)],.150,bright,.008)
  bar("Undercowl",.197,-.002,.125,.224,.048,graphite)
  vents(.024,.096,3,.086,.082,a);bolts([-.055,.178],[.078,.082],.083)
  if key=="pistol":
   # Open a clean sight window in the game silhouette so the glowing pip is
   # visible from the centered first-person camera. Cosmetic game geometry.
   bar("Kite sight base",-.018,.192,.064,.040,.013,ink)
   for x in (-.024,.024):
    bar("Kite sight ear",-.018,.205,.016,.037,.021,ink,x=x,b=.002)
   bar("Kite signal pip",.242,.207,.019,.025,.021,a,b=.002)
  else:
   bar("Rear sight",-.018,.199,.074,.045,.032,ink);bar("Signal sight",.242,.204,.038,.041,.023,a)
  muzzle(.322,.091,.053)
 elif kind=="ar":
  grip();tail(.269);receiver(L,m,.49);toprail(.014,.443,a)
  profile("Forward cowl",[(.307,.132),(.428,.175),(.686,.159),(.774,.110),(.752,.047),(.646,-.005),(.404,-.020),(.308,.035)],.177,bright,.013)
  profile("Lower slate cassette",[(.208,-.038),(.34,-.031),(.332,-.142),(.278,-.256),(.148,-.244),(.197,-.121)],.122,graphite,.011)
  bar("Cassette heel",.218,-.242,.137,.112,.031,ink)
  for x in (-.109,.109):
   bar("Wide enamel inset",.199,.125,.012,.252,.031,a,x,b=.003)
  vents(.486,.691,5,.080,.09,a);bolts([-.073,.125,.348],[.088,.071,.107]);muzzle(.816,.083,.062,.9)
 elif kind=="laser":
  grip();tail(.238,.019);receiver(L,m,.53);toprail(-.027,.438,a)
  for side in (-1,1):
   x=side*.101
   profile("Twin long luminous fins",[(.333,.122),(.471,.169),(.812,.145),(.91,.079),(.876,.022),(.705,.016),(.483,.05)],.083,bright,.010,x)
   profile("Fin's continuous energy strip",[(.424,.121),(.531,.133),(.806,.111),(.878,.073),(.803,.076),(.541,.099)],.015,a,.003,x+side*.044)
   bar("Cell clamp",.286,-.062,.037,.205,.099,graphite,x,b=.007)
  profile("Suspended ion cylinder surround",[(.386,.075),(.841,.061),(.856,.033),(.801,-.009),(.412,.019)],.115,a,.008)
  disk("Solaris focus ring",.86,.057,0,.082,.046,chrome)
  disk("Solaris bright focus",.885,.058,0,.053,.013,a)
  bar("Core",.285,-.084,.159,.165,.062,a)
  vents(.036,.159,4,.088,.109,a)
 elif kind=="scatter":
  grip(1.04);tail(.278);receiver(L,m,.48)
  profile("Breacher wide foreguard",[(.31,.121),(.42,.144),(.749,.131),(.877,.080),(.837,.002),(.651,-.027),(.386,-.093),(.319,-.038)],.212,m,.016)
  profile("Base guard wrapped in slate",[(.377,-.006),(.78,.026),(.747,-.042),(.442,-.088)],.187,ink,.01)
  for side in (-1,1):
   for f in (.446,.514,.581,.648,.715):
    o=bar("Wide rib",f,.005,.024,.037,.075,titanium,.107*side,b=.004);cant(o,-.22)
  bar("Amber observer rail",.569,.145,.11,.33,.026,orange)
  toprail(-.036,.327,a);bolts([-.048,.112,.234],[.063,.077,.08]);muzzle(.908,.104,.086)
  disk("Lower dark port",.911,-.015,0,.046,.067,graphite)
 elif kind=="smg":
  grip(.89);receiver(L,m,.55)
  profile("Fast flat tail",[(-.185,.10),(-.046,.143),(.016,.112),(-.043,.055),(-.164,.041),(-.225,.009)],.116,graphite)
  profile("Sloped green nose",[(.295,.117),(.377,.157),(.592,.130),(.631,.080),(.587,.008),(.410,-.016)],.162,bright)
  profile("Compact cartridge silhouette",[(.103,-.028),(.222,-.041),(.141,-.269),(.057,-.245)],.101,ink,.007)
  for x in (-.056,.056):
   bar("Clip fill strip",.112,-.147,.02,.035,.137,a,x,b=.006)
  vents(.359,.549,5,.079,.081,a);toprail(-.029,.352,a);muzzle(.62,.095,.053)
 elif kind=="rail":
  grip(1.05);tail(.331);receiver(L,m,.46)
  profile("Long rail bed",[(.315,.132),(.519,.162),(.976,.143),(1.023,.107),(.969,.046),(.47,.040),(.322,.004)],.156,bright,.009)
  for side in (-1,1):
   profile("Violet beam inventory",[(.478,.127),(.912,.117),(.961,.103),(.912,.086),(.571,.091),(.477,.112)],.021,a,.003,side*.079)
  for f in (.072,.305):
   bar("Scope cages",f,.232,.089,.067,.117,graphite)
  disk("Scope central case",.224,.329,0,.065,.344,ink)
  disk("Scope forward faceted glass housing",.397,.329,0,.092,.139,graphite)
  disk("Scope collar",.469,.329,0,.077,.018,chrome)
  disk("Forward lavender glass",.482,.329,0,.062,.011,a)
  disk("Eye violet glass",.046,.329,0,.052,.017,a)
  disk("Focus dial",.173,.353,.069,.031,.044,titanium,"x")
  bar("Battery cassette",.207,-.116,.135,.232,.141,graphite,b=.013)
  toprail(.527,.972,a);muzzle(1.071,.105,.064,1.1);vents(.351,.463,3,.084,.109,a)


 elif kind in ("gl","rpg"):
  grip(1.03);tail(.33);receiver(L,m,.49)
  rad=(.14 if kind=="gl" else .117)+n*.008
  length=.68+(n-1)*.082
  disk("Faceted launch shell",.36,.14,0,rad,length,m,N=12)
  for f in (.18,.46,.36+length/2):
   disk("Tungsten collar",f,.14,0,rad*1.1,.039,titanium,N=12)
  disk("Ceramic aperture",.382+length/2,.14,0,rad*.83,.018,ink,N=12)
  if kind=="gl":
   for i in range(5):
    phi=i*math.tau/5
    disk("Drum charge cell",.32,-.16+math.sin(phi)*.11,math.cos(phi)*.11,.055,.30,titanium,N=8)
   disk("Indexed drum front",.485,-.16,0,.18,.046,m,N=10)
  else:
   bar("Launch rack handle",.36,.30,.14,.29,.055,a)
   bar("Suspended guidance optic",.07,.35,.125,.139,.075,ink)
   for side in (-1,1):
    profile("Angular stabilizer fin",[(.52,.10),(.85,.061),(.98,-.10),(.65,-.052)],.053,m,.009,side*.10)
 if n and kind not in ("gl","rpg"):
  # Distinct gameplay silhouettes, not just recolors.
  if kind=="pistol":
   f=[0,.35,.32,.434,.465][n]
   profile("Variant nose shroud",[(.16,.158),(f+.06,.173),(f+.10,.112),(f+.063,.051),(.20,.069)],.17+n*.007,m,.009)
   if n in (3,4):disk("Extended cap",f+.086,.112,0,.056+n*.005,.083,graphite,N=12)
   if n==2:bar("Wide matchweight",.26,-.039,.16,.24,.07,ink)
  elif kind=="ar":
   if n==1:
    profile("SCAR angular upper",[(.17,.143),(.26,.22),(.59,.226),(.80,.166),(.84,.08),(.72,.113)],.207,m,.014)
    bar("SCAR cheek plate",-.194,.13,.14,.27,.105,chrome)
   if n==2:
    bar("Helical reserve case",.338,-.155,.18,.35,.12,m)
    bar("Long slim shroud",.643,.169,.12,.45,.07,graphite)
   if n==3:
    disk("Four-power optic housing",.262,.32,0,.062,.36,ink,N=10)
    disk("Objective lens",.453,.32,0,.073,.03,a,N=10)
    bar("Scope saddle",.264,.232,.087,.18,.071,chrome)
  elif kind=="smg":
   if n==2:disk("Bulwark drum",.157,-.168,0,.16,.125,m,'x',12)
   else:
    bar("Variant fin",.36,.156,.10,.14+n*.059,.061,m)
    for side in (-1,1):bar("Side cell",.34,-.041,.051,.12+n*.045,.067,a,side*.083)
    if n==3:disk("Long compact suppressor",.656,.096,0,.066,.234,graphite,N=12)
  elif kind=="scatter":
   if n==1:
    for x in (-.069,.069):
     disk("Twin bore housing",.795,.128,x,.058,.49,m,N=10)
     disk("Dark twin aperture",1.047,.128,x,.043,.014,ink,N=10)
   elif n==2:disk("Rotary shell drum",.348,-.170,0,.153,.14,m,'x',12)
   elif n==3:bar("Airframe perforated bridge",.694,.189,.16,.46,.083,m)
   elif n==4:disk("Reinforced slug sleeve",.936,.103,0,.072,.38,m,N=12)
  elif kind=="rail":
   disk("Variant long muzzle cuff",1.106+n*.088,.105,0,.071+n*.006,.18+n*.033,m,N=12)
   if n==2:
    bar("Anti-materiel cheek housing",-.15,.22,.17,.32,.095,m)
    profile("Folding monopod",[(.608,-.009),(.646,-.008),(.576,-.245),(.547,-.246)],.07,chrome,.006)
   else:
    bar("Auto feeder",.244,-.206,.125,.237,.16,m)
  if kind!="pistol":engrave(.09,.09,title,a,.126)

 if key in ("ar","scar","ar3","ar4","laser","scatter","smg","rail"):
  shoulder(.025,.057,.14,.34)
 if key=="laser":
  for side in (-1,1):
   x=side*.123
   profile("Floating prong",[(.45,.15),(.59,.26),(.91,.21),(1.04,.11),(.88,.12),(.66,.17)],.059,bright,.01,x)
   profile("Ion channel",[(.62,.217),(.88,.184),(1.02,.123),(.87,.152)],.016,a,.003,x+side*.032)
  disk("Emitter halo",.98,.095,0,.10,.055,shadow,N=12)
  disk("Emitter halo glint",1.013,.095,0,.086,.012,a,N=12)
 elif key=="scar":
  shoulder(.20,.039,.178,.53)
  profile("Asymmetric bull shoulder", [(-.314,.105),(-.258,.205),(-.049,.222),(.045,.143),(-.113,.096),(-.296,.021)],.178,shadow,.012)
  for i in range(3):
   bar("Red ceramic ribs",.53+i*.093,.193,.169,.051,.091,bright)
 elif key=="smg2":
  profile("Spark forward curl",[(.25,.13),(.40,.246),(.52,.226),(.65,.157),(.56,.115),(.42,.147)],.179,bright,.011)
  bar("Open sight riser",.435,.245,.155,.125,.032,a)
 elif key in ("smg3","scatter3"):
  f=.157 if key=="smg3" else .348
  for side in (-1,1):
   disk("Colored radial hub",f,-.166,side*.097,.113,.035,bright,'x',12)
   disk("Sector badge",f,-.166,side*.119,.043,.013,a,'x',8)
 elif key=="scatter2":
  for side in (-1,1):
   profile("Twin echo outer jacket",[(.50,.181),(.65,.22),(.985,.176),(1.07,.139),(1.04,.077),(.78,.064),(.54,.094)],.048,bright,.008,side*.113)
 elif key=="scatter4":
  for side in (-1,1):
   profile("Speed fin",[(.42,.14),(.60,.24),(.91,.239),(.80,.173),(.54,.123)],.044,bright,.008,side*.104)
   profile("Lower trim spoiler",[(.49,-.05),(.77,-.11),(.91,-.052),(.80,.023),(.57,-.011)],.045,shadow,.008,side*.110)
 elif key=="rail3":
  profile("Monolith dorsal hood",[(.31,.177),(.44,.278),(.57,.252),(.81,.185),(.86,.116),(.46,.129)],.183,bright,.012)
  for side in (-1,1):
   profile("Rail tension struts",[(.51,.079),(.62,-.05),(1.05,-.047),(1.15,.092),(.83,.027),(.65,.027)],.036,bright,.008,side*.082)
  disk("Violet crescent collar",1.198,.107,0,.106,.063,shadow,N=12)
 elif key=="gl2":
  for side in (-1,1):
   profile("Cloudburst overwing",[(.15,.185),(.31,.29),(.61,.27),(.74,.137),(.57,.112),(.32,.166)],.057,bright,.01,side*.133)
 elif key=="rpg2":
  for side in (-1,1):
   profile("Aftershock rear blade",[(.52,.24),(.79,.35),(1.09,.25),(1.14,.012),(.96,-.11),(.83,.01),(.68,.17)],.052,bright,.01,side*.158)
   bar("Blade energy channel",.80,.204,.021,.24,.034,a,side*.191)
 elif key=="pistol5":
  for side in (-1,1):
   profile("Nightjar crescent wing",[(.09,.10),(.24,.24),(.42,.239),(.49,.173),(.38,.113),(.23,.141)],.042,bright,.007,side*.098)
 elif key=="pistol4":
  bar("Watchman crown rib",.30,.211,.135,.36,.049,bright)

def glb_details(path):
 data=path.read_bytes();size,tag=struct.unpack_from("<I4s",data,12)
 j=json.loads(data[20:20+size])
 tris=sum((j["accessors"][p["indices"]]["count"] if "indices" in p else j["accessors"][p["attributes"]["POSITION"]]["count"])//3 for m in j["meshes"] for p in m["primitives"])
 gmins=[float("inf")]*3;gmaxs=[-float("inf")]*3
 for m in j["meshes"]:
  for p in m["primitives"]:
   acc=j["accessors"][p["attributes"]["POSITION"]]
   for i in range(3):gmins[i]=min(gmins[i],acc["min"][i]);gmaxs[i]=max(gmaxs[i],acc["max"][i])
 return {"path":path.name,"triangles":tris,"bytes":len(data),"bounds":{"min":gmins,"max":gmaxs},"materials":[x.get("name") for x in j.get("materials",[])]}

manifest={"generator":"Blender "+bpy.app.version_string,"origin":"primary hand grip","coordinates":{"up":"+Y","forward":"-Z","right":"+X"},"license":"Original assets created for Blackout District","weapons":{}}
models={}
if ONLY and ONLY not in C:
 raise ValueError("Unknown armory model "+ONLY)
for kind,(title,*_) in C.items():
 if ONLY and kind!=ONLY:
  continue
 parts=[]
 shape(kind)
 # Apply every object's transform, then join by material. Origin otherwise drifts to a mesh's pivot.
 bpy.ops.object.select_all(action="DESELECT")
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0]
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 for o in list(parts):o.select_set(False)
 groups={}
 for o in list(parts):groups.setdefault(o.data.materials[0].name,[]).append(o)
 geometry=[]
 for group in groups.values():
  for o in group:o.select_set(True)
  bpy.context.view_layer.objects.active=group[0]
  if len(group)>1:bpy.ops.object.join()
  group[0].select_set(False);geometry.append(group[0])
 root=bpy.data.objects.new(title,None);S.collection.objects.link(root);root.empty_display_type="PLAIN_AXES"
 root.select_set(True)
 for o in geometry:o.parent=root;o.select_set(True)
 bpy.context.view_layer.objects.active=root
 path=OUT/"glb"/(kind+".glb")
 bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",use_selection=True,export_yup=True,export_apply=False,export_extras=False)
 manifest["weapons"][kind]=glb_details(path)
 models[kind]=root
 for o in bpy.context.selected_objects:o.select_set(False)
(OUT/"armory-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
for i,root in enumerate(models.values()):
 root.location=((i%4-1.5)*1.95,0,-(i//4-1)*.87)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(C[ONLY][0]+"-Workshop.blend" if ONLY else "Blackout-Armory.blend")))

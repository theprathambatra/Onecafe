"""Build the single coffee counter and its independently lit equipment layers in Cycles."""
import sys,random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from equipment import *
from mathutils import Matrix
rng=random.Random(72)
scene.render.resolution_x=1440;scene.render.resolution_y=900
scene.cycles.samples=160;scene.cycles.use_denoising=False
scene.cycles.adaptive_threshold=.032
scene.render.image_settings.quality=94
world=scene.world.node_tree
env=world.nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(next(Path(bpy.utils.system_resource('DATAFILES')).glob('studiolights/world/interior.exr'))))
world.links.new(env.outputs[0],world.nodes['Background'].inputs[0]);world.nodes['Background'].inputs[1].default_value=.38
def texture(m,a,b,scale,grain=(1,1,1),relief=.012):
    nt=m.node_tree;n=nt.nodes;link=nt.links.new
    tex=n.new('ShaderNodeTexCoord');vec=n.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=grain
    link(tex.outputs['Object'],vec.inputs[0]);noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=4
    link(vec.outputs[0],noise.inputs[0]);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*a,1);r.color_ramp.elements[1].color=(*b,1)
    link(noise.outputs[0],r.inputs[0]);bs=n['Principled BSDF'];link(r.outputs[0],bs.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.19;bump.inputs['Distance'].default_value=relief;link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
    return m
wood=texture(mat('Quarter sawn walnut',(.19,.09,.05)),(.031,.012,.007),(.43,.215,.091),3,(.24,8,5),.012)
stone=texture(mat('Honed basalt',(.09,.095,.085),0,.37),(.027,.033,.032),(.135,.141,.129),28)
trav=texture(mat('Travertine',(.58,.44,.32),0,.47),(.19,.125,.08),(.78,.68,.50),4,(.45,4,5))
wall=texture(mat('Warm plaster',(.50,.42,.31)),(.25,.23,.18),(.62,.56,.43),1.1,(1,1,1),.025)
cer=texture(mat('Reactive celadon',(.25,.31,.19),0,.19),(.13,.17,.09),(.45,.51,.32),6)
chalk=mat('Cream porcelain',(.73,.69,.56),0,.18)
ink=mat('Dark umber glaze',(.065,.039,.024),0,.19)
fabric=texture(mat('Cotton linen',(.44,.41,.32),0,.9),(.24,.22,.17),(.57,.53,.42),75)
tile=[mat('Ivory tile '+str(i),(.50+i*.018,.48+i*.017,.40+i*.016),0,.18) for i in range(5)]
front=mat('Green joinery',(.082,.115,.085),0,.30)
pitch=mat('Bronze coffee valve',(.21,.13,.075),.64,.29)
cam.location=(3.3,-15,5.8);target=Vector((0,.30,1.68));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='PERSP';cam.data.lens=43;scene.camera=cam
# Morning light passing through an off-camera sash.
light((-5,-4,8),1650,2.0,(1,.82,.62),target=(0,1,1))
box((0,2.98,2.6),(21,.23,11),wall)
for j in range(4):
    for i in range(-8,9):
        box((i*1.12+(j%2)*.56,2.79,j*.43+.17),(1.109,.074,.418),rng.choice(tile),.022)
# Warm task light, recessed into the underside of the wood shelf.
light((-.55,2.31,3.56),165,8.6,(1,.65,.34),target=(-.55,2.72,1.3),second=.075)
# A floor behind the cabinet remains visible at the limits of the counter camera.
box((0,.1,-2.72),(27,18,.16),wood,.015)
slab=box((0,.2,-.115),(12.6,4.25,.23),wood,.055)
cab_start=len(objects)
box((0,.32,-1.35),(12.42,3.91,2.38),front,.035)
for i in range(8):
    x=-5.42+i*1.55
    box((x,-1.69,-1.26),(1.528,.10,2.06),front,.025)
    for k in range(9):box((x-.65+k*.162,-1.748,-1.26),(.045,.025,1.94),front,.016)
    rod((x-.31,-1.82,-.53),(x+.31,-1.82,-.53),.038,brass)
joinery=objects[cab_start:].copy()
box((-.6,2.32,3.67),(10.7,1.02,.14),wood,.035)
for x in [-4.8,3.55]:
    rod((x,2.69,3.12),(x,1.98,3.58),.038,brass)
# Two small framed prints on the plaster above the backsplash.
# A raised moulding shades the paper and catches the same side light as the cups.
frame_oak=texture(mat('Waxed picture frame',(.19,.085,.035),0,.39),
                  (.052,.023,.009),(.32,.15,.058),5,(.5,6,3),.004)
rag=mat('Uncoated print paper',(.76,.69,.54),0,.85)
vermilion=mat('Burnt sienna ink',(.31,.068,.021),0,.81)
forest=mat('Dark green ink',(.054,.095,.057),0,.82)
def framed_paper(x,z,w,h):
    y=2.79
    box((x,y-.04,z),(w,.058,h),frame_oak,.014)
    box((x,y-.075,z),(w-.086,.01,h-.086),rag,.003)
    for a in [-1,1]:
        box((x+a*(w-.04)/2,y-.080,z),(.04,.075,h),frame_oak,.006)
        box((x,y-.080,z+a*(h-.04)/2),(w-.043,.075,.04),frame_oak,.006)
    return y-.09
def ink_stroke(points,ink,width):
    curve=bpy.data.curves.new('Printed line','CURVE')
    curve.dimensions='3D';curve.bevel_depth=width;curve.bevel_resolution=1
    line=curve.splines.new('POLY');line.points.add(len(points)-1)
    for pt,xyz in zip(line.points,points):pt.co=(*xyz,1)
    ob=bpy.data.objects.new('Ink on paper',curve);scene.collection.objects.link(ob);finish(ob,ink)
x,z=-3.87,2.69
y=framed_paper(x,z,1.24,1.49)
cyl((x-.10,y-.014,z+.12),.346,.008,vermilion,(0,-1,0))
for j in range(5):
    pts=[(x-.44+i*.022,y-.022,z-.27+j*.046+.082*sin(i*.16+j*.12)) for i in range(41)]
    ink_stroke(pts,forest,.009)
letters('S E R R A',(x,y-.026,z-.51),.080,forest)
x,z=-2.36,2.58
y=framed_paper(x,z,1.22,1.16)
for j in range(6):
    pts=[(x-.37+j*.13+.115*sin(i*pi/22),y-.012,z-.28+i*.028) for i in range(23)]
    ink_stroke(pts,forest,.027)
letters('BOTANICA',(x,y-.02,z-.403),.068,forest)
def tableware(x,y,z,r,h,m,handle=True):
    vessel([(.01,z),(.50*r,z),(.54*r,z+.042),(.67*r,z+.078),(.84*r,z+h*.44),(r,z+h-.034),(r,z+h),(.96*r,z+h+.01),(.91*r,z+h-.025),(.78*r,z+h*.47),(.50*r,z+.13),(.01,z+.12)],m,x,y)
    if handle:
        t=torus((x+r*.92,y,z+h*.54),h*.29,.047,m,(0,-1,0));t.scale.x=1.15
def saucer(x,y,z,r,m):
    vessel([(.01,z),(.39*r,z),(.64*r,z+.015),(.94*r,z+.07),(r,z+.099),(.985*r,z+.12),(.90*r,z+.102),(.67*r,z+.065),(.43*r,z+.046),(.35*r,z+.049),(.01,z+.049)],m,x,y)
for i in range(5):saucer(-3.93,2.18,3.745+i*.084,.66,chalk)
for x,r,h,m in [(-2.62,.39,.48,ink),(-1.32,.47,.53,cer),(.08,.41,.72,chalk),(1.36,.36,.68,ink)]:
    tableware(x,2.2,3.74,r,h,m)
saucer(-3.85,-.57,.008,.87,cer);tableware(-3.85,-.57,.065,.50,.58,cer)
for k in range(3):box((-4.75,.8,.06+k*.08),(1.27,1.04,.079),fabric,.038)
# Amber syrup bottles and a lidded storage tin.
amber=mat('Amber glass',(.17,.068,.017),.22,.14)
for x,h in [(3.59,1.1),(4.11,.96)]:
    vessel([(.005,.01),(.22,.02),(.237,.08),(.237,h*.77),(.11,h*.90),(.09,h),(.025,h)],amber,x,1.65)
    cyl((x,1.65,h+.04),.10,.08,brass);rod((x,1.65,h+.06),(x,1.65,h+.25),.03,brass);rod((x,1.65,h+.25),(x+.20,1.65,h+.25),.04,brass)
def group(fn,x,y,scale):
    start=len(objects);fn();bpy.context.view_layer.update()
    m=Matrix.Translation(Vector((x,y,.012)))@Matrix.Scale(scale,4)
    for o in objects[start:]:o.matrix_world=m@o.matrix_world
    return list(objects[start:])
machines=group(machine,.55,.25,.76)
filtergroup=group(lambda:manual('filter'),3.68,.18,.74)
frothgroup=group(lambda:manual('frother'),-1.03,-.19,.74)
def coffee():
    bag=box((0,0,.57),(.81,.45,1.12),fabric,.073);box((0,.015,1.15),(.84,.11,.10),fabric,.022)
    box((0,-.23,.59),(.62,.012,.49),ink,.012);letters('SINGLE',(0,-.249,.64),.112,chalk);letters('ORIGIN',(0,-.249,.49),.112,chalk)
    for i in range(19):
        x=rng.uniform(-.49,.71);y=rng.uniform(-.56,-.25)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,location=(x,y,.047));o=bpy.context.object;o.scale=(.068,.038,.035);o.rotation_euler.z=rng.random()*pi;finish(o,ink,0,True)
beans=group(coffee,-3.18,1.28,1.13)
parts=[('espresso',machines),('filter',filtergroup),('frother',frothgroup),('beans',beans)]
for _,items in parts:
    for o in items:o.hide_render=True
base=[o for o in objects if not o.hide_render]
import os
def shelf_details():
    # Botanical stems lean over a thrown pot at the far end of the cup shelf.
    x,y,z=3.42,2.13,3.745
    terracotta=mat('Earthenware herb pot',(.24,.096,.049),0,.72)
    soil=mat('Potting soil',(.026,.014,.007),0,.96)
    greens=[mat('Leaf olive '+str(i),c,0,.38) for i,c in enumerate([(.042,.089,.023),(.092,.161,.044),(.127,.19,.068),(.037,.103,.038)])]
    vessel([(.01,z),(.27,z),(.30,z+.05),(.42,z+.62),(.44,z+.64),(.44,z+.71),(.38,z+.72),(.37,z+.65),(.01,z+.64)],terracotta,x,y)
    cyl((x,y,z+.655),.36,.025,soil)
    def leaf(p,angle,length,width,lift,m):
        from math import cos,sin
        a=Vector((cos(angle),sin(angle),0)); b=Vector((-a.y,a.x,0))
        verts=[];fs=[]
        for k in range(11):
            t=k/10;w=width*max(.007,sin(t*pi)**.78)
            centre=p+a*(length*t)+Vector((0,0,lift*t+length*.21*sin(pi*t)))
            for side in [-1,0,1]:verts.append(tuple(centre+b*(side*w)+Vector((0,0,-abs(side)*w*.31))))
            if k:
                for j in (0,1):
                    ix=(k-1)*3+j;fs.append((ix,ix+1,ix+4,ix+3))
        mesh=bpy.data.meshes.new('Curved leaf blade');mesh.from_pydata(verts,[],fs);obj=bpy.data.objects.new('Leaf',mesh);scene.collection.objects.link(obj);finish(obj,m,0,True)
    for k in range(13):
        a=rng.uniform(0,pi*2);radius=rng.uniform(.28,.72);height=rng.uniform(.42,.98)
        start=Vector((x+rng.uniform(-.13,.13),y+rng.uniform(-.1,.1),z+.66));step=Vector((cos(a)*radius,sin(a)*radius,height))
        mid=start+step*.53+Vector((0,0,.16));end=start+step
        rod(start,mid,.012,greens[0]);rod(mid,end,.009,greens[1])
        for j in range(5):
            t=.21+j*.183;p=start+step*t+Vector((0,0,.15*sin(t*pi)))
            leaf(p,a+(.82 if j%2 else -.85),rng.uniform(.26,.53),rng.uniform(.075,.16),rng.uniform(-.20,.09),rng.choice(greens))
    # A small glazed picture frame, propped on the shelf behind the saucers.
    x,y,z=-4.91,2.61,4.50
    paper=mat('Print rag paper',(.68,.54,.35),0,.87)
    pigment=mat('Oxblood print ink',(.23,.046,.027),0,.85)
    box((x,y,z),(1.39,.089,1.50),oak,.022);box((x,y-.047,z),(1.29,.018,1.40),paper,.004)
    cyl((x+.27,y-.064,z+.37),.156,.008,pigment,(0,-1,0))
    for j in range(9):
        pts=[]
        for t in range(26):
            u=t/25;pts.append((x-.53+u*1.06,y-.068,z-.30+.19*sin(1.3+u*4.9)+.08*cos(u*8.1)+j*.049))
        curve=bpy.data.curves.new('Contour line','CURVE');curve.dimensions='3D';curve.bevel_depth=.009;curve.bevel_resolution=1
        line=curve.splines.new('POLY');line.points.add(len(pts)-1)
        for pt,xyz in zip(line.points,pts):pt.co=(*xyz,1)
        ob=bpy.data.objects.new('Woodcut',curve);scene.collection.objects.link(ob);finish(ob,pigment)
    letters('ALTIPLANO',(x,y-.073,z+.49),.084,ink)
if os.environ.get('CORNER_PART')=='details':
    for ob in base:ob.hide_render=True
    shelf_details();render('corner-details')
    raise SystemExit
if os.environ.get('CORNER_PART')=='depth':
    # Sample the original camera's Z field. Foreground tools are composited independently.
    import base64
    from mathutils.bvhtree import BVHTree
    points=[];faces=[];dg=bpy.context.evaluated_depsgraph_get()
    for ob in base:
        ev=ob.evaluated_get(dg);mesh=ev.to_mesh()
        if not mesh:continue
        offset=len(points);points.extend(ev.matrix_world@v.co for v in mesh.vertices)
        faces.extend([offset+i for i in poly.vertices] for poly in mesh.polygons);ev.to_mesh_clear()
    tree=BVHTree.FromPolygons(points,faces)
    fr=cam.data.view_frame(scene=scene);depth=[]
    for y in range(65):
        for x in range(101):
            direction=Vector((min(v.x for v in fr)+(max(v.x for v in fr)-min(v.x for v in fr))*x/100,max(v.y for v in fr)-(max(v.y for v in fr)-min(v.y for v in fr))*y/64,fr[0].z))
            direction=cam.matrix_world.to_quaternion()@direction.normalized()
            hit=tree.ray_cast(cam.location,direction)
            distance=-(cam.matrix_world.inverted()@hit[0]).z if hit[0] is not None else 26
            depth.append(round(min(255,max(0,(1/distance-.032)*4200))))
    (out.parent/'corner-depth.js').write_text("const counterDepth='"+base64.b64encode(bytes(depth)).decode()+"';\n")
    print('Counter projection',[(k,proj(pt)) for k,pt in [('espresso',(.55,.30,1.75)),('frother',(-1.86,-.17,1.4)),('filter',(2.72,.2,1.3)),('shelf',(-1.32,2.18,4.02)),('coffee',(-3.18,1.26,.8))]])
    raise SystemExit
if os.environ.get('CORNER_PART')=='tasting':
    # The tasting spot is clear of the machine, with the same slab and window lighting.
    scene.render.resolution_x=1000;scene.render.resolution_y=680
    scene.cycles.samples=64
    look=Vector((1.3,-.16,0));cam.data.type='ORTHO';cam.data.ortho_scale=4.5
    cam.location=look+Vector((.45,-2.6,4.57))
    cam.rotation_euler=(look-cam.location).to_track_quat('-Z','Y').to_euler()
    for name,material in [('walnut',wood),('basalt',stone),('travertine',trav)]:
        slab.data.materials[0]=material;render('tasting-'+name)
    raise SystemExit
if os.environ.get('CORNER_PART')=='grouphead':
    # A level tray and a plumb spout project onto the same pixel column.
    scene.render.resolution_x=1200;scene.render.resolution_y=800
    scene.cycles.samples=176
    cam.data.type='ORTHO';cam.data.ortho_scale=4.42
    aim=Vector((.55,.25-.47*.76,1.30))
    cam.location=aim+Vector((.62,-7.0,2.50))
    cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler()
    for ob in machines:ob.hide_render=False
    bpy.context.view_layer.update()
    coord=lambda z: proj((.55,.25-.47*.76,.012+z*.76))
    layout={'cup':coord(.57),'spout':coord(2.07),'control':proj((.55+.1*.76,.25-.93*.76,.012+3.03*.76)),'zoom':.139}
    # Centre and two basis vectors calibrate the live gauge needle on the tilted panel.
    gauge=Vector((.55,.25,.012))+.76*Vector((-1.02,-.907,3.15))
    layout['gauge']=[proj(gauge),proj(gauge+Vector((.14,0,0))),proj(gauge+Vector((0,0,.14)))]
    (out.parent/'grouphead-layout.js').write_text('const groupheadLayout = '+json.dumps(layout,indent=2)+';\n')
    for name,material in [('walnut',wood),('basalt',stone),('travertine',trav)]:
        slab.data.materials[0]=material;render('grouphead-'+name)
    raise SystemExit
if os.environ.get('CORNER_PART')=='joinery':
    # Composite the cabinet finish under the actual edge of the worktop.
    for o in base:o.hide_render=o not in joinery
    slab.hide_render=False;slab.is_holdout=True
    panels=[o for o in joinery if o.type=='MESH' and o.data.materials[0]==front]
    finishes={'oxide':mat('Oxide lacquer',(.21,.078,.043),0,.32),
              'ink':mat('Ink blue lacquer',(.032,.055,.078),0,.31)}
    for style in ('fluted','panelled'):
        for name,material in [('natural',wood if style=='panelled' else front),*finishes.items()]:
            if name=='natural' and style=='fluted':continue
            for o in panels:
                o.hide_render=style=='panelled' and o.dimensions.x<.08
                o.data.materials[0]=material
            render('front-'+style+('' if name=='natural' else '-'+name))
    raise SystemExit
for name,m in ([] if os.environ.get('CORNER_PART')=='espresso' else [('walnut',wood),('basalt',stone),('travertine',trav)]):
    slab.data.materials[0]=m;render('corner-'+name)
    saved=cam.matrix_world.copy();cam.location=(1.2,-4.8,2.28);cam.rotation_euler=(Vector((0,.55,.42))-cam.location).to_track_quat('-Z','Y').to_euler()
    render('bench-'+name);cam.matrix_world=saved;bpy.context.view_layer.update()
# Separate objects with their own transparent soft contact shadow.
for o in base:o.hide_render=True
slab.hide_render=False;slab.is_shadow_catcher=True;slab.data.materials[0]=wood
for name,items in parts:
    if os.environ.get('CORNER_PART')=='espresso' and name!='espresso':continue
    for o in items:o.hide_render=False
    render('placed-'+name)
    for o in items:o.hide_render=True

"""Generate the original counter equipment using Blender 4.x: blender -b -P art/equipment.py."""
import bpy, math, json, os
from mathutils import Vector
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
from math import pi, sin, cos
out=Path(__file__).resolve().parent.parent/'assets'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=192
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED'
scene.render.threads=8
scene.render.resolution_x=scene.render.resolution_y=850
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=92
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.55,.48,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
interior=scene.world.node_tree.nodes.new('ShaderNodeTexEnvironment')
interior.image=bpy.data.images.load(str(Path(bpy.utils.system_resource('DATAFILES'))/'studiolights/world/interior.exr'))
scene.world.node_tree.links.new(interior.outputs[0],scene.world.node_tree.nodes['Background'].inputs[0])
def mat(name,rgb,metal=0,rough=.35):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    return m
steel=mat('Brushed stainless',(.49,.52,.52),.94,.19)
chrome=mat('Polished chrome',(.84,.86,.85),1,.095)
olive=mat('Deep olive enamel',(.032,.061,.041),.36,.20)
rubber=mat('Black bakelite',(.018,.019,.017),.05,.25)
brass=mat('Brushed brass',(.64,.37,.116),.88,.23)
ivory=mat('Ivory',(.88,.84,.72),0,.26)
oak=mat('Oiled walnut',(.24,.096,.036),.02,.32)
red=mat('Gauge marker',(.4,.04,.018))
# Satin sheet steel carries directional brushing across broad highlights.
def finish_textures():
    tree=steel.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Anisotropic'].default_value=.38
    coords=tree.nodes.new('ShaderNodeTexCoord')
    grain=tree.nodes.new('ShaderNodeVectorMath')
    grain.operation='MULTIPLY'
    grain.inputs[1].default_value=(1.1,2.0,115.0)
    tree.links.new(coords.outputs['Object'],grain.inputs[0])
    texture=tree.nodes.new('ShaderNodeTexNoise')
    texture.inputs['Scale'].default_value=12
    texture.inputs['Detail'].default_value=1.5
    tree.links.new(grain.outputs[0],texture.inputs[0])
    rough=tree.nodes.new('ShaderNodeValToRGB')
    rough.color_ramp.elements[0].color=(.17,.17,.17,1)
    rough.color_ramp.elements[1].color=(.36,.36,.36,1)
    tree.links.new(texture.outputs['Fac'],rough.inputs[0])
    tree.links.new(rough.outputs[0],bs.inputs['Roughness'])
    tree=oak.node_tree
    coords=tree.nodes.new('ShaderNodeTexCoord')
    stretch=tree.nodes.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY'
    stretch.inputs[1].default_value=(12,12,1.3)
    grain=tree.nodes.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=4
    grain.inputs['Distortion'].default_value=.34
    tree.links.new(coords.outputs['Object'],stretch.inputs[0]);tree.links.new(stretch.outputs[0],grain.inputs[0])
    tone=tree.nodes.new('ShaderNodeValToRGB')
    tone.color_ramp.elements[0].color=(.042,.018,.008,1)
    tone.color_ramp.elements[1].color=(.36,.16,.061,1)
    tree.links.new(grain.outputs['Fac'],tone.inputs[0])
    tree.links.new(tone.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
finish_textures()
objects=[]
def finish(o,m,bevel=0,smooth=False):
    o.data.materials.append(m);objects.append(o)
    if bevel:
        b=o.modifiers.new('Machined radius','BEVEL');b.width=bevel;b.segments=3
        n=o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    if smooth:
        for f in o.data.polygons:f.use_smooth=True
    return o
def box(p,size,m,r=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,m,r)
def cyl(p,r,h,m,axis=(0,0,1),bevel=.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=h,location=p);o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler()
    return finish(o,m,bevel,True)
def rod(a,b,r,m):
    a,b=Vector(a),Vector(b);return cyl((a+b)*.5,r,(b-a).length,m,b-a,min(.025,r*.3))
def torus(p,R,r,m,axis=(0,0,1)):
    bpy.ops.mesh.primitive_torus_add(major_segments=72,minor_segments=14,location=p,major_radius=R,minor_radius=r)
    o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler();return finish(o,m,0,True)
def vessel(points,m,x,y):
    vs=[];faces=[];N=96
    for rad,z in points:
        vs.extend([(x+rad*cos(a*2*pi/N),y+rad*sin(a*2*pi/N),z) for a in range(N)])
    for j in range(len(points)-1):
        for i in range(N):faces.append([j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i])
    mesh=bpy.data.meshes.new('spun metal');mesh.from_pydata(vs,[],faces);o=bpy.data.objects.new('Spun vessel',mesh);scene.collection.objects.link(o);return finish(o,m,0,True)
def letters(text,p,scale,m):
    bpy.ops.object.text_add(location=p,rotation=(pi/2,0,0));o=bpy.context.object;o.data.body=text;o.data.size=scale;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.extrude=.0008;return finish(o,m)
def dial(x,y,z):
    axis=(0,-1,0)
    cyl((x,y,z),.285,.06,chrome,axis);cyl((x,y-.041,z),.243,.015,ivory,axis);torus((x,y-.053,z),.247,.017,chrome,axis)
    for k in range(11):
        a=(-132+k*26.4)*pi/180
        rod((x+.18*sin(a),y-.057,z+.18*cos(a)),(x+.22*sin(a),y-.057,z+.22*cos(a)),.006,rubber)
    for k,val in [(0,'0'),(2,'3'),(4,'6'),(6,'9'),(8,'12'),(10,'15')]:
        a=(-132+k*26.4)*pi/180
        letters(val,(x+.145*sin(a),y-.063,z+.145*cos(a)-.018),.046,rubber)
    if os.environ.get('CORNER_PART')!='grouphead':
        rod((x+.03,y-.069,z+.026),(x-.128,y-.069,z-.115),.009,red)
    cyl((x,y-.072,z),.018,.014,rubber,axis)
    letters('bar',(x,y-.071,z-.096),.056,rubber)
def light(p,power,size,col,target=(0,0,1.5),second=None):
    bpy.ops.object.light_add(type='AREA',location=p);l=bpy.context.object;l.data.energy=power;l.data.color=col;l.data.shape='RECTANGLE';l.data.size=size;l.data.size_y=second or size;l.rotation_euler=(Vector(target)-l.location).to_track_quat('-Z','Y').to_euler()
light((-4,-3,7),900,3,(1,.87,.70));light((4,-1,4),580,1,(.83,.89,1),second=5)
light((.6,4,6),950,4,(1,.86,.65));light((-2,-5,2),175,.55,(1,1,.96),second=4)
bpy.ops.object.camera_add(location=(2.5,-10,5.6));cam=bpy.context.object
def camera(target,ortho):
    cam.location=Vector(target)+Vector((2.5,-10,4.3));cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO';cam.data.ortho_scale=ortho;scene.camera=cam;bpy.context.view_layer.update()
def render(name):
    scene.render.filepath=str(out/(name+'.webp'));bpy.ops.render.render(write_still=True)
def clear():
    for o in list(objects):bpy.data.objects.remove(o,do_unlink=True)
    objects.clear()
def proj(pt):
    v=world_to_camera_view(scene,cam,Vector(pt));return [round(v.x,5),round(1-v.y,5)]
def machine():
    for x in [-1.52,1.52]:
        for y in [-.8,1.25]:cyl((x,y,.10),.19,.2,rubber)
    box((0,.28,.30),(3.73,2.85,.34),steel,.105)
    box((0,1.17,1.68),(3.59,.95,2.70),olive,.12)
    box((0,.64,1.58),(3.43,.10,2.17),steel,.055)
    box((0,.40,3.12),(3.79,2.32,.82),olive,.15)
    box((0,-.775,3.14),(3.62,.10,.65),steel,.074)
    box((0,.36,3.55),(3.64,2.19,.095),steel,.05)
    for x in [-1.73,1.73]:
        for y in [-.49,1.29]:cyl((x,y,3.69),.045,.25,chrome)
        rod((x,-.49,3.8),(x,1.29,3.8),.037,chrome)
        for y in [-.60,-.31,-.02,.27,.56,.85,1.14]:box((x*1.07,y,3.12),(.023,.07,.39),rubber,.019)
    rod((-1.73,1.29,3.8),(1.73,1.29,3.8),.037,chrome)
    box((0,-.24,.497),(3.43,1.63,.08),rubber,.035)
    for x in range(36):rod((-1.64+x*.094,-.99,.55),(-1.64+x*.094,.49,.55),.019,chrome)
    for x in [-1.58,1.58]:
        for z in [2.93,3.34]:
            cyl((x,-.841,z),.036,.014,chrome,(0,-1,0));box((x,-.853,z),(.045,.003,.008),rubber,.001)
    dial(-1.02,-.83,3.15);letters('S T I L L R O O M',(.19,-.835,3.28),.102,rubber)
    box((.1,-.93,3.03),(.68,.18,.10),rubber,.044)
    for x in [-1.48,1.40]:
        cyl((x,-.95,2.98),.12,.16,chrome,(0,-1,0));cyl((x,-1.10,2.98),.19,.22,rubber,(0,-1,0))
    for x in [-1.48,1.40]:
        cyl((x,-1.218,2.98),.137,.012,rubber,(0,-1,0),.006)
        box((x,-1.229,3.094),(.014,.007,.064),ivory,.005)
    letters('BREW',(.1,-.843,3.134),.061,rubber)
    for r,z,h,m in [(.42,2.69,.17,chrome),(.38,2.54,.13,steel),(.43,2.43,.12,chrome),(.36,2.32,.10,steel),(.24,2.24,.10,chrome),(.065,2.14,.14,chrome)]:
        cyl((0,-.47,z),r,h,m)
    rod((.31,-.47,2.43),(.82,-.57,2.41),.064,chrome)
    # Turned wooden handle, with a radius at the butt and a metal ferrule.
    o=vessel([(.018,0),(.078,.014),(.083,.10),(.078,.18),(.086,.34),
              (.100,.61),(.105,.73),(.091,.79),(.069,.815),(.01,.824)],oak,0,0)
    start=Vector((.76,-.56,2.41))
    direction=Vector((.81,-.21,-.06)).normalized()
    o.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
    o.location=start
    cyl(start+direction*.047,.085,.085,chrome,direction,.009)
    rod((1.35,-.53,2.8),(1.51,-.79,2.28),.055,chrome);rod((1.51,-.79,2.28),(1.37,-.98,1.34),.045,chrome);cyl((1.37,-.98,1.34),.063,.13,steel)
    for x in [-1.48,1.40]:
        for k in range(20):
            a=2*pi*k/20
            rod((x+.183*cos(a),-1.17,2.98+.183*sin(a)),(x+.183*cos(a),-1.03,2.98+.183*sin(a)),.014,rubber)
    box((0,-1.149,.31),(.90,.018,.17),olive,.02);letters('STILLROOM',(0,-1.165,.31),.083,ivory)
def manual(kind,active=False):
    if kind=='frother':
        cyl((-1.30,.11,.115),.49,.22,olive);torus((-1.30,.11,.22),.43,.018,chrome)
        rod((-1.52,.24,.22),(-1.52,.24,2.48),.045,chrome);rod((-1.52,.24,2.45),(-1.12,.06,2.45),.04,chrome)
        first=len(objects)
        cyl((-1.13,.02,2.21),.145,.95,olive);cyl((-1.13,.02,2.70),.125,.035,chrome);cyl((-1.13,.02,1.70),.12,.09,chrome)
        rod((-1.13,.02,1.66),(-1.13,.02,.62),.026,chrome);torus((-1.13,.02,.61),.14,.027,chrome)
        # A recessed switch, stepped collar and a continuous spring head.
        cyl((-1.13,-.125,2.38),.056,.019,rubber,(0,-1,0),.009)
        torus((-1.13,-.139,2.38),.052,.005,steel,(0,-1,0))
        for z in [1.76,1.78,1.80]:torus((-1.13,.02,z),.14,.005,chrome)
        curve=bpy.data.curves.new('Coiled whisk wire','CURVE');curve.dimensions='3D';curve.bevel_depth=.009;curve.bevel_resolution=2
        spline=curve.splines.new('POLY');spline.points.add(575)
        for i,point in enumerate(spline.points):
            a=2*pi*i/575;r=.14+.027*cos(a*29)
            point.co=(-1.13+r*cos(a),.02+r*sin(a),.61+.027*sin(a*29),1)
        coil=bpy.data.objects.new('Whisk spring',curve);scene.collection.objects.link(coil);finish(coil,steel)
        if active:
            from mathutils import Matrix
            origin=Vector((-1.13,.02,.61))
            transform=Matrix.Translation(Vector((.48,-.26,.45)))@Matrix.Rotation(.19,4,'Y')@Matrix.Translation(-origin)
            for item in objects[first:]:item.matrix_world=transform@item.matrix_world
    else:
        x,y=-1.28,.05
        vessel([(.01,.03),(.45,.03),(.53,.09),(.56,1.22),(.58,1.26),(.57,1.29),(.51,1.29),(.50,.12),(.01,.12)],brass,x,y)
        vessel([(.01,1.22),(.49,1.22),(.52,1.31),(.59,2.32),(.61,2.36),(.60,2.39),(.55,2.39),(.49,1.33),(.01,1.33)],steel,x,y)
        for z,r in [(.13,.52),(1.19,.56),(1.31,.526),(2.27,.59)]:torus((x,y,z),r,.016,brass)
        cyl((x,y,2.4),.62,.065,brass);cyl((x,y,2.46),.105,.09,rubber)
        for j in range(4):torus((x,y,.23+j*.067),.54,.009,brass)
def pouring_vessel(m):
    # Align the leading rim of the tilted pitcher with the coffee stream.
    pivot=Vector((.50,-.28,2.10));angle=-.96
    previous=len(objects)
    o=vessel([(.015,0),(.34,0),(.40,.06),(.48,.92),(.48,1.01),(.45,1.025),(.42,.95),(.34,.10),(.01,.1)],m,0,0)
    torus((0,0,1.013),.459,.018,m)
    rod((.37,0,.79),(.74,0,.80),.047,m);rod((.74,0,.80),(.68,0,.28),.049,m);rod((.68,0,.28),(.38,0,.27),.044,m)
    from mathutils import Matrix
    rot=Matrix.Rotation(angle,4,'Y')
    lip=Vector((-.46,0,1.01))
    transform=Matrix.Translation(pivot)@rot@Matrix.Translation(-lip)
    for item in objects[previous:]:item.matrix_world=transform@item.matrix_world
if __name__ == '__main__':
    coords={}
    camera((0,.23,1.91),5.03)
    machine();render('espresso-station');coords['Espresso']={'origin':proj((0,-.47,.57)), 'spout':proj((0,-.47,2.07)), 'scale':5.03};clear()
    for name,key in [('frother','Frothed coffee'),('filter','Filter kaapi')]:
        camera((-.11,0,1.27),4.50);manual(name);render(name+'-station');clear()
        coords[key]={'origin':proj((.50,-.28,.04)),'spout':proj((.50,-.28,2.10)),'scale':4.5}
    camera((-.11,0,1.27),4.5);pouring_vessel(steel);render('milk-pitcher');clear()
    manual('frother',True);render('whisk-in-cup');clear()
    pouring_vessel(brass);render('decoction-pitcher');clear()
    (out.parent/'station-layout.js').write_text('const stationLayout = '+json.dumps(coords,indent=2)+';\n')

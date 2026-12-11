"""Render the loaded milk pitcher and whisk separately for direct manipulation."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from equipment import *

camera((-.11, 0, 1.27), 4.5)
scene.cycles.samples = 224
centre = Vector((-1.02, -.18, .0))
x, y, _ = centre
satin = mat('Satin stainless pitcher', (.46, .49, .49), .91, .24)
milk = mat('Cold milk', (.83, .78, .66), 0, .30)
profile = [(.01,.015),(.39,.015),(.435,.04),(.46,.13),(.49,.77),
           (.47,1.02),(.466,1.08),(.454,1.09),(.443,1.077),
           (.444,1.01),(.466,.78),(.431,.15),(.39,.09),(.01,.09)]
# Roll the far edge forward into a pouring lip.
vessel(profile, satin, x, y)
for vert in objects[-1].data.vertices:
    dx, dy = vert.co.x-x, vert.co.y-y
    beak = max(0, -dx/max(.001, math.hypot(dx,dy)))**16
    reach = max(0,(vert.co.z-.76)/.33)**2 * beak
    vert.co.x -= .15*reach
    vert.co.z += .047*reach
curve=bpy.data.curves.new('Bent strap handle','CURVE')
curve.dimensions='3D'
spline=curve.splines.new('BEZIER')
handle=[(.455, .92),(.67,.94),(.76,.85),(.72,.51),(.60,.34),(.453,.33)]
spline.bezier_points.add(len(handle)-1)
for point,(h,v) in zip(spline.bezier_points,handle):
    point.co=(x+h,y,v)
    point.handle_left_type=point.handle_right_type='AUTO'
curve.bevel_depth=.040
curve.bevel_resolution=4
handle_obj=bpy.data.objects.new('Pitcher handle',curve)
scene.collection.objects.link(handle_obj)
finish(handle_obj,satin)
for z in [.34,.92]:
    cyl((x+.454,y,z),.058,.044,steel,(1,0,0))
surface_z=.984
cyl((x,y,surface_z-.012),.448,.024,milk,bevel=.009)
render('frothing-pitcher')
clear()
# Keep only the handheld tool and align its spring to the centre of the milk.
manual('frother')
from mathutils import Matrix
pivot=Vector((-1.13,.02,.61))
pose=Matrix.Translation(centre+Vector((0,0,surface_z))) @ Matrix.Rotation(-.19,4,'Y') @ Matrix.Translation(-pivot)
bpy.context.view_layer.update()
for obj in objects[:4]:
    obj.hide_render=True
for obj in objects[4:]:
    obj.matrix_world=pose @ obj.matrix_world
render('immersion-whisk')
projection={'surface':proj((x,y,surface_z)), 'grip':proj(pose @ Vector((-1.13,.02,2.21))),
            'edge':proj((x+.44,y,surface_z))}
(out.parent/'frothing-layout.js').write_text('const frothingLayout = '+json.dumps(projection,indent=2)+';\n')

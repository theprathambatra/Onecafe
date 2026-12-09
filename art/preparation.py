"""Render the hand-preparation bench. Run blender -b -P art/preparation.py."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from equipment import *
scene.cycles.samples=96
scene.render.resolution_percentage=100
coffee=mat('Ground coffee',(.08,.032,.012),0,.83)
# Give the ground coffee a varied surface at a scale visible in the basket.
nodes=coffee.node_tree.nodes
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=110
ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.019,.008,.004,1);ramp.color_ramp.elements[1].color=(.23,.10,.035,1)
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.36;bump.inputs['Distance'].default_value=.035
links=coffee.node_tree.links
links.new(noise.outputs['Fac'],ramp.inputs['Fac']);links.new(ramp.outputs['Color'],nodes['Principled BSDF'].inputs['Base Color']);links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])
def portafilter(x,y,z,ground=False):
    vessel([(.02,z),(.43,z),(.52,z+.10),(.57,z+.38),(.57,z+.415),(.54,z+.435),(.50,z+.42),(.45,z+.13),(.02,z+.12)],chrome,x,y)
    for side in [-1,1]:box((x+side*.58,y,z+.32),(.18,.24,.08),steel,.03)
    rod((x+.41,y,z+.19),(x+.75,y-.18,z+.18),.095,chrome)
    rod((x+.72,y-.16,z+.18),(x+1.62,y-.60,z+.15),.13,oak)
    torus((x,y,z+.423),.544,.022,chrome)
    if ground:
        vessel([(.01,z+.34),(.48,z+.34),(.49,z+.36),(.42,z+.435),(.26,z+.48),(.01,z+.494)],coffee,x,y)
def tamp(x,y,z):
    vessel([(.01,z),(.48,z),(.50,z+.028),(.50,z+.12),(.48,z+.16),(.18,z+.18),(.01,z+.18)],steel,x,y)
    vessel([(.01,z+.17),(.17,z+.17),(.17,z+.25),(.13,z+.36),(.16,z+.5),(.28,z+.66),(.30,z+.76),(.25,z+.86),(.12,z+.90),(.01,z+.90)],oak,x,y)
    torus((x,y,z+.20),.17,.014,brass)
def grinder():
    box((-.21,.02,.135),(2.25,1.78,.24),rubber,.105)
    box((-.21,.08,.29),(2.16,1.65,.20),olive,.09)
    box((-.44,.42,1.15),(1.12,.7,1.75),olive,.12)
    cyl((-.45,.18,2.14),.71,.76,olive,(0,-1,0),.10)
    cyl((-.45,-.24,2.14),.62,.15,steel,(0,-1,0),.035)
    cyl((-.45,-.34,2.14),.50,.08,rubber,(0,-1,0),.03)
    for i in range(28):
        a=i*2*pi/28
        rod((-.45+.41*sin(a),-.395,2.14+.41*cos(a)),(-.45+.46*sin(a),-.395,2.14+.46*cos(a)),.009,ivory)
    letters('S T I L L R O O M',(-.45,-.395,2.2),.076,ivory)
    cyl((-.45,-.42,2.02),.10,.13,brass,(0,-1,0))
    vessel([(.12,2.72),(.32,2.80),(.45,3.11),(.45,3.26),(.41,3.28),(.38,3.22),(.28,2.85)],steel,-.45,.12)
    cyl((-.45,.12,3.30),.48,.085,oak)
    rod((-.45,-.11,1.65),(-.38,-.64,1.31),.13,steel)
    for x in [-.73,.08]:rod((x,-.2,1.13),(x,-.79,.99),.033,chrome)
    box((-.31,-.42,.44),(1.14,.70,.16),rubber,.06)
    portafilter(-.37,-.68,.56)
camera((.05,-.09,1.58),4.15);grinder();render('prep-grinder');clear()
camera((.42,-.10,.82),2.95)
box((.29,-.12,.1),(2.30,1.7,.2),rubber,.09)
for i in range(14):box((-.73+i*.15,.53,.204),(.025,.19,.013),steel,.004)
portafilter(0,-.1,.20,True);render('prep-basket');clear()
tamp(0,-.1,.69);render('prep-tamper');clear()

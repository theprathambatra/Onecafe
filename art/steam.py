"""Render the pitcher and the fixed steam arm separately for the interactive bench."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from equipment import *
camera((.06,0,1.14),3.20)
scene.render.resolution_x=scene.render.resolution_y=560
scene.cycles.samples=32
milk=mat('Milk',(.89,.84,.72),0,.22)
vessel([(.01,.04),(.47,.04),(.52,.09),(.57,.67),(.59,1.1),(.58,1.15),(.56,1.16),(.54,1.10),(.48,.13),(.01,.13)],steel,0,0)
torus((0,0,1.15),.575,.015,chrome)
vessel([(.01,1.03),(.546,1.03),(.552,1.043),(.46,1.036),(.01,1.033)],milk,0,0)
for a,b in [((.54,0,.95),(.86,0,.92)),((.86,0,.92),(.89,0,.45)),((.89,0,.45),(.50,0,.29))]:rod(a,b,.055,chrome)
render('steam-pitcher');clear()
for a,b in [((-.91,.12,2.95),(-.91,.12,2.22)),((-.91,.12,2.22),(-.31,.05,1.77)),((-.31,.05,1.77),(-.16,.04,1.045))]:rod(a,b,.045,chrome)
rod((-.73,.10,2.09),(-.45,.07,1.881),.073,rubber)
render('steam-arm')

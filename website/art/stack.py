"""From website/: blender -b -t 6 -P art/stack.py -- /tmp/stack.webp 1440 36"""
import bpy, json, math, sys, re
from mathutils import Vector
from pathlib import Path

dest, size, samples = sys.argv[sys.argv.index('--') + 1:]
brand = json.loads(Path('../design/brand/registry.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples = int(samples)
s.cycles.use_denoising = True
s.render.film_transparent = True
s.render.resolution_x = int(size)
s.render.resolution_y = int(int(size)*.95)
s.render.image_settings.file_format = 'WEBP'
s.render.image_settings.color_mode = 'RGBA'
s.render.image_settings.quality = 94
s.render.filepath = dest
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.world = bpy.data.worlds.new("Hangar")
s.world.color = (.44, .47, .53)

def material(color, metal=0, rough=.34, glow=0, glass=0):
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    rgb = tuple((int(color[i:i+2],16)/255)**2.2 for i in (1,3,5))+(1,)
    for key,value in [('Base Color',rgb), ('Metallic',metal), ('Roughness',rough), ('Emission Color',rgb), ('Emission Strength',glow),('Transmission Weight',glass)]:
        p.inputs[key].default_value = value
    return m

ivory = material('#f5f5ed',.24,.26)
satin = material('#c7cbc6',.67)
steel = material('#657576',.84,.23)
black = material('#111c20',.36)
vent = material('#050a0b')
graphite = material('#2d3d3f',.6,.32)
amber = material('#ff6404',.09,.16,.19,.52)
signal = material('#ff9a12',.27,.18,1.6)
light = material('#fcfff5',.2,.23,1.6)
gold = material('#e7aa59',.76)
def solid(x,y,z,w,d,h,r,mat,b=None,count=7):
    # Rounded plan with a separate machined edge bevel.
    coords=[]
    for i in range(4):
        cx = (w/2-r)*(1 if i in (0,3) else -1)
        cy = (d/2-r)*(1 if i in (0,1) else -1)
        for k in range(count+1):
            a = (i+k/count)*math.pi/2
            coords.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    n=len(coords)
    faces=[list(reversed(range(n))), list(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new('profile')
    mesh.from_pydata([(a,c,t*h/2) for t in [-1,1] for a,c in coords],[],faces)
    obj=bpy.data.objects.new('layer',mesh)
    s.collection.objects.link(obj)
    obj.location=x,y,z
    obj.data.materials.append(mat)
    if b:
        bevel=obj.modifiers.new('edge','BEVEL')
        bevel.width=b
        bevel.segments=4
        obj.modifiers.new('normals','WEIGHTED_NORMAL')
    return obj

def bolt(x,y,z):
    for rad,dz,mat in [(.089,0,steel),(.073,.003,satin)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=rad,depth=.007,location=(x,y,z+dz))
        bpy.context.object.data.materials.append(mat)
    solid(x,y,z+.009,.093,.016,.006,.007,black).rotation_euler.z=x*y

def rail(z,w,m):
    solid(0,0,z,w,w,.055,.32,m,.016)
def vents(z,h,m):
    for i in range(43):
        y=(i-21)*.087
        solid(2.397,y,z,.014,.043,h,.006,m,count=2)
    for i in range(27):
        x=-1.93+i*.085
        solid(x,-2.398,z,.042,.014,h,.006,m,count=2)
def console(z):
    solid(1.38,-2.409,z,1.07,.03,.148,.014,vent,.009)
    for i in range(5):
        solid(1.04+i*.168,-2.428,z,.085,.014,.047,.006,signal if i<2 else light if i==2 else graphite)
def sockets(z,w):
    for x in [-1,1]:
        for y in [-1,1]:
            bolt(x*w,y*w,z)

# Foundation, contact sockets and a finned thermal plate.
solid(0,0,-1.635,4.48,4.48,.15,.31,black,.04)
solid(0,0,-1.35,4.8,4.8,.47,.36,graphite,.053)
vents(-1.35,.27,vent)
console(-1.35)
rail(-1.11,4.72,steel)
rail(-1.075,4.63,black)
sockets(-1.046,2.09)
for i in range(17):
    solid(0,(i-8)*.212,-1,3.65,.128,.106,.04,graphite,.016)
for x in [-1,1]:
    for y in [-1,1]:
        for i in range(6):
            solid(x*(1.2+i*.11),y*1.95,-1.035,.06,.18,.038,.023,gold)
# Translucent orange interconnect.
solid(0,0,-.431,4.53,4.53,.15,.35,amber,.055)
solid(0,0,-.29,4.8,4.8,.27,.36,amber,.046)
rail(-.18,4.62,signal)
solid(0,0,-.15,4.51,4.51,.046,.32,amber,.018)
for i in range(36):
    solid(2.393,(i-17.5)*.102,-.292,.018,.022,.131,.008,signal,count=2)
    solid((i-17.5)*.102,-2.393,-.292,.022,.018,.131,.008,signal,count=2)
# Controller module.
rail(.35,4.25,steel)
rail(.404,4.47,black)
solid(0,0,.575,4.8,4.8,.32,.36,satin,.045)
vents(.58,.14,steel)
console(.58)
rail(.76,4.67,graphite)
rail(.79,4.55,steel)
sockets(.82,2.04)
for i in range(24):
    solid(0,(i-11.5)*.144,.851,3.76,.09,.1,.044,graphite,.015)
# Porcelain cover. Logo profiles taken directly from the brand registry.
rail(1.34,4.37,steel)
rail(1.398,4.54,black)
solid(0,0,1.58,4.8,4.8,.34,.36,ivory,.065)
sockets(1.75,2.017)
for i in range(5):
    solid(-1.84+i*.15,-2.401,1.568,.083,.017,.061,.008,black if i>0 else signal)
for i in range(24):
    solid(2.4,(i-11.5)*.113,1.565,.014,.046,.131,.006,steel,count=2)
scale=.059
solid(0,0,1.762,2.5*scale,44.5*scale,.022,1.24*scale,black,.005)
for rect in re.findall('<rect [^>]+>',brand['geometry']):
    a=dict(re.findall(r'(\w+)="([^"]+)"',rect))
    x,y,w,h,r=[float(a[k]) for k in ('x','y','width','height','rx')]
    solid((x+w/2-20)*scale,(24-y-h/2)*scale,1.8,w*scale,h*scale,.078,r*scale-.001,material(a['fill'],.1,.3),.018,18)

for obj in s.objects:
    obj.location.z += .12 if obj.location.z>1 else -.12 if obj.location.z<-.8 else 0

def aim(o,p=(0,0,0)):
    o.rotation_euler = (Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(pos,scale,power,tone):
    bpy.ops.object.light_add(type='AREA',location=pos)
    o=bpy.context.object
    o.data.energy=power
    o.data.color=tone
    o.data.shape='DISK'
    o.data.size=scale
    aim(o)
lamp((-4,-6,9),5,990,(1,.96,.88))
lamp((2,6,5),4,760,(1,.99,.92))
lamp((7,-2,1),5,275,(.86,.94,1))
lamp((0,0,-.565),4,54,(1,.34,.025))
bpy.ops.object.camera_add(location=(8,-11,7.2))
s.camera=bpy.context.object
aim(s.camera,(0,0,.1))
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=7.28
bpy.ops.render.render(write_still=True)

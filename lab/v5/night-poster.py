"""Render the reduced-motion city from the V5 parked fleet and district export."""
import bpy, math, os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('.private/v5.glb'))
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=16
s.cycles.use_denoising=True
s.render.resolution_x=1600
s.render.resolution_y=1350
s.world=bpy.data.worlds.new('Dusk')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.043,.087,.21,1)
bpy.ops.object.light_add(type='SUN',location=(-14,-9,19))
l=bpy.context.object
l.data.energy=.65
l.data.color=(.33,.52,1)
l.data.angle=.26
l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
def bulb(x,y,z,w,c=(1,.48,.13),radius=.12):
    bpy.ops.object.light_add(type='POINT',location=(x,-z,y))
    light=bpy.context.object.data
    light.energy=w
    light.shadow_soft_size=radius
    light.color=c
for a in [-1,1]:
    for b in [-1,1]:
        for x in [2.19,7.64]:
            bulb(a*x,2.56,b*1.5,49)
    bulb(-5+a*1.47,2.21,3.94,28,(1,.77,.52))
    bulb(5+a*1.21,2.47,-3.19,18,(1,.61,.3))
    bulb(-5+a*1.54,1.52,-4,12,(.17,.95,.96))
for mat in bpy.data.materials:
    if not mat.use_nodes: continue
    n=mat.node_tree.nodes.get("Principled BSDF")
    if not n: continue
    c=n.inputs['Base Color'].default_value
    if any(max(abs(c[i]-v[i]) for i in range(3))<.005 for v in [(.084,.188,.238),(.212,.165,.12),(.565,.429,.27),(.034,.072,.093)]):
        n.inputs['Emission Color'].default_value=(1,.51,.17,1)
        n.inputs['Emission Strength'].default_value=.84
for x,z,yaw,k,length in [(4.94,3.87,.3,.75,2.96),(-.65,.06,1.571,.71,2.22),(-4.84,-3.07,-1.571,.56,2.1),(3.95,-2.91,-1.571,.58,2.22),(-5,5.58,.27,.84,.81),(-8.47,.83,0,.65,2.22),(7.5,-.83,3.142,.53,2.96)]:
    for d in [-1,1]:
        for side in [-.59,.59] if length>1 else [0]:
            u=d*(length+.13)
            bulb(x+k*(u*math.cos(yaw)+side*math.sin(yaw)),.56,z+k*(side*math.cos(yaw)-u*math.sin(yaw)),4 if d<0 else 1.6,(.77,.91,1) if d<0 else (1,.018,.003),.065)
bpy.ops.object.camera_add(location=(10,-24,22))
cam=bpy.context.object
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=25
s.camera=cam
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath=os.path.abspath('.private/night.png')
bpy.ops.render.render(write_still=True)

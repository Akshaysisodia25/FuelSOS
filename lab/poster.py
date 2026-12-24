import bpy,mathutils,os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('.private/scene.glb'))
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=5
s.cycles.use_denoising=True
s.render.resolution_x=1600
s.render.resolution_y=1350
s.world=bpy.data.worlds.new('Sky')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.84,.91,1,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=1.12
bpy.ops.object.light_add(type='SUN',location=(-12,-6,20))
l=bpy.context.object;l.data.energy=3.1;l.data.angle=.16
l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(10,-24,22))
cam=bpy.context.object;cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=25
s.camera=cam
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath=os.path.abspath('.private/town.png')
bpy.ops.render.render(write_still=True)

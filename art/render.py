# 모형 미리보기 그림. 실행: blender -b art/characters.blend -P art/render.py -- 저장할폴더
import math
import sys

import bpy
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.render.resolution_x, scene.render.resolution_y = 900, 760
scene.view_settings.view_transform = "Standard"
world = bpy.data.worlds.new("w")
world.use_nodes = True
scene.world = world
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.9, 0.88, 0.84, 1), 0.75
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy, sun.data.angle = 2.6, 0.2
scene.collection.objects.link(sun)
bpy.ops.mesh.primitive_plane_add(size=30)
camera = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
camera.data.lens = 60
scene.collection.objects.link(camera)
scene.camera = camera
target = Vector((0, 0, 0.66))
for name, angle in (("front", -12), ("back", 160)):
    a = math.radians(angle)
    camera.location = target + Vector((math.sin(a) * 4, -math.cos(a) * 4, 1.0))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    sun.rotation_euler = (math.radians(48), 0, a - math.radians(35))
    scene.render.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)

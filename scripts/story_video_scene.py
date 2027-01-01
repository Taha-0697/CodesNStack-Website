import bpy
import math
import os
import sys
from mathutils import Vector


args = sys.argv[sys.argv.index("--") + 1:]
output_path = args[0]
duration = float(args[1])
fps = int(args[2])
frames = max(120, math.ceil(duration * fps))


def material(name, color, metallic=0.0, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = 0.34
    if emission:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = emission
    return mat


navy = material("Midnight navy", (0.012, 0.025, 0.07), 0.2)
blue = material("Indigo interface", (0.16, 0.12, 0.78), 0.3, 0.18)
cyan = material("Connected cyan", (0.02, 0.64, 0.85), 0.25, 0.28)
green = material("Helpful green", (0.04, 0.62, 0.36), 0.15, 0.16)
skin = material("Stylized warm skin", (0.76, 0.49, 0.34), 0.0)
shirt = material("Developer jacket", (0.24, 0.29, 0.72), 0.1)
shirt2 = material("Colleague jacket", (0.07, 0.48, 0.55), 0.1)
paper = material("Paper", (0.78, 0.82, 0.91), 0.0)
dark = material("Screen glass", (0.025, 0.055, 0.12), 0.5)
white = material("Soft white", (0.82, 0.91, 1.0), 0.0, 0.05)


def cube(name, location, scale, mat, bevel=0.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft rounded edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    return obj


def sphere(name, location, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def rod(name, start, end, radius, mat):
    a, b = Vector(start), Vector(end)
    direction = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=direction.length, location=(a + b) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def text(label, location, size, mat, align="CENTER"):
    bpy.ops.object.text_add(location=location, rotation=(math.pi / 2, 0, 0))
    obj = bpy.context.object
    obj.name = "Story label: " + label
    obj.data.body = label
    obj.data.align_x = align
    obj.data.size = size
    obj.data.extrude = 0.004
    obj.data.materials.append(mat)
    return obj


def person(prefix, x, y, jacket):
    parts = []
    parts.append(sphere(prefix + " torso", (x, y, 1.62), (0.40, 0.26, 0.63), jacket))
    parts.append(sphere(prefix + " head", (x, y, 2.48), (0.31, 0.29, 0.34), skin))
    parts.append(sphere(prefix + " hair", (x, y + 0.02, 2.70), (0.31, 0.30, 0.14), dark))
    for side in (-1, 1):
        parts.append(rod(prefix + " arm", (x + side * 0.30, y, 1.98), (x + side * 0.47, y - 0.12, 1.30), 0.105, jacket))
        parts.append(rod(prefix + " leg", (x + side * 0.18, y, 1.14), (x + side * 0.23, y - 0.04, 0.20), 0.12, shirt))
        parts.append(sphere(prefix + " shoe", (x + side * 0.23, y - 0.20, 0.13), (0.22, 0.34, 0.12), dark))
    return parts


def animate_reveal(objects, start_frame):
    for obj in objects:
        final_scale = obj.scale.copy()
        obj.scale = (0.001, 0.001, 0.001)
        obj.keyframe_insert(data_path="scale", frame=1)
        obj.keyframe_insert(data_path="scale", frame=start_frame)
        obj.scale = final_scale
        obj.keyframe_insert(data_path="scale", frame=start_frame + 16)


def animate_caption(obj, start_frame, end_frame):
    final_scale = obj.scale.copy()
    obj.scale = (0.001, 0.001, 0.001)
    obj.keyframe_insert(data_path="scale", frame=1)
    obj.keyframe_insert(data_path="scale", frame=start_frame)
    obj.scale = final_scale
    obj.keyframe_insert(data_path="scale", frame=start_frame + 12)
    obj.keyframe_insert(data_path="scale", frame=max(start_frame + 13, end_frame - 8))
    obj.scale = (0.001, 0.001, 0.001)
    obj.keyframe_insert(data_path="scale", frame=end_frame)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
render_engines = bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items.keys()
render_engine = next(
    (engine for engine in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES") if engine in render_engines),
    None,
)
if render_engine is None:
    raise RuntimeError("Blender has no supported render engine.")
scene.render.engine = render_engine
scene.render.resolution_x = 720
scene.render.resolution_y = 1280
scene.render.resolution_percentage = 50
scene.render.fps = fps
scene.frame_end = frames
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.filepath = os.path.join(output_path, "frame_")
scene.render.film_transparent = False
scene.world.color = (0.012, 0.025, 0.07)
scene.view_settings.view_transform = "Standard"
eevee = getattr(scene, "eevee", None)
if eevee and hasattr(eevee, "taa_render_samples"):
    eevee.taa_render_samples = 8

world = bpy.data.worlds.new("Navy studio") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.025, 0.07, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.42

bpy.ops.object.camera_add(location=(0, -15.5, 6.7))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 2.9)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 48
scene.camera = camera

for location, power, color, size in [
    ((-5, -7, 9), 1100, (0.32, 0.45, 1.0), 7),
    ((5, 2, 8), 1450, (0.05, 0.75, 0.95), 6),
]:
    bpy.ops.object.light_add(type="AREA", location=location)
    light = bpy.context.object
    light.data.energy = power
    light.data.color = color
    light.data.shape = "DISK"
    light.data.size = size
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()

cube("Raised story stage", (0, 0.8, -0.18), (8, 8, 0.32), navy, 0.15)
opening_title = text("SOFTWARE THAT HELPS PEOPLE", (0, -2.6, 6.0), 0.43, white)

# Scene one: repetitive paper work around a stylized person.
person("Operations teammate", -1.05, 0.1, shirt2)
desk = cube("Manual work desk", (-0.9, -0.2, 1.12), (2.1, 0.78, 0.16), dark)
paper_stack = []
for index in range(7):
    sheet = cube("Manual paper card", (-1.9 + (index % 3) * 0.55, -0.7, 1.25 + (index // 3) * 0.04), (0.42, 0.34, 0.025), paper, 0.015)
    paper_stack.append(sheet)
    rod("Paper line", (-2.05 + (index % 3) * 0.55, -0.91, 1.27 + (index // 3) * 0.04), (-1.80 + (index % 3) * 0.55, -0.91, 1.27 + (index // 3) * 0.04), 0.012, blue)
manual_title = text("REPETITIVE HANDOFFS", (0, -2.1, 4.65), 0.31, cyan)

# Scene two: a developer studies the task and shapes a useful tool.
developer = person("Software developer", 0.95, 0.0, shirt)
laptop = cube("Developer laptop", (0.95, -0.62, 1.42), (1.0, 0.12, 0.63), dark)
cube("Laptop keyboard", (0.95, -0.78, 1.11), (1.1, 0.48, 0.08), blue)
screen = cube("Laptop display", (0.95, -0.85, 1.57), (0.86, 0.05, 0.52), cyan, 0.04)
for index in range(4):
    rod("Code line", (0.68, -0.90, 1.40 + index * 0.09), (1.15 - index * 0.03, -0.90, 1.40 + index * 0.09), 0.015, white)
developer_title = text("UNDERSTAND / DESIGN / TEST", (0, -2.0, 4.15), 0.29, white)

# Scene three: connected systems and a legible dashboard.
dashboard = cube("Connected dashboard screen", (0, 0.2, 3.25), (4.6, 0.18, 2.25), dark, 0.13)
cube("Dashboard header", (0, 0.08, 4.15), (4.2, 0.06, 0.20), blue, 0.02)
dashboard_title = text("ONE CLEAR WORKFLOW", (0, -0.01, 4.12), 0.15, white)
for index, height in enumerate((0.55, 0.95, 0.72, 1.12, 0.88)):
    cube("Dashboard chart bar", (-1.45 + index * 0.32, -0.02, 2.80 + height / 2), (0.18, 0.06, height), cyan if index % 2 else green, 0.025)
for x in (-1.45, 1.45):
    node = sphere("Connected workflow node", (x, -0.55, 3.2), (0.34, 0.20, 0.34), green)
    rod("Data link", (x * 0.35, -0.58, 3.2), (x * 0.78, -0.58, 3.2), 0.035, cyan)
dashboard_footer = text("TEAMS / CUSTOMERS / DATA", (0, -0.25, 2.12), 0.19, white)

# Scene four: teams spend more time on judgment, care, and creative work.
colleagues = person("Customer-facing teammate", -1.2, 0.25, green)
people_title = text("MORE TIME FOR HUMAN WORK", (0, -2.0, 5.2), 0.32, white)
for index, label in enumerate(("ACCESS", "CONSISTENCY", "ROOM TO GROW")):
    panel = cube("Benefit panel", (-1.3 + index * 1.3, -0.35, 3.95), (1.12, 0.13, 0.62), blue if index != 1 else green)
    text(label, (-1.3 + index * 1.3, -0.45, 3.91), 0.12, white)
benefits = [obj for obj in bpy.context.scene.objects if obj.name.startswith("Benefit panel") or obj.name.startswith("Story label: ACCESS") or obj.name.startswith("Story label: CONSISTENCY") or obj.name.startswith("Story label: ROOM")]

# Bring the visuals in over a sequence of soft scale-up transitions.
animate_reveal([desk] + paper_stack, 1)
animate_reveal(developer + [laptop, screen], int(frames * 0.24))
animate_reveal([dashboard] + [obj for obj in scene.objects if obj.name.startswith("Dashboard") or obj.name.startswith("Data link") or obj.name.startswith("Connected workflow")], int(frames * 0.46))
animate_reveal(colleagues + benefits, int(frames * 0.70))
animate_caption(opening_title, 1, int(frames * 0.20))
animate_caption(manual_title, int(frames * 0.06), int(frames * 0.24))
animate_caption(developer_title, int(frames * 0.25), int(frames * 0.48))
animate_caption(dashboard_title, int(frames * 0.48), int(frames * 0.72))
animate_caption(dashboard_footer, int(frames * 0.53), int(frames * 0.72))
animate_caption(people_title, int(frames * 0.73), frames)

for obj in paper_stack:
    obj.location.z += 0.8
    obj.keyframe_insert(data_path="location", frame=frames)
    obj.location.z -= 0.8
    obj.keyframe_insert(data_path="location", frame=int(frames * 0.25))

scene.frame_set(1)
scene.render.image_settings.color_mode = "RGB"
bpy.ops.render.render(animation=True)

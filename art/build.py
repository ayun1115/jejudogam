# 로우폴리 탐험가, 돌하르방, 입체 ? 를 처음부터 만들어 art/characters.blend 로 저장해요.
# 실행: blender -b -P art/build.py      (주의: 블렌더에서 직접 고친 내용을 덮어써요)
# 규칙: 키 1, 발은 z=0, 앞쪽은 -y. 재질 이름은 src/lib/tokens.ts 의 색 이름이에요.
import math
import random
import re
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent.parent
TOKENS = dict(re.findall(r'(\w+): "(#[0-9A-Fa-f]{6})"', (ROOT / "src/lib/tokens.ts").read_text(encoding="utf-8")))

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(7)
collection = None


def material(name):
    found = bpy.data.materials.get(name)
    if found:
        return found
    linear = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    color = [linear(int(TOKENS[name][i : i + 2], 16) / 255) for i in (1, 3, 5)] + [1]
    m = bpy.data.materials.new(name)
    m.diffuse_color = color
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = 0.9
    return m


def new_collection(name):
    global collection
    collection = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)


def add(name, verts, faces, color, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material(color))
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    collection.objects.link(o)
    o.location = at
    o.rotation_euler = [math.radians(a) for a in turn]
    if bevel:
        mod = o.modifiers.new("모서리 깎기", "BEVEL")
        mod.width, mod.segments = bevel, 1
    return o


def rings(name, levels, color, sides=8, at=(0, 0, 0), turn=(0, 0, 0), rough=0.0, box=1.0):
    """층마다 (높이, 가로 반지름, 앞뒤 반지름)을 쌓아 만든 각진 기둥"""
    verts, faces = [], []
    power = lambda v: math.copysign(abs(v) ** box, v)
    for z, rx, ry in levels:
        for i in range(sides):
            a = 2 * math.pi * (i + 0.5) / sides
            j = lambda: random.uniform(-rough, rough)
            verts.append((power(math.cos(a)) * rx + j(), power(math.sin(a)) * ry + j(), z + (j() if 0 < z else 0)))
    for k in range(len(levels) - 1):
        for i in range(sides):
            n = (i + 1) % sides
            faces.append((k * sides + i, k * sides + n, (k + 1) * sides + n, (k + 1) * sides + i))
    faces.append(tuple(reversed(range(sides))))
    top = (len(levels) - 1) * sides
    faces.append(tuple(range(top, top + sides)))
    return add(name, verts, faces, color, at, turn)


def block(name, size, color, at, turn=(0, 0, 0), bevel=0.015, taper=1.0):
    x, y, z = (s / 2 for s in size)
    t = taper
    verts = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return add(name, verts, faces, color, at, turn, bevel)


def ball(name, r, color, at, detail=2, turn=(0, 0, 0)):
    import bmesh

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1)
    for v in bm.verts:
        v.co.x, v.co.y, v.co.z = v.co.x * r[0], v.co.y * r[1], v.co.z * r[2]
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material(color))
    o = bpy.data.objects.new(name, mesh)
    collection.objects.link(o)
    o.location, o.rotation_euler = at, [math.radians(a) for a in turn]
    return o


# ---------- 탐험가 (나) ----------
new_collection("explorer")
for side, step in ((-1, -0.05), (1, 0.05)):  # 한 발 내디딘 자세
    s = "왼" if side > 0 else "오른"
    block(f"{s}신발", (0.11, 0.17, 0.075), "basalt", (side * 0.075, step - 0.02, 0.0375), taper=0.85)
    rings(f"{s}다리", [(0, 0.052, 0.055), (0.2, 0.066, 0.07)], "textSoft", 6, (side * 0.075, step, 0.065), (step * 220, 0, 0))
    rings(f"{s}팔", [(0, 0.042, 0.042), (0.2, 0.052, 0.052)], "me", 6, (side * 0.205, -step * 1.4 - 0.01, 0.285), (-step * 420, side * -22, 0))
    ball(f"{s}손", (0.045, 0.045, 0.045), "persimmonSoft", (side * 0.21, -step * 1.8 - 0.012, 0.27), 1)
rings("윗옷", [(0, 0.13, 0.1), (0.05, 0.15, 0.115), (0.2, 0.135, 0.105), (0.27, 0.08, 0.07)], "me", 8, (0, 0, 0.24))
rings("허리띠", [(0, 0.15, 0.116), (0.03, 0.155, 0.12)], "basalt", 8, (0, 0, 0.265))
rings("목도리", [(0, 0.1, 0.09), (0.03, 0.115, 0.105), (0.06, 0.09, 0.08)], "surface", 8, (0, -0.005, 0.475))
ball("머리", (0.168, 0.155, 0.16), "persimmonSoft", (0, -0.005, 0.66))
ball("머리카락", (0.178, 0.155, 0.16), "text", (0, 0.03, 0.673))
for side in (-1, 1):
    ball(f"눈{side}", (0.018, 0.012, 0.026), "basalt", (side * 0.06, -0.152, 0.65), 1)
rings("모자챙", [(0, 0.225, 0.225), (0.018, 0.235, 0.235), (0.032, 0.2, 0.2)], "line", 10, (0, 0, 0.735), (-4, 0, 0))
rings("모자띠", [(0, 0.158, 0.155), (0.035, 0.152, 0.15)], "meDeep", 10, (0, 0.002, 0.763), (-4, 0, 0))
rings("모자", [(0, 0.15, 0.147), (0.1, 0.135, 0.132), (0.165, 0.1, 0.097), (0.185, 0.04, 0.04)], "line", 10, (0, 0.003, 0.793), (-4, 0, 0))
block("배낭", (0.24, 0.13, 0.24), "meDeep", (0, 0.165, 0.375), bevel=0.03, taper=0.9)
block("배낭 주머니", (0.16, 0.05, 0.1), "me", (0, 0.24, 0.335), bevel=0.015)
rings("돌돌 만 담요", [(0, 0.045, 0.045), (0.28, 0.045, 0.045)], "surface", 7, (-0.14, 0.165, 0.525), (0, 90, 0))
for side in (-1, 1):
    block(f"배낭끈{side}", (0.028, 0.02, 0.2), "meDeep", (side * 0.075, -0.1, 0.4), (-8, 0, 0), bevel=0.004)

# ---------- 돌하르방 (색은 앱에서 찾은 곳·못 찾은 곳에 따라 바꿔요) ----------
new_collection("harubang")
STONE, DARK = "textSoft", "text"
rings("몸", [(0, 0.2, 0.17), (0.04, 0.235, 0.195), (0.2, 0.255, 0.205), (0.36, 0.25, 0.195), (0.45, 0.2, 0.16), (0.5, 0.15, 0.13)], STONE, 10, rough=0.007, box=0.85)
rings("얼굴", [(0, 0.15, 0.135), (0.06, 0.205, 0.175), (0.16, 0.22, 0.185), (0.27, 0.205, 0.175)], STONE, 10, (0, 0, 0.455), rough=0.005, box=0.85)
rings("모자챙", [(0, 0.21, 0.19), (0.02, 0.27, 0.24), (0.06, 0.285, 0.255), (0.1, 0.235, 0.21)], STONE, 10, (0, 0, 0.7), rough=0.005)
rings("모자", [(0, 0.225, 0.2), (0.08, 0.21, 0.188), (0.155, 0.155, 0.14), (0.2, 0.06, 0.055)], STONE, 10, (0, 0, 0.8), rough=0.005)
for side in (-1, 1):
    rings(f"귀{side}", [(0, 0.02, 0.03), (0.05, 0.035, 0.05), (0.13, 0.035, 0.05), (0.17, 0.018, 0.03)], STONE, 6, (side * 0.222, 0.0, 0.515))
    # 툭 튀어나온 둥근 눈: 둘레를 어둡게 파고 그 안에 눈알을 넣어요
    ball(f"눈 둘레{side}", (0.082, 0.035, 0.078), DARK, (side * 0.092, -0.165, 0.638), 2)
    ball(f"눈{side}", (0.064, 0.06, 0.06), STONE, (side * 0.092, -0.172, 0.638), 2)
    rings(f"어깨팔{side}", [(0, 0.055, 0.08), (0.1, 0.07, 0.095), (0.2, 0.062, 0.085), (0.26, 0.03, 0.045)], STONE, 7, (side * 0.238, -0.015, 0.175), (0, side * -4, 0))
# 길고 넓적한 코
add("코", [(-0.066, -0.15, 0.525), (0.066, -0.15, 0.525), (0.032, -0.15, 0.7), (-0.032, -0.15, 0.7), (-0.05, -0.265, 0.535), (0.05, -0.265, 0.535), (0.022, -0.205, 0.695), (-0.022, -0.205, 0.695)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)], STONE, bevel=0.012)
block("입", (0.15, 0.04, 0.022), DARK, (0, -0.16, 0.498), bevel=0.006)
# 배를 감싼 두 손. 한 손이 더 높아요
for name, side, z, tilt in (("오른손", -1, 0.335, 8), ("왼손", 1, 0.185, -8)):
    block(f"{name} 팔뚝", (0.15, 0.085, 0.085), STONE, (side * 0.19, -0.15, z), (0, side * tilt, side * 42), bevel=0.02)
    block(name, (0.17, 0.06, 0.105), STONE, (side * 0.07, -0.21, z + 0.008), (0, side * tilt, side * 8), bevel=0.018)
    for i in range(3):
        block(f"{name} 손가락 틈{i}", (0.1, 0.012, 0.009), DARK, (side * 0.045, -0.238, z + 0.008 + (i - 1) * 0.027), (0, side * tilt, side * 8), bevel=0)

# ---------- 입체 ? (못 찾은 하르방 머리 위) ----------
new_collection("question")
path = [(0.115 * math.cos(math.radians(d)), 0.315 + 0.115 * math.sin(math.radians(d))) for d in range(190, -61, -25)]
path += [(0.012, 0.185), (0.0, 0.125)]
verts, faces = [], []
for i, (x, z) in enumerate(path):
    (x0, z0), (x1, z1) = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
    length = math.hypot(x1 - x0, z1 - z0)
    nx, nz = -(z1 - z0) / length * 0.047, (x1 - x0) / length * 0.047
    verts += [(x + nx, -0.045, z + nz), (x - nx, -0.045, z - nz), (x - nx, 0.045, z - nz), (x + nx, 0.045, z + nz)]
for i in range(len(path) - 1):
    for k in range(4):
        n = (k + 1) % 4
        faces.append((i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + n, i * 4 + n))
end = (len(path) - 1) * 4
faces += [(0, 1, 2, 3), (end + 3, end + 2, end + 1, end)]
mark = add("물음표", verts, faces, "basalt", (0, 0, 1.05))
rings("물음표 점", [(-0.045, 0.054, 0.054), (0.045, 0.054, 0.054)], "basalt", 8, (0, 0, 1.095), (90, 0, 0))
import bmesh

bm = bmesh.new()  # 면이 모두 바깥을 보게 정리해요
bm.from_mesh(mark.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(mark.data)
bm.free()

# 블렌더에서 열었을 때 한눈에 보이게 나란히 둬요. 내보낼 때는 이 자리 이동을 빼요.
for x, name in ((-0.45, "explorer"), (0.45, "harubang"), (0.45, "question")):
    holder = bpy.data.objects.new(f"{name} 자리", None)
    holder.location.x = x
    bpy.context.scene.collection.objects.link(holder)
    for o in bpy.data.collections[name].objects:
        o.parent = holder

bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "art/characters.blend"))

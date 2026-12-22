# art/characters.blend 의 모형을 앱이 읽는 작은 파일로 내보내요. 블렌더에서 모형을 고친 뒤에도 이것만 실행하면 돼요.
# 실행: blender -b art/characters.blend -P art/export.py
import json
from pathlib import Path

import bpy

OUT = Path(__file__).resolve().parent.parent / "src/components/map/models"
OUT.mkdir(parents=True, exist_ok=True)
deps = bpy.context.evaluated_depsgraph_get()

for name in ("explorer", "harubang", "question"):
    holder = bpy.data.objects[f"{name} 자리"].matrix_world.inverted()
    groups = {}  # 색 이름 → 삼각형 꼭짓점들
    for o in bpy.data.collections[name].objects:
        evaluated = o.evaluated_get(deps)
        mesh = evaluated.to_mesh()
        if mesh is None:
            continue
        matrix = holder @ o.matrix_world
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            slot = o.material_slots[min(tri.material_index, len(o.material_slots) - 1)]
            for v in tri.vertices:
                # 1000분의 1 단위 정수로 줄여서 파일을 가볍게 해요
                groups.setdefault(slot.material.name, []).extend(round(c * 1000) for c in matrix @ mesh.vertices[v].co)
        evaluated.to_mesh_clear()
    (OUT / f"{name}.json").write_text(json.dumps(groups, separators=(",", ":")) + "\n", encoding="utf-8")
    print("내보냄", name, sum(len(v) for v in groups.values()) // 9, "삼각형")

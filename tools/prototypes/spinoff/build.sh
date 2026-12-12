#!/usr/bin/env bash
# 브라우저 프로토타입 4종을 한 파일짜리 HTML로 만든다. 결과: build/*.html
# 준비: 이 폴더에서 npm install (three · esbuild)
set -e
cd "$(dirname "$0")"
mkdir -p build
for g in survivors party party_v2 together; do npx esbuild $g/game.js --bundle --minify --format=iife --outfile=build/$g.bundle.js --log-level=warning; done
python3 - <<'PY'
import base64, json, os, glob, io
R = '../../../Assets/'
M = R + '04. Map/02. Models/'
SNB = R + '04. Map/06. Map Assets/StylizedNatureBundle/Models/'
SRC = {  # 게임 안 이름 → 레포 원본 경로 (web-assets는 웹용으로 줄인 파생 파일)
  'Beetle.glb': 'web-assets/Beetle.glb',
  'DungBall_basecolor.JPEG': R + 'TripoModels/Dung Ball/tripo_convert_e4e1f3ac-2aec-4557-99c2-5ca09fe53467.fbm/DungBall_basecolor.JPEG',
  'Sworm.fbx': R + 'TripoModels/sworm/Sworm.fbx', 'worm.JPEG': R + 'TripoModels/sworm/worm.JPEG',
  'Toad.fbx': R + 'TripoModels/Toad/Toad.fbx', 'Toad.jpg': R + 'TripoModels/Toad/Materials/Toad.jpg',
  'palette.png': R + '04. Map/05. Textures/NaturePackLite_Texture_01.png',
  **{n: M + n for n in ['Tree_01.fbx', 'Tree_04.fbx', 'Rock_01.fbx', 'Rock_03.fbx', 'Mushroom_01.fbx', 'Bush_01.fbx', 'Flowers_01.fbx', 'Grass_01.fbx', 'Stump_01.fbx']},
  'Tree_01_a_LOD0.fbx': SNB + 'Trees/Tree_01_a_LOD0.FBX', 'Tree_04_a_LOD0.fbx': SNB + 'Trees/Tree_04_a_LOD0.FBX',
  'Rock_01_LOD0.fbx': SNB + 'Rocks/Rock_01_LOD0.FBX', 'Rock_12_LOD0.fbx': SNB + 'Rocks/Rock_12_LOD0.FBX', 'Rock_06_LOD0.fbx': SNB + 'Rocks/Rock_06_LOD0.FBX',
  'Bush_01_a.fbx': SNB + 'Vegetation/Bush_01_a.FBX', 'Bush_02_a.fbx': SNB + 'Vegetation/Bush_02_a.FBX',
  **{n: 'web-assets/' + n for n in ['T_SNB_Vegetation_BaseColor.png', 'T_SNB_Trees_BaseColor.jpg', 'T_SNB_Rocks_BaseColor.jpg']},
}
USE = {
  'survivors': ['Beetle.glb', 'DungBall_basecolor.JPEG', 'Sworm.fbx', 'worm.JPEG', 'Toad.fbx', 'Toad.jpg', 'palette.png', 'Tree_01.fbx', 'Tree_04.fbx', 'Rock_01.fbx', 'Rock_03.fbx', 'Mushroom_01.fbx', 'Bush_01.fbx', 'Flowers_01.fbx', 'Grass_01.fbx', 'Stump_01.fbx'],
  'party': ['Beetle.glb', 'DungBall_basecolor.JPEG', 'palette.png', 'Tree_01.fbx', 'Tree_04.fbx', 'Rock_03.fbx'],
  'party_v2': ['Beetle.glb', 'DungBall_basecolor.JPEG', 'Tree_01_a_LOD0.fbx', 'Tree_04_a_LOD0.fbx', 'Rock_01_LOD0.fbx', 'Rock_12_LOD0.fbx', 'Rock_06_LOD0.fbx', 'Bush_01_a.fbx', 'Bush_02_a.fbx', 'T_SNB_Vegetation_BaseColor.png', 'T_SNB_Trees_BaseColor.jpg', 'T_SNB_Rocks_BaseColor.jpg'],
}
USE['together'] = ['DungBall_basecolor.JPEG', 'Tree_01_a_LOD0.fbx', 'Tree_04_a_LOD0.fbx', 'Rock_01_LOD0.fbx', 'Rock_12_LOD0.fbx', 'Rock_06_LOD0.fbx', 'Bush_01_a.fbx', 'Bush_02_a.fbx', 'T_SNB_Vegetation_BaseColor.png', 'T_SNB_Trees_BaseColor.jpg', 'T_SNB_Rocks_BaseColor.jpg']
OUT = {'survivors': '똥서바이버', 'party': '똥파티', 'party_v2': '똥파티_v2', 'together': '똥투게더_프로토'}

def face_decals():  # 똥 투게더 표정 데칼: docs/together/art/face 512 px를 256 px로 줄여 넣음 (Pillow 필요)
    from PIL import Image
    out = {}
    for f in sorted(glob.glob('../../../docs/together/art/face/*.png')):
        buf = io.BytesIO(); Image.open(f).resize((256, 256), Image.LANCZOS).save(buf, 'PNG', optimize=True)
        out[os.path.basename(f)] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    return out
mt = lambda n: 'image/jpeg' if n.lower().endswith(('jpg', 'jpeg')) else 'image/png' if n.endswith('png') else 'application/octet-stream'
for g, names in USE.items():
    A = {n: 'data:' + mt(n) + ';base64,' + base64.b64encode(open(SRC[n], 'rb').read()).decode() for n in names}
    if g == 'together': A.update(face_decals())
    s = open(g + '/index.src.html').read(); b = open('build/' + g + '.bundle.js').read().replace('</script', '<\\/script')
    open('build/' + OUT[g] + '.html', 'w').write(s.replace('/*ASSETS*/', json.dumps(A)).replace('/*BUNDLE*/', b))
    os.remove('build/' + g + '.bundle.js'); print(OUT[g] + '.html', os.path.getsize('build/' + OUT[g] + '.html') // 1024, 'KB')
PY

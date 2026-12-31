import { GLTFLoader } from './lib/GLTFLoader.js';
import { makeKit } from './gear.js';
import { NORTHWATCH } from './castlelayout.js';

let keepAsset;
function loadKeep(T) {
  return keepAsset ??= new GLTFLoader().loadAsync('./models/northwatch_keep.glb').then(gltf => {
    const scene = gltf.scene;
    const stone = makeKit(T).mat('stone', 0xb5afa3, { repeat: 1, roughness: 0.95, bump: 0.16 });
    scene.updateMatrixWorld(true);
    scene.traverse(mesh => {
      if (!mesh.isMesh) return;
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      const position = geometry.attributes.position;
      const uv = new Float32Array(position.count * 2);
      const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
      const edge = new T.Vector3(), direction = new T.Vector3();
      for (let i = 0; i < position.count; i += 3) {
        for (let j = 0; j < 3; j++) points[j].fromBufferAttribute(position, i + j).applyMatrix4(mesh.matrixWorld);
        direction.subVectors(points[1], points[0]).cross(edge.subVectors(points[2], points[0]));
        const x = Math.abs(direction.x), y = Math.abs(direction.y), z = Math.abs(direction.z);
        for (let j = 0; j < 3; j++) {
          const point = points[j], k = (i + j) * 2;
          uv[k] = (x > y && x > z ? point.z : point.x) / 10;
          uv[k + 1] = (y > x && y > z ? point.z : point.y) / 10;
        }
      }
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      mesh.geometry = geometry;
      mesh.material = stone;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return { scene, bounds: new T.Box3().setFromObject(scene) };
  }).catch(error => { console.warn('Northwatch model unavailable:', error); return null; });
}

export function createNorthwatch(T, city) {
  const group = new T.Group();
  group.name = 'northwatch';
  group.position.set(NORTHWATCH.x, NORTHWATCH.height, NORTHWATCH.z);
  city.group.add(group);
  loadKeep(T).then(asset => {
    if (!asset) return;
    const scale = 0.65;
    const center = asset.bounds.getCenter(new T.Vector3());
    const model = asset.scene.clone(true);
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -asset.bounds.min.y * scale, -center.z * scale);
    const facing = new T.Group();
    facing.rotation.y = Math.PI / 2;
    facing.add(model);
    group.add(facing);
    group.updateWorldMatrix(true, true);
    const bounds = new T.Box3().setFromObject(facing);
    city.addRect((bounds.min.x + bounds.max.x) / 2, (bounds.min.z + bounds.max.z) / 2,
      bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z);
  });
  return group;
}

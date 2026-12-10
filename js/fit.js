import * as THREE from 'three';

// Detach a model node, drop its own transform, turn it by `rot` (Euler xyz), scale its longest side to
// `len` and move it so that the bounding-box point `anchor` (0..1 per axis) lands on the origin.
export function fit(node, rot, len, anchor = [0.5, 0.5, 0.5]) {
  node.removeFromParent();
  node.position.set(0, 0, 0);
  node.quaternion.identity();
  node.scale.setScalar(1);
  const inner = new THREE.Group();
  inner.rotation.set(rot[0], rot[1], rot[2]);
  inner.add(node);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3());
  const s = len / Math.max(size.x, size.y, size.z);
  inner.scale.setScalar(s);
  inner.position.set(
    -(box.min.x + anchor[0] * size.x) * s,
    -(box.min.y + anchor[1] * size.y) * s,
    -(box.min.z + anchor[2] * size.z) * s
  );
  const pivot = new THREE.Group();
  pivot.add(inner);
  pivot.userData.size = size.multiplyScalar(s);
  return pivot;
}

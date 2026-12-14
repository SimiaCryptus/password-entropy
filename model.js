/**
 * 3D Workbench Model — Honest Password Entropy
 * A precision-machined cryptographic combination vault with 3 counter-rotating
 * brass/steel tumbler rings, a glowing keyhole core, and a vertical glass-tube
 * bits-of-entropy bar meter mounted alongside.
 */
export default function createModel(THREE, opts = {}) {
  const accent = opts.accent ?? 0xf43f5e;
  const group = new THREE.Group();
  group.name = 'PasswordEntropyModel';

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    metalness: 0.78,
    roughness: 0.3,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    metalness: 0.86,
    roughness: 0.22,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.84,
    roughness: 0.24,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x34d399,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  // Heavy plinth base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.74), gunmetalMat);
  base.position.set(0, 0.06, 0);
  group.add(base);

  // Main cylindrical vault housing (left-center)
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(-0.12, 0.56, 0);
  group.add(vaultGroup);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.34, 32), gunmetalMat);
  housing.rotation.x = Math.PI / 2;
  vaultGroup.add(housing);

  // Outer brass bezel ring
  const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 12, 36), brassMat);
  outerBezel.position.z = 0.17;
  vaultGroup.add(outerBezel);

  // 3 concentric rotating tumbler rings with index notches
  const makeTumbler = (radius, tube, z, mat, notches) => {
    const ring = new THREE.Group();
    ring.position.z = z;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 32), mat);
    ring.add(torus);
    for (let i = 0; i < notches; i++) {
      const a = (i / notches) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.03), brassMat);
      tick.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.015);
      tick.rotation.z = a - Math.PI / 2;
      ring.add(tick);
    }
    vaultGroup.add(ring);
    return ring;
  };

  const tumbler1 = makeTumbler(0.32, 0.026, 0.19, steelMat, 12);
  const tumbler2 = makeTumbler(0.22, 0.024, 0.21, brassMat, 8);
  const tumbler3 = makeTumbler(0.12, 0.022, 0.23, steelMat, 6);

  // Glowing central lock core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), coreMat);
  core.position.z = 0.24;
  vaultGroup.add(core);

  // Vertical entropy glass-tube gauge on the right side
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0.38, 0.12, 0.04);
  group.add(gaugeGroup);

  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.06, 20), brassMat);
  capBot.position.y = 0.03;
  gaugeGroup.add(capBot);

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 20), brassMat);
  capTop.position.y = 0.78;
  gaugeGroup.add(capTop);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.28,
    metalness: 0.2,
    roughness: 0.08,
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 20), glassMat);
  tube.position.y = 0.41;
  gaugeGroup.add(tube);

  // Rising/falling glowing entropy bit-column inside the glass tube
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.64, 16), emeraldMat);
  column.position.y = 0.09;
  gaugeGroup.add(column);

  // Brass measurement rings around tube
  for (let i = 1; i <= 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 8, 20), brassMat);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.08 + i * 0.14;
    gaugeGroup.add(r);
  }

  return {
    group,
    animate(t, _dt, state = {}) {
      const speed = state.hovered || state.selected ? 2.2 : 0.8;
      tumbler1.rotation.z = t * 0.55 * speed;
      tumbler2.rotation.z = -t * 0.85 * speed;
      tumbler3.rotation.z = t * 1.3 * speed;
      core.rotation.z = -t * 0.9 * speed;
      core.rotation.x = Math.sin(t * 1.4) * 0.4;

      const level = 0.42 + 0.42 * (0.5 + 0.5 * Math.sin(t * 1.35 * speed));
      column.scale.y = level;
      column.position.y = 0.07 + 0.32 * level;
    },
  };
}

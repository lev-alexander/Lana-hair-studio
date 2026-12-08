// Geometry-built wings keep the butterflies sharp as the exhibit is resized.
export function createButterflies(T, scene) {
  const cream = new T.MeshStandardMaterial({
    color: 0xf4dfad,
    roughness: 0.72,
    metalness: 0,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const edge = new T.LineBasicMaterial({
    color: 0x957044,
    transparent: true,
    opacity: 0.7,
  });
  const vein = new T.LineBasicMaterial({
    color: 0xb49461,
    transparent: true,
    opacity: 0.55,
  });
  const bodyMaterial = new T.MeshStandardMaterial({
    color: 0x776044,
    roughness: 0.85,
  });
  const wingShape = new T.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.025, 0.065, 0.115, 0.24, 0.153, 0.205);
  wingShape.bezierCurveTo(0.2, 0.165, 0.13, 0.055, 0.095, 0.012);
  wingShape.bezierCurveTo(0.21, -0.025, 0.16, -0.13, 0.107, -0.125);
  wingShape.bezierCurveTo(0.055, -0.12, 0.02, -0.055, 0, 0);
  const flat = new T.ShapeGeometry(wingShape, 24);
  const position = flat.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    position.setZ(i, 0.025 * Math.sin(x * 13) * Math.cos(y * 7));
  }
  flat.computeVertexNormals();
  function line(points, material, parent) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    const object = new T.Line(
      new T.BufferGeometry().setFromPoints(curve.getPoints(22)),
      material,
    );
    parent.add(object);
  }
  const insects = [];
  for (let i = 0; i < 3; i++) {
    const butterfly = new T.Group();
    const wings = [];
    for (const side of [-1, 1]) {
      const hinge = new T.Group();
      hinge.scale.x = side;
      hinge.add(new T.Mesh(flat, cream));
      const boundary = wingShape
        .getPoints(70)
        .map(
          (p) =>
            new T.Vector3(
              p.x,
              p.y,
              0.025 * Math.sin(p.x * 13) * Math.cos(p.y * 7) + 0.001,
            ),
        );
      hinge.add(
        new T.LineLoop(new T.BufferGeometry().setFromPoints(boundary), edge),
      );
      for (const [x, y] of [
        [0.14, 0.19],
        [0.16, 0.14],
        [0.12, 0.075],
        [0.15, -0.035],
        [0.13, -0.09],
        [0.08, -0.11],
      ]) {
        line(
          [
            [0, 0, 0.004],
            [x * 0.4, y * 0.48, 0.014],
            [x, y, 0.025 * Math.sin(x * 13) * Math.cos(y * 7) + 0.003],
          ],
          vein,
          hinge,
        );
      }
      // Small darker scales follow the outer wing without an opaque outline.
      for (const [x, y] of [
        [0.151, 0.17],
        [0.135, 0.115],
        [0.122, 0.067],
        [0.163, -0.039],
        [0.141, -0.082],
        [0.102, -0.11],
      ]) {
        const mark = new T.Mesh(
          new T.SphereGeometry(0.004, 6, 4),
          bodyMaterial,
        );
        mark.position.set(
          x,
          y,
          0.025 * Math.sin(x * 13) * Math.cos(y * 7) + 0.003,
        );
        mark.scale.set(1, 0.7, 0.18);
        hinge.add(mark);
      }
      butterfly.add(hinge);
      wings.push(hinge);
    }
    const body = new T.Mesh(new T.SphereGeometry(1, 10, 8), bodyMaterial);
    body.scale.set(0.009, 0.052, 0.009);
    butterfly.add(body);
    for (const side of [-1, 1])
      line(
        [
          [side * 0.003, 0.037, 0.002],
          [side * 0.014, 0.062, 0.004],
          [side * 0.026, 0.074, 0.002],
        ],
        edge,
        butterfly,
      );
    butterfly.scale.setScalar([0.9, 0.69, 0.64][i]);
    butterfly.rotation.z = [-0.32, 0.55, -0.42][i];
    scene.add(butterfly);
    insects.push({ butterfly, wings, phase: i * 2.3 });
  }
  function update(time, reducedMotion = false) {
    const t = reducedMotion ? 0 : time;
    for (let i = 0; i < insects.length; i++) {
      const { butterfly, wings, phase } = insects[i];
      const side = i === 1 ? 1 : -1;
      butterfly.position.set(
        side * (0.88 + 0.07 * Math.sin(t * 0.57 + phase)),
        [3.67, 2.83, 1.28][i] + 0.085 * Math.sin(t * 0.72 + phase),
        0.4 + 0.1 * Math.cos(t * 0.43 + phase),
      );
      butterfly.rotation.y = 0.2 * Math.sin(t * 0.8 + phase);
      butterfly.rotation.z =
        [-0.32, 0.55, -0.42][i] + 0.1 * Math.sin(t * 0.61 + phase);
      const fold = reducedMotion
        ? 0.28
        : 0.38 + 0.58 * (0.5 + 0.5 * Math.sin(t * (12 + i) + phase));
      wings[0].rotation.y = fold;
      wings[1].rotation.y = -fold;
    }
  }
  update(0, true);
  return update;
}

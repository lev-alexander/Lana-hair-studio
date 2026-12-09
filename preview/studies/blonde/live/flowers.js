/** Botanical ornaments in the same coordinate space as the suspended groom. */
export function createFlowers(T) {
  const flowers = [];
  const green = new T.MeshStandardMaterial({
    color: 0x71804b,
    roughness: 0.83,
  });
  const pollen = new T.MeshStandardMaterial({
    color: 0xd8a323,
    roughness: 0.84,
  });
  const darkPollen = new T.MeshStandardMaterial({
    color: 0xa87b19,
    roughness: 0.9,
  });
  const veinMaterial = new T.LineBasicMaterial({
    color: 0xc06d80,
    transparent: true,
    opacity: 0.27,
  });
  const orchidVeinMaterial = new T.LineBasicMaterial({
    color: 0xb77b73,
    transparent: true,
    opacity: 0.22,
  });
  const petalMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.66,
    metalness: 0,
    side: T.DoubleSide,
  });
  const sphere = new T.SphereGeometry(1, 12, 8);
  let seed = 1049;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function tube(points, radius, material, segments = 18) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    return new T.Mesh(
      new T.TubeGeometry(curve, segments, radius, 5, false),
      material,
    );
  }
  function ellipsoid(parent, material, position, scale) {
    const mesh = new T.Mesh(sphere, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }
  // A petal grows from its narrow base along local Y. Its rim has gentle lobes,
  // and its surface cups towards the light with raised longitudinal ribs.
  function petal(length, width, base, tip, orchid = false, phase = 0) {
    const rows = 18,
      columns = 12;
    const positions = [],
      colours = [],
      indices = [];
    const inner = new T.Color(base),
      outer = new T.Color(tip),
      colour = new T.Color();
    function surface(t, u) {
      const envelope = Math.pow(Math.sin(Math.PI * t), orchid ? 0.62 : 0.49);
      const lobes = 1 + 0.035 * Math.cos(u * Math.PI * 6 + phase) * t * t;
      const x = u * width * envelope * lobes;
      const y =
        length * t + 0.018 * length * Math.cos(u * 5 * Math.PI) * t ** 5;
      const z =
        length * (0.12 * Math.sin(t * Math.PI) - 0.12 * t * t) +
        length * 0.11 * u * u * envelope +
        length * 0.007 * Math.cos(u * 8 * Math.PI + phase) * envelope;
      return new T.Vector3(x, y, z);
    }
    for (let row = 0; row <= rows; row++) {
      const t = row / rows;
      for (let column = 0; column <= columns; column++) {
        const u = (column / columns) * 2 - 1;
        const point = surface(t, u);
        positions.push(point.x, point.y, point.z);
        colour.copy(inner).lerp(outer, Math.min(1, t * 1.25));
        colour.multiplyScalar(
          0.95 +
            0.045 * Math.cos(u * Math.PI * 8) +
            0.025 * Math.sin(t * 15 + phase),
        );
        colours.push(colour.r, colour.g, colour.b);
        if (row < rows && column < columns) {
          const a = row * (columns + 1) + column,
            b = a + columns + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const group = new T.Group();
    group.add(new T.Mesh(geometry, petalMaterial));
    for (const u of [-0.65, -0.34, 0, 0.34, 0.65]) {
      const points = [];
      for (let step = 1; step <= 18; step++) {
        const point = surface(step / 20, u * (step / 20) ** 0.24);
        point.z += 0.00065;
        points.push(point);
      }
      group.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints(points),
          orchid ? orchidVeinMaterial : veinMaterial,
        ),
      );
    }
    return group;
  }
  function leaf(parent, x, y, z, angle, length) {
    const blade = petal(
      length,
      length * 0.095,
      0x67743c,
      0x8b9457,
      false,
      random(),
    );
    blade.position.set(x, y, z);
    blade.rotation.set(-0.18, 0.35, angle);
    parent.add(blade);
  }
  function bud(parent, x, y, z, size, tilt = 0) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.z = tilt;
    const material = new T.MeshStandardMaterial({
      color: 0xd29a9e,
      roughness: 0.79,
    });
    ellipsoid(group, material, [0, 0, 0], [size * 0.68, size, size * 0.62]);
    for (let i = 0; i < 4; i++) {
      const sepal = petal(size * 1.1, size * 0.18, 0x798045, 0x93925d);
      sepal.position.y = -size * 0.7;
      sepal.rotation.set(
        Math.sin((i * Math.PI) / 2) * 0.35,
        (i * Math.PI) / 2,
        Math.cos((i * Math.PI) / 2) * 0.25,
      );
      group.add(sepal);
    }
    parent.add(group);
  }
  function addStem(group, length, direction, orchid) {
    const endX = direction * length * 0.22;
    group.add(
      tube(
        [
          [0, 0, -0.02],
          [endX * 0.25, -length * 0.45, -0.045],
          [endX, -length, -0.035],
        ],
        0.0024,
        green,
      ),
    );
    if (orchid) {
      for (let i = 0; i < 4; i++) {
        const y = -length * (0.36 + i * 0.19);
        const x = endX * (0.3 + i * 0.2);
        const side = i % 2 ? 1 : -1;
        const budX = x + side * 0.035;
        group.add(
          tube(
            [
              [x, y, -0.035],
              [budX, y - 0.018, -0.015],
              [budX, y - 0.045, 0.005],
            ],
            0.0015,
            green,
            8,
          ),
        );
        bud(group, budX, y - 0.061, 0.005, 0.022 - i * 0.002, side * 0.3);
      }
      leaf(group, endX * 0.6, -length * 0.6, -0.035, -0.75 * direction, 0.105);
    } else {
      for (let i = 0; i < 3; i++) {
        const y = -length * (0.25 + i * 0.24),
          x = endX * (i + 1) * 0.25;
        for (const side of [-1, 1]) {
          const branchX = x + side * 0.06;
          group.add(
            tube(
              [
                [x, y, -0.04],
                [branchX * 0.8, y + 0.025, -0.03],
                [branchX, y + 0.055, -0.02],
              ],
              0.00125,
              green,
              9,
            ),
          );
          for (let j = 0; j < 3; j++) {
            leaf(
              group,
              x + side * 0.02,
              y + j * 0.015,
              -0.025,
              side * (1.0 + j * 0.21),
              0.04 + j * 0.009,
            );
          }
        }
      }
      const budX = endX - direction * 0.08;
      group.add(
        tube(
          [
            [endX * 0.5, -length * 0.6, -0.04],
            [budX, -length * 0.4, -0.02],
            [budX, -length * 0.28, 0.01],
          ],
          0.0017,
          green,
        ),
      );
      bud(group, budX, -length * 0.26, 0.01, 0.018, -0.2 * direction);
    }
  }
  function cosmos(anchor, size, direction, colour) {
    const object = new T.Group();
    object.position.copy(anchor);
    object.rotation.set(
      0.08 + random() * 0.15,
      -0.16 + random() * 0.32,
      -0.23 + random() * 0.46,
    );
    addStem(object, size * 3.5, direction, false);
    for (let i = 0; i < 9; i++) {
      const bloom = petal(
        size * (0.9 + random() * 0.15),
        size * 0.34,
        colour,
        0xe8a2b5,
        false,
        i,
      );
      const angle = (i * Math.PI * 2) / 9 + random() * 0.075;
      bloom.position.set(
        -Math.sin(angle) * size * 0.1,
        Math.cos(angle) * size * 0.1,
        random() * 0.004,
      );
      bloom.rotation.set(0.04 + random() * 0.12, 0, angle);
      object.add(bloom);
    }
    ellipsoid(
      object,
      darkPollen,
      [0, 0, 0.014],
      [size * 0.18, size * 0.18, size * 0.1],
    );
    for (let i = 0; i < 65; i++) {
      const angle = i * 2.39996,
        radius = Math.sqrt(i / 65) * size * 0.177;
      const floret = ellipsoid(
        object,
        pollen,
        [
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          0.02 + size * 0.055 * Math.sqrt(1 - i / 70),
        ],
        [size * 0.024, size * 0.024, size * 0.036],
      );
      floret.rotation.z = angle;
    }
    flowers.push({ object, anchor });
  }
  function orchid(anchor, size, direction) {
    const object = new T.Group();
    object.position.copy(anchor);
    object.rotation.set(0.08, direction * -0.17, direction * 0.16);
    addStem(object, size * 2.65, direction, true);
    for (const [angle, length, width, depth] of [
      [0, 0.93, 0.39, -0.025],
      [2.15, 0.91, 0.35, -0.03],
      [-2.15, 0.9, 0.35, -0.03],
      [0.98, 1, 0.58, 0],
      [-0.98, 1.03, 0.58, 0.003],
    ]) {
      const lobe = petal(
        size * length,
        size * width,
        0xb97675,
        0xe8c4b3,
        true,
        angle,
      );
      lobe.position.z = depth;
      lobe.rotation.set(0.08 + Math.sin(angle) * 0.12, Math.cos(angle) * 0.1, angle);
      object.add(lobe);
    }
    // The folded labellum, column and yellow throat give the orchid its depth.
    const lip = petal(size * 0.52, size * 0.25, 0x9c435c, 0xc77e86, true);
    lip.rotation.set(-0.68, 0, Math.PI);
    lip.position.set(0, -0.01, 0.04);
    object.add(lip);
    for (const side of [-1, 1]) {
      const fold = petal(size * 0.37, size * 0.16, 0xa95766, 0xd6a098, true);
      fold.position.set(side * size * 0.08, -0.018, 0.043);
      fold.rotation.set(0.55, side * 0.65, side * 0.8);
      object.add(fold);
    }
    ellipsoid(
      object,
      new T.MeshStandardMaterial({ color: 0xf0d6ba, roughness: 0.63 }),
      [0, size * 0.1, 0.05],
      [size * 0.09, size * 0.17, size * 0.1],
    );
    object.add(
      tube(
        [
          [-size * 0.075, -0.015, 0.065],
          [0, -size * 0.12, 0.105],
          [size * 0.075, -0.02, 0.075],
        ],
        size * 0.025,
        pollen,
        10,
      ),
    );
    flowers.push({ object, anchor });
  }
  cosmos(new T.Vector3(-0.49, 3.28, 0.4), 0.125, -1, 0xca6e94);
  orchid(new T.Vector3(0.31, 2.95, 0.49), 0.26, 1);
  cosmos(new T.Vector3(-0.35, 2.4, 0.48), 0.105, 1, 0xc67294);
  cosmos(new T.Vector3(0.14, 2.16, 0.52), 0.135, -1, 0xbe4e81);
  orchid(new T.Vector3(-0.43, 1.74, 0.47), 0.21, -1);
  cosmos(new T.Vector3(0.48, 1.75, 0.39), 0.085, 1, 0xd08aa7);
  orchid(new T.Vector3(0.32, 1.21, 0.49), 0.22, 1);
  cosmos(new T.Vector3(-0.2, 0.94, 0.47), 0.085, -1, 0xc9789e);
  return flowers;
}

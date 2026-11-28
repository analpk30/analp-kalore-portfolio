// ─────────────────────────────────────────────────────────────
// Blender / GLB models
//
// Every object in the desk scene has a procedural stand-in. To swap in a
// realistic model, export it from Blender as .glb (File → Export → glTF 2.0,
// format "glTF Binary", +Y up, apply transforms), drop it in /public/models/,
// and set its URL below. Leave a slot as null to keep the procedural version.
//
// Conventions so the animation can drive your model:
//   • Origin at the bottom-centre of the object, 1 unit = 1 metre.
//     The desk top surface sits at y = 0.75.
//   • laptop  → an empty/bone named "Hinge" at the lid's hinge (lid closed at rest,
//               opens by rotating −X), and the display mesh named "Screen".
//   • monitor → display mesh named "Screen".
//   • speaker → glowing end-ring mesh(es) named "Ring" (emissive material).
//   • lamp    → nested empties "LowerPivot" → "UpperPivot" → "HeadPivot"
//               (each rotates around Z), and the emissive bar mesh "LightStrip".
//   • monitorBase is the stand's foot plate; it lands first, the monitor docks onto it.
//
// Compress big models with: npx gltf-transform optimize in.glb out.glb --texture-compress webp
// (geometry compression like Draco/Meshopt would need its decoder added to the loader in Part.jsx)
// ─────────────────────────────────────────────────────────────

export const MODEL_URLS = {
  desk: null, // '/models/desk.glb'
  monitorBase: null,
  monitor: null,
  laptop: null,
  speaker: null, // used for both left and right speakers
  mouse: null,
  lamp: null,
  // CC0 decor from Poly Haven (no attribution required), compressed to WebP-textured GLBs
  plant: '/models/plant.glb', // "Potted Plant 04" by James Ray Cock — polyhaven.com/a/potted_plant_04
}

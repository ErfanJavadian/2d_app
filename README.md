# MotionForge 2D

A browser-based prototype for an independent 2D animation studio.

## Animation core (version 0.2)

- Per-object keyframe tracks
- Frame-based transform keyframes: position (X/Y), width, height, rotation, and opacity
- Linear interpolation between keys, plus ease-in, ease-out, and ease-in-out interpolation modes in the engine API
- Deterministic frame evaluation and real-time playback driven by requestAnimationFrame
- Drag a selected object to create/update a transform keyframe at the current frame
- Select an object and press **◆ Keyframe** (or the **I** key) to record its current transform
- Click a diamond in the selected object's keyframe lane to jump to that frame
- JSON project save/open preserves keyframes

## Drawing and editing

- Canvas drawing tools: select, pencil, rectangle, ellipse, line, and text
- Fill and stroke colors, stroke width, and opacity controls
- Object selection and repositioning
- Undo and redo
- Frame stepping, FPS setting, and PNG frame export

## Run locally

No build step or package installation is required. Open `index.html` in a modern browser, or run:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Layer management (version 0.3)

- Every object has an independently named layer in the Inspector
- Select layers, toggle visibility, lock editing, rename, and reorder front-to-back stacking
- Hidden layers are not rendered; locked layers cannot be selected or moved on the canvas
- Layer metadata and stacking order are preserved in JSON projects
- Existing projects receive default layer names and settings when opened

## Onion skinning (version 0.4)

- Toggle **Onion Skin** from the canvas toolbar
- Shows up to two previous frames in cyan and two next frames in orange
- Ghost frames are rendered behind the current frame and do not affect selection or project data
- Frames outside the project range are automatically skipped

## Transform inspector (version 0.5)

- Numeric controls for X/Y position, width, height, rotation, and opacity
- Editing a value records or updates a keyframe on the current frame
- Values are evaluated from the animation at the current playhead position
- Transform controls are disabled when no object is selected or the selected layer is locked
- Transform edits participate in undo and redo

## Current limitations

This is an early animation core, not yet a production-grade animation package. It now includes first-generation hierarchical bone rigging; inverse kinematics and first-generation skeletal animation tracks are now available; deformable mesh skinning, multi-scene editing, audio, and video/GIF rendering remain future milestones.

## Project format

JSON files use the `MotionForge2D` format identifier and version 2. Earlier version 1 projects are upgraded in memory by creating a starting keyframe for each existing object.


## Mobile-first interface refresh (version 0.6)

- Responsive touch-first workspace for phone screens, including compact project actions and a dedicated mobile tool dock
- Large touch targets for drawing tools, undo/redo, timeline visibility, and Inspector access
- Canvas-first layout with a mobile Inspector drawer for properties, transforms, and layer management
- Compact, horizontally scrollable timeline with playback and keyframe controls
- Dedicated portrait and short-landscape layouts, safe-area spacing, and reduced visual clutter
- Existing desktop workspace remains available on wider screens

The mobile refresh changes the interface layout and touch controls; it does not replace the animation engine or change the project JSON format.


## Core interaction reliability pass (version 0.6.3)

- Object hit testing now accounts for rotation and uses shape-aware checks for ellipses, lines, and pencil paths instead of relying only on an axis-aligned bounding box.
- Pointer cancellation and lost pointer capture cancel an unfinished drawing gesture rather than committing a partial object.
- Pointer-up coordinates are applied before finalizing a drawing or drag, preventing the final movement from being dropped.
- Editing automatically stops active playback so a drawing gesture cannot race the animation loop.
- The Inspector refreshes while playback advances so its displayed transform corresponds to the current frame.
- Imported FPS, frame count, and playhead values are bounded to supported ranges.


## Project architecture v3

- Adds a DOM-independent, versioned scene-based project model.
- New saves contain project metadata, settings, asset registry, active-scene identity, scene dimensions, camera state, object collections, and reserved audio-track collections.
- Version 1 and 2 flat project files migrate to version 3 when opened.
- Import validation limits file size, scene/object counts, frame rate, duration, dimensions, keyframe counts, and pencil path points.
- The current editor loads and edits the active scene. Multi-scene editing UI, asset management UI, and audio playback are future milestones; schema support does not mean those editors are already implemented.


## Character Studio 1.0

- Adds a separate Character Studio module for creating editable vector character assets.
- Includes a starter humanoid template with independently editable head, hair, torso, arms, legs, eyes, and mouth parts.
- Supports adding/removing parts, renaming, reordering front-to-back, shape changes, position/size/rotation, fill and outline colors, visibility, live preview, and neutral/happy/surprised face presets.
- Character assets are stored in the project asset registry and restored when a project is reopened.
- Inserting a character places its parts onto the animation canvas as separate editable objects, ready for later rigging workflows.
- This is layered character artwork, not yet a bone rig, IK controller, facial-expression system, or linked character animation rig.


## Bone Rigging 1.0

- Adds a dedicated hierarchical rigging engine with stable bone IDs, local transforms, parent-child relationships, and strict validation for missing parents, duplicate IDs, self-parenting, and cycles.
- Character Studio can create a starter skeleton, add bones, edit local position/length/angle, change parent relationships, select bones, and bind/unbind body parts.
- Rigid-part attachments preserve each part's local offset and rotation; moving or rotating a parent bone propagates through its descendants and attached parts in the live character preview.
- Rig data and per-part attachment offsets are stored inside character assets and survive project save/load through the existing asset registry.
- Legacy character assets without a rig remain loadable; users can create a skeleton for them from Character Studio.
- This milestone provides rigid-part skinning, manual bone posing, and a first analytic two-bone IK solver. Deformation/mesh skinning and bone animation tracks in the main timeline remain future milestones.


## Inverse Kinematics 1.0

- Adds an analytic two-bone IK solver for a direct parent-child chain.
- Computes shoulder/root and elbow/end local angles from a world-space target, with selectable bend direction.
- Handles unreachable targets by clamping to the nearest reachable point and reports reachability.
- Character Studio includes chain selectors, numeric target coordinates, a target marker in the live preview, and a Solve IK action.
- Solved bone rotations immediately update the existing hierarchical skeleton and rigid-part attachments.
- This is a first two-bone solver; pole-vector controls, multi-joint FABRIK, interactive drag handles, and IK keyframing in the main timeline are not included yet.


## Skeletal Animation Engine 1.0

- Adds per-bone local transform keyframes for position (X/Y), angle, and length, stored directly in each character rig.
- Deterministic rig evaluation interpolates local transforms by frame and uses shortest-path angle interpolation to avoid unnecessary full rotations.
- Supports recording a keyframe for the selected bone or the full skeleton, browsing pose keys, deleting non-base keys, and navigating frames from Character Studio.
- Character Studio evaluates the rig at the main project playhead; the main playback loop therefore previews bone animation together with object animation.
- Rig keyframes are persisted inside character assets and survive project save/load. Existing rigs without bone tracks remain compatible.
- This milestone provides per-bone tracks in Character Studio synchronized to the main playhead; a unified visible bone-track lane in the main timeline, mesh deformation, and advanced retargeting remain future work.


## Character Animation & Segmented Deformation 1.0

- Adds a dedicated deformation engine that builds upper/lower arm and leg vector segments from the character skeleton, with elbow and knee joint caps.
- Each limb segment and joint is bound to its corresponding bone; parent-child transforms therefore articulate the visible character artwork at the elbow and knee during pose changes and skeletal playback.
- Rounded vector segments overlap slightly at their joints to reduce visible gaps during rotation. Segment and joint metadata plus bind offsets are stored in the character asset.
- New character templates are created with articulated limbs by default. Existing character assets can be converted with **Build articulated limbs** in Character Studio; the operation replaces only legacy whole-limb parts and preserves the other artwork.
- Character preview and insertion evaluate the current rig pose, and inserted vector segments preserve their rounded-corner appearance.
- This is rigid segmented 2D articulation. Weighted mesh skinning, vertex deformation, smooth skin weights, and full rig-preserving character groups on the main canvas are not included yet.


## Facial Animation & Lip Sync Engine 1.0

- Adds a standalone, deterministic facial animation module with serializable face rigs, bound face-part geometry, expression presets (neutral, happy, sad, angry, surprised, blink), and per-frame facial keyframes.
- The starter character now includes independently editable eye whites, pupils, eyebrows, and mouth parts. Facial controls animate blink amount, brow raise/tilt, pupil direction, mouth opening/width, and smile without destructively changing the saved rest geometry.
- Adds manual speech visemes (REST, A, E, O, M, F) that can be applied and keyframed on the current project frame. Numeric facial channels interpolate deterministically between keyframes; the discrete viseme label changes at its destination key.
- Facial rig bindings, base geometry, expression state, and keyframes are stored inside the character asset and therefore travel through the existing project save/load asset registry. Older character assets are normalized and remain loadable; missing facial parts simply leave those controls unbound.
- Exposes a constrained `window.MotionForgeAPI` command surface for character template creation, project/character reads, timeline frame changes, and facial expression/viseme/keyframe commands. This is an application-side integration contract for a future ChatGPT tool connection, not a claim that ChatGPT already has live browser control.
- Lip sync in this milestone is manually timed with visemes and keyframes. Automatic speech recognition, audio phoneme extraction, waveform editing, and audio-to-viseme generation are not included yet.

Example application-side commands:

```js
const character = window.MotionForgeAPI.createCharacter("Milo");
window.MotionForgeAPI.characterFace(character.id, {
  action: "expression", name: "happy", frame: 12
});
window.MotionForgeAPI.characterFace(character.id, {
  action: "viseme", name: "O", frame: 18
});
window.MotionForgeAPI.characterFace(character.id, {
  action: "set", frame: 24,
  values: { blink: 1, pupilX: 0.4, mouthOpen: 0.2 }
});
```

The `characterFace` command also supports `action: "keyframe"` and `action: "get"`. A `set` command with `keyframe: false` changes only the live preview; the default records a persistent facial keyframe.

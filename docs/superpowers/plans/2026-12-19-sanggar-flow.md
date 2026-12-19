# Sanggar Roh — Flow, courtyard, duel

Incremental revision of the existing Three.js presentation, keeping the
same original Ronin designs, 30 reference-inspired routines, and shared
3D/ASCII state. Preserve the separate Telaga/Glyph experiences.

- [x] Add red/green coverage of continuous intermediate cue velocity,
  finite length-preserving IK and stamina/defense rules.
- [x] Apply monotone cubic interpolation, grounded-leg IK, shoulder,
  neck and finger movement, and combat blend windows.
- [x] Stage strike-contact correction near authored impacts.
- [x] Build the stone court, clear its grass, add real perimeter
  collision, landmarks and a positional minimap.
- [x] Add acceleration, stamina, blocking/parrying/dodging, telegraphed
  enemy damage, waves, defeat animation and retry.
- [x] Typecheck and unit-test.
- [x] Browser verify offline interaction and capture both rendering modes.

Limitations: deliberately not a mocap reconstruction, physically solved
grappling, or full campaign integration.

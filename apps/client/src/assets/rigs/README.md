# Real puppet parts (from our artist)

Put the artist's part PNGs here:

    apps/client/src/assets/rigs/<rig>/images/<image>.png

`<rig>` is `alaa`, `grass_mound`, `dirt_mound`, `sapling`, `wood_golem`, `ancient_tree` or
`banana_ape`; `<image>` is the part / image name from docs/ART_PIPELINE_2D.md section 6
(for example `alaa/images/head.png`, `grass_mound/images/mouth_open.png`).

Any resolution works (masters are 8 px per logic unit): each image is scaled to the size listed
in the rig. Vite picks the files up at build time and they replace the temporary drawn parts.
No code changes are needed. Parts without a PNG keep their drawn placeholder.
